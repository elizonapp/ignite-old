import { OptimizedServicePermissions } from '@/lib/servicePermissionsOptimized'
import { ConsolidatedVerificationService } from '@/lib/verificationConsolidated'
import { prisma } from '@/lib/prisma'

// Mock Prisma für Tests
jest.mock('@/lib/prisma', () => ({
  prisma: {
    service: {
      findUnique: jest.fn(),
    },
    servicePermission: {
      upsert: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    verificationDocument: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    user: {
      update: jest.fn(),
    },
    accountUpgradeRequest: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  },
}))

describe('OptimizedServicePermissions', () => {
  const mockUser = {
    id: 'user-1',
    role: 'USER',
  }

  const mockService = {
    id: 'service-1',
    userId: 'user-1',
    permissions: [
      {
        permissions: '["POWER_MANAGEMENT", "REMOTE_CONSOLE"]',
        userId: 'user-2',
      },
    ],
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('checkServiceAccess', () => {
    it('should grant access to service owner', async () => {
      ;(prisma.service.findUnique as jest.Mock).mockResolvedValue({
        ...mockService,
        userId: mockUser.id,
      })

      const access = await OptimizedServicePermissions.checkServiceAccess(
        'service-1',
        mockUser
      )

      expect(access.isOwner).toBe(true)
      expect(access.canAccess).toBe(true)
      expect(access.canManage).toBe(true)
    })

    it('should grant access to admin users', async () => {
      ;(prisma.service.findUnique as jest.Mock).mockResolvedValue(mockService)

      const adminUser = { ...mockUser, role: 'ADMIN' }
      const access = await OptimizedServicePermissions.checkServiceAccess(
        'service-1',
        adminUser
      )

      expect(access.isAdmin).toBe(true)
      expect(access.canAccess).toBe(true)
      expect(access.canManage).toBe(true)
    })

    it('should grant access to users with permissions', async () => {
      ;(prisma.service.findUnique as jest.Mock).mockResolvedValue(mockService)

      const access = await OptimizedServicePermissions.checkServiceAccess(
        'service-1',
        { id: 'user-2', role: 'USER' }
      )

      expect(access.hasPermission).toBe(true)
      expect(access.canAccess).toBe(true)
    })

    it('should check specific permissions', async () => {
      ;(prisma.service.findUnique as jest.Mock).mockResolvedValue(mockService)

      const access = await OptimizedServicePermissions.checkServiceAccess(
        'service-1',
        { id: 'user-2', role: 'USER' },
        'POWER_MANAGEMENT'
      )

      expect(access.canAccess).toBe(true)
      expect(access.hasSpecificPermission('POWER_MANAGEMENT')).toBe(true)
    })

    it('should deny access when specific permission is missing', async () => {
      ;(prisma.service.findUnique as jest.Mock).mockResolvedValue(mockService)

      const access = await OptimizedServicePermissions.checkServiceAccess(
        'service-1',
        { id: 'user-2', role: 'USER' },
        'BACKUP_ACCESS'
      )

      expect(access.canAccess).toBe(false)
    })
  })

  describe('validatePermissions', () => {
    it('should validate correct permissions', () => {
      const permissions = ['POWER_MANAGEMENT', 'REMOTE_CONSOLE']
      const result = OptimizedServicePermissions.validatePermissions(permissions)
      
      expect(result).toEqual(permissions)
    })

    it('should throw error for invalid permissions', () => {
      const permissions = ['INVALID_PERMISSION', 'POWER_MANAGEMENT']
      
      expect(() => {
        OptimizedServicePermissions.validatePermissions(permissions)
      }).toThrow('Ungültige Berechtigungen: INVALID_PERMISSION')
    })
  })

  describe('upsertServicePermissions', () => {
    it('should create new service permission', async () => {
      const mockPermission = {
        id: 'perm-1',
        serviceId: 'service-1',
        userId: 'user-2',
        permissions: '["POWER_MANAGEMENT"]',
        grantedBy: 'user-1',
      }

      ;(prisma.servicePermission.upsert as jest.Mock).mockResolvedValue(mockPermission)

      const result = await OptimizedServicePermissions.upsertServicePermissions(
        'service-1',
        'user-2',
        ['POWER_MANAGEMENT'],
        'user-1'
      )

      expect(result).toEqual(mockPermission)
      expect(prisma.servicePermission.upsert).toHaveBeenCalledWith({
        where: {
          serviceId_userId: {
            serviceId: 'service-1',
            userId: 'user-2',
          },
        },
        update: {
          permissions: '["POWER_MANAGEMENT"]',
          grantedBy: 'user-1',
        },
        create: {
          serviceId: 'service-1',
          userId: 'user-2',
          permissions: '["POWER_MANAGEMENT"]',
          grantedBy: 'user-1',
        },
      })
    })
  })
})

describe('ConsolidatedVerificationService', () => {
  const mockUser = {
    id: 'user-1',
    email: 'test@example.com',
  }

  const mockBusinessDetails = {
    companyName: 'Test Company',
    businessType: 'CORPORATION' as const,
    hasHandelsregister: true,
    isRegisteredBusiness: true,
    isRegisteredVerein: false,
    isSociety: false,
    isAuthorizedPerson: false,
    hasGewerbeanmeldung: false,
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('createVerificationRequest', () => {
    it('should create document verification request', async () => {
      const mockVerification = {
        id: 'verification-1',
        userId: 'user-1',
        verificationType: 'DOCUMENT',
        status: 'PENDING',
      }

      ;(prisma.verificationDocument.findFirst as jest.Mock).mockResolvedValue(null)
      ;(prisma.verificationDocument.create as jest.Mock).mockResolvedValue(mockVerification)

      const result = await ConsolidatedVerificationService.createVerificationRequest({
        userId: 'user-1',
        verificationType: 'DOCUMENT',
        documentType: 'ID_CARD',
        files: [
          {
            fileName: 'id_card.pdf',
            storedName: 'stored_id_card.pdf',
            filePath: '/uploads/stored_id_card.pdf',
            fileSize: 1024,
            mimeType: 'application/pdf',
          },
        ],
      })

      expect(result).toEqual(mockVerification)
      expect(prisma.verificationDocument.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          verificationType: 'DOCUMENT',
          documentType: 'ID_CARD',
          fileName: 'id_card.pdf',
          storedName: 'stored_id_card.pdf',
          filePath: '/uploads/stored_id_card.pdf',
          fileSize: 1024,
          mimeType: 'application/pdf',
          businessDetails: null,
          status: 'PENDING',
        },
      })
    })

    it('should create business verification request', async () => {
      const mockVerification = {
        id: 'verification-2',
        userId: 'user-1',
        verificationType: 'BUSINESS',
        status: 'PENDING',
      }

      ;(prisma.verificationDocument.findFirst as jest.Mock).mockResolvedValue(null)
      ;(prisma.verificationDocument.create as jest.Mock).mockResolvedValue(mockVerification)

      const result = await ConsolidatedVerificationService.createBusinessVerification(
        'user-1',
        mockBusinessDetails,
        []
      )

      expect(result).toEqual(mockVerification)
    })

    it('should throw error if verification already in progress', async () => {
      ;(prisma.verificationDocument.findFirst as jest.Mock).mockResolvedValue({
        id: 'existing-verification',
        status: 'PENDING',
      })

      await expect(
        ConsolidatedVerificationService.createVerificationRequest({
          userId: 'user-1',
          verificationType: 'DOCUMENT',
        })
      ).rejects.toThrow('Verifikation bereits in Bearbeitung')
    })
  })

  describe('updateVerificationStatus', () => {
    it('should update verification status to verified', async () => {
      const mockVerification = {
        id: 'verification-1',
        userId: 'user-1',
        status: 'VERIFIED',
        verifiedAt: new Date(),
      }

      ;(prisma.verificationDocument.update as jest.Mock).mockResolvedValue(mockVerification)
      ;(prisma.user.update as jest.Mock).mockResolvedValue({})

      const result = await ConsolidatedVerificationService.updateVerificationStatus(
        'verification-1',
        'VERIFIED',
        'admin-1'
      )

      expect(result).toEqual(mockVerification)
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: {
          verificationStatus: 'VERIFIED',
          verificationLimit: 1000.0,
        },
      })
    })

    it('should update verification status to rejected', async () => {
      const mockVerification = {
        id: 'verification-1',
        userId: 'user-1',
        status: 'REJECTED',
        rejectionReason: 'Invalid document',
      }

      ;(prisma.verificationDocument.update as jest.Mock).mockResolvedValue(mockVerification)

      const result = await ConsolidatedVerificationService.updateVerificationStatus(
        'verification-1',
        'REJECTED',
        'admin-1',
        'Invalid document'
      )

      expect(result).toEqual(mockVerification)
      expect(prisma.user.update).not.toHaveBeenCalled()
    })
  })

  describe('validateBusinessDetails', () => {
    it('should validate correct business details', () => {
      const isValid = ConsolidatedVerificationService.validateBusinessDetails(mockBusinessDetails)
      expect(isValid).toBe(true)
    })

    it('should reject business details with missing company name', () => {
      const invalidDetails = {
        ...mockBusinessDetails,
        companyName: '',
      }

      const isValid = ConsolidatedVerificationService.validateBusinessDetails(invalidDetails)
      expect(isValid).toBe(false)
    })

    it('should reject corporation without handelsregister', () => {
      const invalidDetails = {
        ...mockBusinessDetails,
        businessType: 'CORPORATION' as const,
        hasHandelsregister: false,
      }

      const isValid = ConsolidatedVerificationService.validateBusinessDetails(invalidDetails)
      expect(isValid).toBe(false)
    })
  })

  describe('calculateVerificationLimit', () => {
    it('should return highest limit for verified business accounts', () => {
      const limit = ConsolidatedVerificationService.calculateVerificationLimit(
        'BUSINESS',
        'VERIFIED',
        true
      )
      expect(limit).toBe(5000.0)
    })

    it('should return standard limit for verified personal accounts', () => {
      const limit = ConsolidatedVerificationService.calculateVerificationLimit(
        'PERSONAL',
        'VERIFIED',
        false
      )
      expect(limit).toBe(1000.0)
    })

    it('should return base limit for unverified accounts', () => {
      const limit = ConsolidatedVerificationService.calculateVerificationLimit(
        'PERSONAL',
        'PENDING',
        false
      )
      expect(limit).toBe(250.0)
    })
  })
})
