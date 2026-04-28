import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals'

// Mock Prisma - must be before imports
jest.mock('../lib/prisma', () => ({
  prisma: {
    setting: {
      findMany: jest.fn(),
      upsert: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    priceAdjustmentLog: {
      create: jest.fn(),
    },
    notification: {
      create: jest.fn(),
    },
    verificationDocument: {
      findMany: jest.fn(),
    },
    businessDetails: {
      findUnique: jest.fn(),
    },
  },
}))

import { prisma } from '../lib/prisma'
import { 
  getPriceAdjustmentSettings, 
  calculateAdjustedPrice, 
  getAdjustedPriceForUser,
  updatePriceAdjustmentSettings 
} from '../lib/price-adjustment'
import { 
  getVerificationLimitInfo, 
  canPerformTransaction, 
  updateVerificationStatus 
} from '../lib/verification-limits'

// Type assertion for mocked prisma
const mockedPrisma = prisma as any

describe('Price Adjustment System', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('getPriceAdjustmentSettings', () => {
    it('should return default settings when no settings exist', async () => {
      mockedPrisma.setting.findMany.mockResolvedValue([])
      
      const settings = await getPriceAdjustmentSettings()
      
      expect(settings).toEqual({
        personalAdjustment: 0,
        businessAdjustment: 0
      })
    })

    it('should return correct settings from database', async () => {
      const mockSettings = [
        { key: 'price_adjustment_personal', value: '10.5' },
        { key: 'price_adjustment_business', value: '-5.0' }
      ]
      mockedPrisma.setting.findMany.mockResolvedValue(mockSettings)
      
      const settings = await getPriceAdjustmentSettings()
      
      expect(settings).toEqual({
        personalAdjustment: 10.5,
        businessAdjustment: -5.0
      })
    })
  })

  describe('calculateAdjustedPrice', () => {
    it('should calculate correct price with positive adjustment', () => {
      const result = calculateAdjustedPrice(100, 'PERSONAL', 10)
      
      expect(result).toEqual({
        originalPrice: 100,
        adjustedPrice: 110,
        adjustmentPercentage: 10,
        accountType: 'PERSONAL'
      })
    })

    it('should calculate correct price with negative adjustment', () => {
      const result = calculateAdjustedPrice(100, 'BUSINESS', -15)
      
      expect(result).toEqual({
        originalPrice: 100,
        adjustedPrice: 85,
        adjustmentPercentage: -15,
        accountType: 'BUSINESS'
      })
    })

    it('should round to 2 decimal places', () => {
      const result = calculateAdjustedPrice(99.99, 'PERSONAL', 10.5)
      
      expect(result.adjustedPrice).toBeCloseTo(110.49, 2)
    })
  })

  describe('getAdjustedPriceForUser', () => {
    it('should return adjusted price for personal account', async () => {
      const mockSettings = [
        { key: 'price_adjustment_personal', value: '5' }
      ]
      mockedPrisma.setting.findMany.mockResolvedValue(mockSettings)
      
      const result = await getAdjustedPriceForUser(100, 'PERSONAL')
      
      expect(result.adjustedPrice).toBe(105)
      expect(result.accountType).toBe('PERSONAL')
    })
  })
})

