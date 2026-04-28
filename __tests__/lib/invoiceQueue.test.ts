import { InvoiceQueueService } from '@/lib/invoiceQueue'
import { sevdeskService } from '@/lib/sevdesk'
import { prisma } from '@/lib/prisma'

// Mock dependencies
jest.mock('@/lib/prisma', () => ({
  prisma: {
    invoiceQueue: {
      create: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      groupBy: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn()
    },
    invoice: {
      findMany: jest.fn(),
      create: jest.fn()
    },
    raw: jest.fn()
  }
}))

jest.mock('@/lib/sevdesk', () => ({
  sevdeskService: {
    isConfigured: jest.fn(),
    testConnection: jest.fn(),
    createInvoice: jest.fn(),
    addInvoiceItems: jest.fn()
  }
}))

jest.mock('@/lib/email', () => ({
  emailService: {
    sendInvoiceEmail: jest.fn()
  }
}))

// Mock fetch globally
global.fetch = jest.fn()

describe('InvoiceQueueService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('queueInvoice', () => {
    test('should queue an invoice successfully', async () => {
      const mockQueueItem = {
        id: 'queue-123',
        userId: 'user-123',
        amount: 100,
        description: 'Test invoice',
        items: '[]',
        dueDate: new Date(),
        status: 'PENDING'
      }

      ;(prisma.invoiceQueue.create as jest.Mock).mockResolvedValue(mockQueueItem)

      const invoiceData = {
        userId: 'user-123',
        amount: 100,
        description: 'Test invoice',
        items: [],
        dueDate: new Date()
      }

      const result = await InvoiceQueueService.queueInvoice(invoiceData)

      expect(prisma.invoiceQueue.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-123',
          amount: 100,
          description: 'Test invoice',
          items: '[]',
          dueDate: invoiceData.dueDate,
          status: 'PENDING'
        }
      })

      expect(result).toEqual(mockQueueItem)
    })

    test('should handle queue creation errors', async () => {
      ;(prisma.invoiceQueue.create as jest.Mock).mockRejectedValue(new Error('Database error'))

      const invoiceData = {
        userId: 'user-123',
        amount: 100,
        description: 'Test invoice',
        items: [],
        dueDate: new Date()
      }

      await expect(InvoiceQueueService.queueInvoice(invoiceData)).rejects.toThrow('Database error')
    })
  })

  describe('processQueue', () => {
    test('should skip processing if SevDesk not configured', async () => {
      ;(sevdeskService.isConfigured as jest.Mock).mockReturnValue(false)

      const result = await InvoiceQueueService.processQueue()

      expect(result).toEqual({ processed: 0, failed: 0 })
      expect(prisma.invoiceQueue.findMany).not.toHaveBeenCalled()
    })

    test('should skip processing if SevDesk connection fails', async () => {
      ;(sevdeskService.isConfigured as jest.Mock).mockReturnValue(true)
      ;(fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 401,
        statusText: 'Unauthorized'
      })

      const result = await InvoiceQueueService.processQueue()

      expect(result).toEqual({ processed: 0, failed: 0 })
      expect(prisma.invoiceQueue.findMany).not.toHaveBeenCalled()
    })

    test('should process pending queue items successfully', async () => {
      ;(sevdeskService.isConfigured as jest.Mock).mockReturnValue(true)
      ;(fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ objects: [] })
      })

      const mockQueueItems = [
        {
          id: 'queue-123',
          userId: 'user-123',
          amount: 100,
          description: 'Test invoice',
          items: '[]',
          dueDate: new Date(),
          status: 'PENDING',
          retryCount: 0,
          maxRetries: 5,
          user: {
            id: 'user-123',
            email: 'test@example.com',
            firstName: 'Test'
          }
        }
      ]

      ;(prisma.invoiceQueue.findMany as jest.Mock).mockResolvedValue(mockQueueItems)
      ;(prisma.invoice.findMany as jest.Mock).mockResolvedValue([])
      ;(sevdeskService.createInvoice as jest.Mock).mockResolvedValue({ id: 12345 })
      ;(sevdeskService.addInvoiceItems as jest.Mock).mockResolvedValue(undefined)
      ;(prisma.invoice.create as jest.Mock).mockResolvedValue({
        id: 'inv-123',
        number: 'INV-2024-001',
        amount: 100
      })
      ;(prisma.invoiceQueue.update as jest.Mock).mockResolvedValue(mockQueueItems[0])

      const result = await InvoiceQueueService.processQueue()

      expect(result.processed).toBe(1)
      expect(result.failed).toBe(0)
      expect(sevdeskService.createInvoice).toHaveBeenCalled()
      expect(prisma.invoice.create).toHaveBeenCalled()
      expect(prisma.invoiceQueue.update).toHaveBeenCalledWith({
        where: { id: 'queue-123' },
        data: {
          status: 'COMPLETED',
          processedAt: expect.any(Date),
          invoiceId: 'inv-123',
          lastError: null
        }
      })
    })

    test('should handle processing failures and increment retry count', async () => {
      ;(sevdeskService.isConfigured as jest.Mock).mockReturnValue(true)
      ;(fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ objects: [] })
      })

      const mockQueueItems = [
        {
          id: 'queue-123',
          userId: 'user-123',
          amount: 100,
          description: 'Test invoice',
          items: '[]',
          dueDate: new Date(),
          status: 'PENDING',
          retryCount: 0,
          maxRetries: 5,
          user: {
            id: 'user-123',
            email: 'test@example.com',
            firstName: 'Test'
          }
        }
      ]

      ;(prisma.invoiceQueue.findMany as jest.Mock).mockResolvedValue(mockQueueItems)
      ;(prisma.invoice.findMany as jest.Mock).mockResolvedValue([])
      ;(sevdeskService.createInvoice as jest.Mock).mockRejectedValue(new Error('SevDesk API error'))
      ;(prisma.invoiceQueue.update as jest.Mock)
        .mockResolvedValueOnce(mockQueueItems[0]) // For status update to PROCESSING
        .mockResolvedValueOnce(mockQueueItems[0]) // For retry count update

      const result = await InvoiceQueueService.processQueue()

      expect(result.processed).toBe(0)
      expect(result.failed).toBe(1)
      expect(prisma.invoiceQueue.update).toHaveBeenCalledWith({
        where: { id: 'queue-123' },
        data: {
          status: 'PENDING',
          retryCount: 1,
          lastError: 'SevDesk API error',
          updatedAt: expect.any(Date)
        }
      })
    })
  })

  describe('getQueueStats', () => {
    test('should return queue statistics', async () => {
      const mockStats = [
        { status: 'PENDING', _count: { status: 5 } },
        { status: 'COMPLETED', _count: { status: 10 } },
        { status: 'FAILED', _count: { status: 2 } }
      ]

      ;(prisma.invoiceQueue.groupBy as jest.Mock).mockResolvedValue(mockStats)
      ;(prisma.invoiceQueue.count as jest.Mock).mockResolvedValue(3)
      ;(sevdeskService.isConfigured as jest.Mock).mockReturnValue(true)

      const result = await InvoiceQueueService.getQueueStats()

      expect(result).toEqual({
        byStatus: {
          PENDING: 5,
          COMPLETED: 10,
          FAILED: 2
        },
        totalPending: 3,
        sevdeskConfigured: true
      })
    })
  })

  describe('cancelQueuedInvoice', () => {
    test('should cancel a queued invoice successfully', async () => {
      const mockQueueItem = {
        id: 'queue-123',
        userId: 'user-123',
        status: 'PENDING'
      }

      ;(prisma.invoiceQueue.findUnique as jest.Mock).mockResolvedValue(mockQueueItem)
      ;(prisma.invoiceQueue.update as jest.Mock).mockResolvedValue(mockQueueItem)

      await InvoiceQueueService.cancelQueuedInvoice('queue-123', 'user-123')

      expect(prisma.invoiceQueue.update).toHaveBeenCalledWith({
        where: { id: 'queue-123' },
        data: {
          status: 'CANCELLED',
          updatedAt: expect.any(Date)
        }
      })
    })

    test('should throw error if queue item not found', async () => {
      ;(prisma.invoiceQueue.findUnique as jest.Mock).mockResolvedValue(null)

      await expect(
        InvoiceQueueService.cancelQueuedInvoice('queue-123', 'user-123')
      ).rejects.toThrow('Queue item not found')
    })

    test('should throw error if user does not own the queue item', async () => {
      const mockQueueItem = {
        id: 'queue-123',
        userId: 'other-user',
        status: 'PENDING'
      }

      ;(prisma.invoiceQueue.findUnique as jest.Mock).mockResolvedValue(mockQueueItem)

      await expect(
        InvoiceQueueService.cancelQueuedInvoice('queue-123', 'user-123')
      ).rejects.toThrow('Access denied')
    })

    test('should throw error if trying to cancel completed invoice', async () => {
      const mockQueueItem = {
        id: 'queue-123',
        userId: 'user-123',
        status: 'COMPLETED'
      }

      ;(prisma.invoiceQueue.findUnique as jest.Mock).mockResolvedValue(mockQueueItem)

      await expect(
        InvoiceQueueService.cancelQueuedInvoice('queue-123', 'user-123')
      ).rejects.toThrow('Cannot cancel completed invoice')
    })
  })

  describe('retryQueueItem', () => {
    test('should retry a failed queue item successfully', async () => {
      const mockQueueItem = {
        id: 'queue-123',
        status: 'FAILED'
      }

      ;(prisma.invoiceQueue.findUnique as jest.Mock).mockResolvedValue(mockQueueItem)
      ;(prisma.invoiceQueue.update as jest.Mock).mockResolvedValue(mockQueueItem)

      await InvoiceQueueService.retryQueueItem('queue-123')

      expect(prisma.invoiceQueue.update).toHaveBeenCalledWith({
        where: { id: 'queue-123' },
        data: {
          status: 'PENDING',
          retryCount: 0,
          lastError: null,
          updatedAt: expect.any(Date)
        }
      })
    })

    test('should throw error if queue item not found', async () => {
      ;(prisma.invoiceQueue.findUnique as jest.Mock).mockResolvedValue(null)

      await expect(
        InvoiceQueueService.retryQueueItem('queue-123')
      ).rejects.toThrow('Queue item not found')
    })

    test('should throw error if item is not failed', async () => {
      const mockQueueItem = {
        id: 'queue-123',
        status: 'PENDING'
      }

      ;(prisma.invoiceQueue.findUnique as jest.Mock).mockResolvedValue(mockQueueItem)

      await expect(
        InvoiceQueueService.retryQueueItem('queue-123')
      ).rejects.toThrow('Only failed items can be retried')
    })
  })
})