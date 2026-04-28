/**
 * Invoice Queue Service
 * Handles queuing and processing of invoice creation when SevDesk is unavailable
 */

import { prisma } from '@/lib/prisma'
import { sevdeskService } from '@/lib/sevdesk'
import { emailService } from '@/lib/email'

interface QueuedInvoiceData {
  userId: string
  amount: number
  description: string
  items: any[]
  dueDate: Date
}

export class InvoiceQueueService {
  /**
   * Add an invoice to the queue for later processing
   */
  static async queueInvoice(invoiceData: QueuedInvoiceData): Promise<any> {
    try {
      const queueItem = await prisma.invoiceQueue.create({
        data: {
          userId: invoiceData.userId,
          amount: invoiceData.amount,
          description: invoiceData.description,
          items: JSON.stringify(invoiceData.items || []),
          dueDate: invoiceData.dueDate,
          status: 'PENDING'
        }
      })

      console.log(`Invoice queued with ID: ${queueItem.id}`)
      return queueItem
    } catch (error) {
      console.error('Error queuing invoice:', error)
      throw error
    }
  }

  /**
   * Process pending invoices in the queue
   */
  static async processQueue(): Promise<{ processed: number; failed: number }> {
    console.log('Starting invoice queue processing...')
    
    // Check if SevDesk is available before processing
    if (!sevdeskService.isConfigured()) {
      console.log('SevDesk not configured, skipping queue processing')
      return { processed: 0, failed: 0 }
    }

    // Test SevDesk connection
    try {
      await this.testSevDeskConnection()
    } catch (error) {
      console.log('SevDesk connection failed, skipping queue processing:', error)
      return { processed: 0, failed: 0 }
    }

    // Get pending queue items
    const pendingItems = await prisma.invoiceQueue.findMany({
      where: {
        status: 'PENDING',
        retryCount: {
          lt: 5 // Replace 5 with your actual max retries value or import from config
        }
      },
      include: {
        user: true
      },
      orderBy: {
        createdAt: 'asc'
      },
      take: 10 // Process 10 items at a time
    })

    console.log(`Found ${pendingItems.length} pending invoice(s) to process`)

    let processed = 0
    let failed = 0

    for (const item of pendingItems) {
      try {
        await this.processQueueItem(item)
        processed++
      } catch (error) {
        console.error(`Failed to process queue item ${item.id}:`, error)
        failed++
      }
    }

    console.log(`Queue processing completed. Processed: ${processed}, Failed: ${failed}`)
    return { processed, failed }
  }