describe('Verification Limits System', () => {
  const mockUser = {
    id: 'user-1',
    accountType: 'PERSONAL' as const,
    verificationStatus: 'PENDING' as const,
    verificationLimit: 250,
    balance: 0,
    verificationDocuments: [],
    businessDetails: null
  }

  beforeEach(() => {
    jest.clearAllMocks()
      mockedPrisma.user.findUnique.mockResolvedValue(mockUser)
    // Mock verificationDocument and businessDetails to return empty/null by default
      mockedPrisma.verificationDocument.findMany.mockResolvedValue([])
      mockedPrisma.businessDetails.findUnique.mockResolvedValue(null)
  })

  describe('getVerificationLimitInfo', () => {
    it('should return correct limit info for personal account', async () => {
      const result = await getVerificationLimitInfo('user-1')
      
      expect(result.currentLimit).toBe(250) // From mockUser.verificationLimit
      expect(result.maxLimit).toBe(250)
      expect(result.isVerified).toBe(false)
      expect(result.verificationStatus).toBe('PENDING')
      expect(result.accountType).toBe('PERSONAL')
      expect(result.requiredDocuments).toEqual([])
      expect(result.missingDocuments).toEqual([])
    })

    it('should require ID card for personal account with high balance', async () => {
      const userWithHighBalance = {
        ...mockUser,
        balance: 300
      }
      mockedPrisma.user.findUnique.mockResolvedValue(userWithHighBalance)
      
      const result = await getVerificationLimitInfo('user-1')
      
      expect(result.requiredDocuments).toContain('ID_CARD')
      expect(result.missingDocuments).toContain('ID_CARD')
    })

    it('should not mark uploaded and verified documents as missing', async () => {
      const userWithHighBalance = {
        ...mockUser,
        balance: 300
      }
      mockedPrisma.user.findUnique.mockResolvedValue(userWithHighBalance)
      // Mock verified ID card document
      mockedPrisma.verificationDocument.findMany.mockResolvedValue([
        {
          id: 'doc-1',
          userId: 'user-1',
          documentType: 'ID_CARD',
          status: 'VERIFIED'
        }
      ])
      
      const result = await getVerificationLimitInfo('user-1')
      
      expect(result.requiredDocuments).toContain('ID_CARD')
      expect(result.missingDocuments).not.toContain('ID_CARD')
    })

    it('should return higher limit for verified users', async () => {
      const verifiedUser = {
        ...mockUser,
        verificationStatus: 'VERIFIED' as const
      }
      mockedPrisma.user.findUnique.mockResolvedValue(verifiedUser)
      
      const result = await getVerificationLimitInfo('user-1')
      
      expect(result.maxLimit).toBe(10000)
      expect(result.isVerified).toBe(true)
    })
  })

  describe('canPerformTransaction', () => {
    it('should allow direct payments without limit', async () => {
      const result = await canPerformTransaction('user-1', 1000, 'DIRECT_PAYMENT')
      
      expect(result.allowed).toBe(true)
    })

    it('should allow balance increase within limit', async () => {
      // Mock user with verificationLimit set (currentLimit will be 250, maxLimit is 250)
      // The logic checks: newBalance = currentLimit + amount > maxLimit
      // If currentLimit is 250 and maxLimit is 250, then any amount > 0 would exceed
      // So we need to test with a user that has currentLimit < maxLimit
      // Or we test with 0 amount which doesn't exceed
      // Actually, let's use a user with lower currentLimit
      const userWithLowerLimit = {
        ...mockUser,
        verificationLimit: 100 // Current limit is 100, max is 250, so 100€ increase is OK
      }
      mockedPrisma.user.findUnique.mockResolvedValue(userWithLowerLimit)
      
      const result = await canPerformTransaction('user-1', 100, 'BALANCE_INCREASE')
      
      // 100 + 100 = 200 <= 250, so it should be allowed
      expect(result.allowed).toBe(true)
      expect(result.currentLimit).toBe(100) // From userWithLowerLimit.verificationLimit
    })

    it('should reject balance increase exceeding limit for unverified users', async () => {
      const result = await canPerformTransaction('user-1', 500, 'BALANCE_INCREASE')
      
      expect(result.allowed).toBe(false)
      expect(result.reason).toContain('Verifizierung erforderlich')
    })

    it('should allow any balance increase for verified users', async () => {
      const verifiedUser = {
        ...mockUser,
        verificationStatus: 'VERIFIED' as const
      }
      mockedPrisma.user.findUnique.mockResolvedValue(verifiedUser)
      
      const result = await canPerformTransaction('user-1', 15000, 'BALANCE_INCREASE')
      
      expect(result.allowed).toBe(true)
    })
  })

  describe('updateVerificationStatus', () => {
    it('should update user status and increase limit when verified', async () => {
      mockedPrisma.user.update.mockResolvedValue({})
      mockedPrisma.notification.create.mockResolvedValue({})
      
      await updateVerificationStatus('user-1', 'VERIFIED', 'admin-1')
      
      expect(mockedPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: {
          verificationStatus: 'VERIFIED',
          verificationLimit: 10000,
          updatedAt: expect.any(Date)
        }
      })
    })

    it('should create notification when status is updated', async () => {
      mockedPrisma.user.update.mockResolvedValue({})
      mockedPrisma.notification.create.mockResolvedValue({})
      
      await updateVerificationStatus('user-1', 'REJECTED', 'admin-1', 'Invalid documents')
      
      expect(mockedPrisma.notification.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          title: 'Verifizierungsstatus aktualisiert',
          message: 'Ihre Verifizierung wurde abgelehnt. Grund: Invalid documents',
          type: 'ERROR'
        }
      })
    })
  })
})

describe('Business Account Validation', () => {
  const mockBusinessUser = {
    id: 'business-user-1',
    accountType: 'BUSINESS' as const,
    verificationStatus: 'PENDING' as const,
    verificationLimit: 250,
    balance: 0,
    verificationDocuments: [],
    businessDetails: {
      companyName: 'Test Company',
      businessType: 'GESELLSCHAFT',
      hasHandelsregister: true,
      isSociety: true
    }
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockedPrisma.user.findUnique.mockResolvedValue(mockBusinessUser)
    // Mock verificationDocument and businessDetails for business accounts
      mockedPrisma.verificationDocument.findMany.mockResolvedValue([])
    mockedPrisma.businessDetails.findUnique.mockResolvedValue(mockBusinessUser.businessDetails)
  })

  it('should require correct documents for business account', async () => {
    const result = await getVerificationLimitInfo('business-user-1')
    
    expect(result.requiredDocuments).toContain('ID_CARD')
    expect(result.requiredDocuments).toContain('GEWERBEANMELDUNG')
    expect(result.requiredDocuments).toContain('HANDELSREGISTER')
    expect(result.requiredDocuments).toContain('PARTNERSHIP_CONTRACT')
  })

  it('should allow verified business accounts to have higher limits', async () => {
    const verifiedBusinessUser = {
      ...mockBusinessUser,
      verificationStatus: 'VERIFIED' as const
    }
    mockedPrisma.user.findUnique.mockResolvedValue(verifiedBusinessUser)
    
    const result = await getVerificationLimitInfo('business-user-1')
    
    expect(result.maxLimit).toBe(10000)
    expect(result.isVerified).toBe(true)
  })
})
