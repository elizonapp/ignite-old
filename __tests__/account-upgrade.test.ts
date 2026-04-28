import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals'
import { 
  canRequestAccountUpgrade, 
  requestAccountUpgrade, 
  cancelAccountUpgrade,
  reviewAccountUpgrade,
  getPendingUpgradeRequests 
} from '../lib/account-upgrade'

// Mock Prisma
jest.mock('../lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    accountUpgradeRequest: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    verificationDocument: {
      findMany: jest.fn(),
    },
    notification: {
      create: jest.fn(),
    },
  },
}))

import { prisma } from '../lib/prisma'

// Type the mocks properly
const mockPrisma = prisma as unknown as {
  user: {
    findUnique: jest.Mock<any>
    update: jest.Mock<any>
  }
  accountUpgradeRequest: {
    create: jest.Mock<any>
    findUnique: jest.Mock<any>
    findMany: jest.Mock<any>
    update: jest.Mock<any>
  }
  verificationDocument: {
    findMany: jest.Mock<any>
  }
  notification: {
    create: jest.Mock<any>
  }
}

describe('Account Upgrade System', () => {
  const mockPersonalUser = {
    id: 'user-1',
    accountType: 'PERSONAL',
    upgradeRequest: null
  }

  const mockBusinessUser = {
    id: 'user-2',
    accountType: 'BUSINESS',
    upgradeRequest: null
  }

  const mockUserWithPendingRequest = {
    id: 'user-3',
    accountType: 'PERSONAL',
    upgradeRequest: {
      id: 'request-1',
      status: 'PENDING',
      requestedAt: new Date(),
      reviewedAt: null,
      rejectionReason: null,
      notes: null
    }
  }

  const mockUserWithRejectedRequest = {
    id: 'user-4',
    accountType: 'PERSONAL',
    upgradeRequest: {
      id: 'request-2',
      status: 'REJECTED',
      requestedAt: new Date(),
      reviewedAt: new Date(),
      rejectionReason: 'Insufficient documentation',
      notes: null
    }
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('canRequestAccountUpgrade', () => {
    it('should allow upgrade for personal account without existing request', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockPersonalUser)
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue(null)
      
      const result = await canRequestAccountUpgrade('user-1')
      
      expect(result).toEqual({
        canUpgrade: true,
        hasPendingRequest: false,
        currentAccountType: 'PERSONAL'
      })
    })

    it('should not allow upgrade for business account', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockBusinessUser)
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue(null)
      
      const result = await canRequestAccountUpgrade('user-2')
      
      expect(result).toEqual({
        canUpgrade: false,
        reason: 'Konto ist bereits ein Unternehmenskonto',
        hasPendingRequest: false,
        currentAccountType: 'BUSINESS'
      })
    })

    it('should not allow upgrade if pending request exists', async () => {
      const mockPendingRequest = {
        id: 'request-1',
        userId: 'user-3',
        status: 'PENDING',
        requestedAt: new Date(),
        reviewedAt: null,
        rejectionReason: null,
        notes: null
      }
      mockPrisma.user.findUnique.mockResolvedValue(mockUserWithPendingRequest)
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue(mockPendingRequest)
      
      const result = await canRequestAccountUpgrade('user-3')
      
      expect(result).toEqual({
        canUpgrade: false,
        reason: 'Ein Upgrade-Antrag ist bereits eingereicht',
        hasPendingRequest: true,
        currentAccountType: 'PERSONAL',
        upgradeRequest: expect.objectContaining({
          id: 'request-1',
          status: 'PENDING'
        })
      })
    })

    it('should allow new request after rejection', async () => {
      const mockRejectedRequest = {
        id: 'request-2',
        userId: 'user-4',
        status: 'REJECTED',
        requestedAt: new Date(),
        reviewedAt: new Date(),
        rejectionReason: 'Insufficient documentation',
        notes: null
      }
      mockPrisma.user.findUnique.mockResolvedValue(mockUserWithRejectedRequest)
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue(mockRejectedRequest)
      
      const result = await canRequestAccountUpgrade('user-4')
      
      expect(result).toEqual({
        canUpgrade: true,
        reason: 'Upgrade wurde abgelehnt. Sie können einen neuen Antrag stellen.',
        hasPendingRequest: false,
        currentAccountType: 'PERSONAL',
        upgradeRequest: expect.objectContaining({
          id: 'request-2',
          status: 'REJECTED'
        })
      })
    })

    it('should handle user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null)
      
      const result = await canRequestAccountUpgrade('nonexistent-user')
      
      expect(result).toEqual({
        canUpgrade: false,
        reason: 'Benutzer nicht gefunden',
        hasPendingRequest: false,
        currentAccountType: 'PERSONAL'
      })
    })
  })

  describe('requestAccountUpgrade', () => {
    it('should create upgrade request for eligible user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockPersonalUser)
      mockPrisma.accountUpgradeRequest.create.mockResolvedValue({
        id: 'new-request-1'
      })
      mockPrisma.notification.create.mockResolvedValue({})
      
      const result = await requestAccountUpgrade('user-1')
      
      expect(result.success).toBe(true)
      expect(result.message).toBe('Upgrade-Antrag erfolgreich eingereicht')
      expect(result.requestId).toBe('new-request-1')
      expect(mockPrisma.accountUpgradeRequest.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          status: 'PENDING'
        }
      })
    })

    it('should not create request for ineligible user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockBusinessUser)
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue(null)
      
      const result = await requestAccountUpgrade('user-2')
      
      expect(result.success).toBe(false)
      expect(result.message).toBe('Konto ist bereits ein Unternehmenskonto')
      expect(mockPrisma.accountUpgradeRequest.create).not.toHaveBeenCalled()
    })

    it('should not create request if pending request exists', async () => {
      const mockPendingRequest = {
        id: 'request-1',
        userId: 'user-3',
        status: 'PENDING',
        requestedAt: new Date(),
        reviewedAt: null,
        rejectionReason: null,
        notes: null
      }
      mockPrisma.user.findUnique.mockResolvedValue(mockUserWithPendingRequest)
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue(mockPendingRequest)
      
      const result = await requestAccountUpgrade('user-3')
      
      expect(result.success).toBe(false)
      expect(result.message).toBe('Ein Upgrade-Antrag ist bereits eingereicht')
      expect(mockPrisma.accountUpgradeRequest.create).not.toHaveBeenCalled()
    })
  })

  describe('cancelAccountUpgrade', () => {
    it('should cancel pending upgrade request', async () => {
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue({
        id: 'request-1',
        status: 'PENDING'
      })
      mockPrisma.accountUpgradeRequest.update.mockResolvedValue({})
      mockPrisma.notification.create.mockResolvedValue({})
      
      const result = await cancelAccountUpgrade('user-1')
      
      expect(result.success).toBe(true)
      expect(result.message).toBe('Upgrade-Antrag erfolgreich storniert')
      expect(mockPrisma.accountUpgradeRequest.update).toHaveBeenCalledWith({
        where: { id: 'request-1' },
        data: {
          status: 'CANCELLED',
          reviewedAt: expect.any(Date)
        }
      })
    })

    it('should not cancel non-pending request', async () => {
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue({
        id: 'request-1',
        status: 'APPROVED'
      })
      
      const result = await cancelAccountUpgrade('user-1')
      
      expect(result.success).toBe(false)
      expect(result.message).toBe('Upgrade-Antrag kann nur im ausstehenden Status storniert werden')
      expect(mockPrisma.accountUpgradeRequest.update).not.toHaveBeenCalled()
    })

    it('should handle request not found', async () => {
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue(null)
      
      const result = await cancelAccountUpgrade('user-1')
      
      expect(result.success).toBe(false)
      expect(result.message).toBe('Kein Upgrade-Antrag gefunden')
    })
  })

  describe('reviewAccountUpgrade', () => {
    const mockUpgradeRequest = {
      id: 'request-1',
      userId: 'user-1',
      status: 'PENDING',
      user: mockPersonalUser
    }

    it('should approve upgrade request and update user account type', async () => {
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue(mockUpgradeRequest)
      mockPrisma.accountUpgradeRequest.update.mockResolvedValue({})
      mockPrisma.user.update.mockResolvedValue({})
      mockPrisma.notification.create.mockResolvedValue({})
      
      const result = await reviewAccountUpgrade('request-1', 'APPROVED', 'admin-1')
      
      expect(result.success).toBe(true)
      expect(result.message).toBe('Upgrade genehmigt und Konto aktualisiert')
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: {
          accountType: 'BUSINESS',
          verificationStatus: 'VERIFIED',
          updatedAt: expect.any(Date)
        }
      })
    })

    it('should reject upgrade request with reason', async () => {
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue(mockUpgradeRequest)
      mockPrisma.accountUpgradeRequest.update.mockResolvedValue({})
      mockPrisma.notification.create.mockResolvedValue({})
      
      const result = await reviewAccountUpgrade(
        'request-1', 
        'REJECTED', 
        'admin-1', 
        'Insufficient documentation'
      )
      
      expect(result.success).toBe(true)
      expect(result.message).toBe('Upgrade abgelehnt')
      expect(mockPrisma.user.update).not.toHaveBeenCalled()
    })

    it('should require rejection reason for rejected requests', async () => {
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue(mockUpgradeRequest)
      
      const result = await reviewAccountUpgrade('request-1', 'REJECTED', 'admin-1')
      
      expect(result.success).toBe(false)
      expect(result.message).toBe('Ablehnungsgrund ist bei Ablehnung erforderlich')
    })

    it('should not process non-pending requests', async () => {
      const nonPendingRequest = { ...mockUpgradeRequest, status: 'APPROVED' }
      mockPrisma.accountUpgradeRequest.findUnique.mockResolvedValue(nonPendingRequest)
      
      const result = await reviewAccountUpgrade('request-1', 'APPROVED', 'admin-1')
      
      expect(result.success).toBe(false)
      expect(result.message).toBe('Upgrade-Antrag ist nicht mehr ausstehend')
    })
  })

  describe('getPendingUpgradeRequests', () => {
    it('should return all pending upgrade requests', async () => {
      const mockRequests = [
        {
          id: 'request-1',
          requestedAt: new Date(),
          status: 'PENDING',
          user: mockPersonalUser
        },
        {
          id: 'request-2',
          requestedAt: new Date(),
          status: 'PENDING',
          user: {
            id: 'user-2',
            email: 'test2@example.com',
            firstName: 'Jane',
            lastName: 'Doe',
            createdAt: new Date(),
            accountType: 'PERSONAL',
            verificationStatus: 'PENDING',
            balance: 100
          }
        }
      ]

      const mockRequestsWithUserId = mockRequests.map(r => ({ ...r, userId: r.user.id }))
      mockPrisma.accountUpgradeRequest.findMany.mockResolvedValue(mockRequestsWithUserId)
      mockPrisma.verificationDocument.findMany.mockResolvedValue([])
      
      const result = await getPendingUpgradeRequests()
      
      // The result should include documents array for each request
      expect(result).toHaveLength(2)
      expect(result[0]).toHaveProperty('id')
      expect(result[0]).toHaveProperty('documents')
      expect(Array.isArray(result[0].documents)).toBe(true)
      expect(mockPrisma.accountUpgradeRequest.findMany).toHaveBeenCalled()
    })

    it('should handle database errors gracefully', async () => {
      mockPrisma.accountUpgradeRequest.findMany.mockRejectedValue(new Error('Database error'))
      
      const result = await getPendingUpgradeRequests()
      
      expect(result).toEqual([])
    })
  })
})