  /**
   * Process a single queue item
   */
  private static async processQueueItem(queueItem: any): Promise<void> {
    try {
      // Mark as processing
      await prisma.invoiceQueue.update({
        where: { id: queueItem.id },
        data: { 
          status: 'PROCESSING',
          updatedAt: new Date()
        }
      })

      // Generate invoice number
      const invoiceCount = await prisma.invoice.findMany({}).then((invoices: any[]) => invoices.length)
      const invoiceNumber = `INV-${new Date().getFullYear()}-${String(invoiceCount + 1).padStart(3, '0')}`

      const invoiceData = {
        userId: queueItem.userId,
        number: invoiceNumber,
        amount: queueItem.amount,
        description: queueItem.description,
        items: queueItem.items,
        dueDate: queueItem.dueDate,
        status: 'UNPAID' as const
      }

      // Create invoice in SevDesk
      const sevdeskInvoice = await sevdeskService.createInvoice(invoiceData, queueItem.user)
      
      // Add items if they exist
      const items = typeof queueItem.items === 'string' 
        ? JSON.parse(queueItem.items) 
        : queueItem.items
      
      if (Array.isArray(items) && items.length > 0) {
        await sevdeskService.addInvoiceItems(sevdeskInvoice.id, items)
      }

      // Create invoice in local database
      const invoice = await prisma.invoice.create({
        data: {
          ...invoiceData,
          sevdeskId: sevdeskInvoice.id
        }
      })

      // Send invoice email notification
      try {
        await emailService.sendInvoiceEmail({
          email: queueItem.user.email,
          invoiceNumber: invoice.number,
          amount: invoice.amount,
          dueDate: new Date(invoice.dueDate).toLocaleDateString(),
          userName: queueItem.user.firstName || queueItem.user.username || undefined
        })
      } catch (emailError) {
        console.error('Failed to send invoice email:', emailError)
        // Continue as invoice was created successfully
      }

      // Mark queue item as completed
      await prisma.invoiceQueue.update({
        where: { id: queueItem.id },
        data: {
          status: 'COMPLETED',
          processedAt: new Date(),
          invoiceId: invoice.id,
          lastError: null
        }
      })

      console.log(`Successfully processed queue item ${queueItem.id}, created invoice ${invoice.id}`)

    } catch (error) {
      // Increment retry count and mark as failed if max retries reached
      const newRetryCount = queueItem.retryCount + 1
      const status = newRetryCount >= queueItem.maxRetries ? 'FAILED' : 'PENDING'
      
      await prisma.invoiceQueue.update({
        where: { id: queueItem.id },
        data: {
          status,
          retryCount: newRetryCount,
          lastError: error instanceof Error ? error.message : 'Unknown error',
          updatedAt: new Date()
        }
      })

      throw error
    }
  }

  /**
   * Test SevDesk connection
   */
  private static async testSevDeskConnection(): Promise<void> {
    // Try to fetch a simple endpoint to test connection
    const response = await fetch(`${process.env.SEVDESK_API_URL || 'https://my.sevdesk.de/api/v2'}/Tag?limit=1`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${process.env.SEVDESK_API_TOKEN}`
      }
    })

    if (!response.ok) {
      throw new Error(`SevDesk API test failed: ${response.status} ${response.statusText}`)
    }
  }

  /**
   * Get queue statistics
   */
  static async getQueueStats(): Promise<any> {
    const stats = await prisma.invoiceQueue.groupBy({
      by: ['status'],
      _count: {
        status: true
      }
    })

    const totalPending = await prisma.invoiceQueue.count({
      where: { 
        status: 'PENDING',
        retryCount: {
          lt: 5 // Replace 5 with your actual max retries value or import from config
        }
      }
    })

    return {
      byStatus: stats.reduce((acc: Record<string, number>, stat: any) => {
        acc[stat.status] = stat._count.status
        return acc
      }, {} as Record<string, number>),
      totalPending,
      sevdeskConfigured: sevdeskService.isConfigured()
    }
  }

  /**
   * Cancel a queued invoice
   */
  static async cancelQueuedInvoice(queueId: string, userId: string): Promise<void> {
    const queueItem = await prisma.invoiceQueue.findUnique({
      where: { id: queueId }
    })

    if (!queueItem) {
      throw new Error('Queue item not found')
    }

    if (queueItem.userId !== userId) {
      throw new Error('Access denied')
    }

    if (queueItem.status === 'COMPLETED') {
      throw new Error('Cannot cancel completed invoice')
    }

    await prisma.invoiceQueue.update({
      where: { id: queueId },
      data: {
        status: 'CANCELLED',
        updatedAt: new Date()
      }
    })
  }

  /**
   * Retry a failed queue item
   */
  static async retryQueueItem(queueId: string): Promise<void> {
    const queueItem = await prisma.invoiceQueue.findUnique({
      where: { id: queueId }
    })

    if (!queueItem) {
      throw new Error('Queue item not found')
    }

    if (queueItem.status !== 'FAILED') {
      throw new Error('Only failed items can be retried')
    }

    await prisma.invoiceQueue.update({
      where: { id: queueId },
      data: {
        status: 'PENDING',
        retryCount: 0,
        lastError: null,
        updatedAt: new Date()
      }
    })
  }
}