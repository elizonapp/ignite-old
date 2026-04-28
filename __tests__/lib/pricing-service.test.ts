/**
 * Pricing Service Tests
 */

import { pricingService } from '@/lib/services/pricing'
import { ValidationError } from '@/lib/validation'
import { prisma } from '@/lib/prisma'

// Mock Prisma client
jest.mock('@/lib/prisma', () => ({
  prisma: {
    product: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
    },
    discount: {
      findUnique: jest.fn(),
    },
    setting: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
  },
}))

// Mock configuration options validation
jest.mock('@/lib/config-options', () => ({
  isValidInternetSpeed: jest.fn(() => true),
  isValidIPv4Option: jest.fn(() => true),
  isValidVPSTemplate: jest.fn(() => true),
  isValidDedicatedSystem: jest.fn(() => true),
}))

// Mock rate limiting
jest.mock('@/lib/rateLimit', () => ({
  rateLimit: jest.fn(),
}))

// Type the mocks properly
const mockPrisma = prisma as unknown as {
  product: {
    findFirst: jest.Mock
    findUnique: jest.Mock
    findMany: jest.Mock
    create: jest.Mock
  }
  discount: {
    findUnique: jest.Mock
  }
  setting: {
    findMany: jest.Mock
    findUnique: jest.Mock
  }
}

describe('PricingService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('calculateVPSPricing', () => {
    const mockVpsProduct = {
      id: 'vps-intel-xeon',
      name: 'Intel Xeon VPS',
      type: 'VPS',
      category: 'vps',
      description: 'Intel Xeon VPS servers',
      status: 'ACTIVE',
      basePrice: 5.0,
      configuration: JSON.stringify({
        type: 'VPS',
        virtualization: ['LXC', 'KVM'],
        minRam: 1,
        maxRam: 32,
        minCpu: 1,
        maxCpu: 8,
        minStorage: 10,
        maxStorage: 1000,
        includedRam: 0,
        includedCpu: 0,
        includedStorage: 0
      }),
      features: '["CPU: Intel Xeon", "Flexible RAM", "Flexible Storage", "24/7 Support"]',
      cpuFamily: 'intel-xeon',
      ramPricePerGB: 0.5,
      cpuPricePerVCore: 1.0,
      storagePricePer10GB: 0.25,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    beforeEach(() => {
      mockPrisma.product.findFirst.mockResolvedValue(mockVpsProduct)
      mockPrisma.product.findMany.mockResolvedValue([])
      mockPrisma.product.create.mockResolvedValue(mockVpsProduct)
      // Mock settings for IPv4 pricing
      mockPrisma.setting.findMany.mockResolvedValue([
        { key: 'ipv4_price_per_ip', value: '1.0' },
        { key: 'traffic_price_per_tb', value: '0.50' },
        { key: 'traffic_included_tb', value: '1.0' }
      ])
      // Mock setting.findUnique for setup fee
      mockPrisma.setting.findUnique.mockResolvedValue({ key: 'ipv4_setup_fee', value: '2.0' })
    })

    test('should calculate VPS pricing correctly', async () => {
      const request = {
        cpuFamily: 'intel-xeon',
        ram: 4,
        cpu: 2,
        storage: 50,
        duration: 1,
        ipv4Count: 1,
        virtualization: 'LXC' as const,
        template: 'ubuntu-22.04'
      }

      const result = await pricingService.calculateVPSPricing(request)

      expect(result).toEqual({
        monthlyPrice: 10.25, // 5.0 + 2.0 + 2.0 + 1.25 + 0 = 10.25
        totalPrice: 10.25,
        setupFee: 0, // Only IPv4 setup fee, first IP is free so no setup fee
        totalWithSetup: 10.25,
        breakdown: {
          basePrice: 5.0,
          ramCost: 2.0, // 4 * 0.5
          cpuCost: 2.0, // 2 * 1.0
          storageCost: 1.25, // Math.ceil(50/10) * 0.25 = 5 * 0.25
          ipv4Cost: 0, // First IP is free
          virtualizationSurcharge: 0, // LXC has no surcharge
          internetSpeedCost: 0
        }
      })
    })

    test('should apply KVM virtualization surcharge', async () => {
      const request = {
        cpuFamily: 'intel-xeon',
        ram: 4,
        cpu: 2,
        storage: 50,
        duration: 1,
        ipv4Count: 1,
        virtualization: 'KVM' as const
      }

      const result = await pricingService.calculateVPSPricing(request)

      // Base total: 5 + 2 + 2 + 1.25 + 0 = 10.25
      // KVM surcharge: 10.25 * 0.05 = 0.5125, rounded to 0.51
      // Monthly price: 10.25 + 0.5125 = 10.7625, rounded to 10.76
      expect(result.monthlyPrice).toBeCloseTo(10.76, 2)
      expect(result.breakdown.virtualizationSurcharge).toBeCloseTo(0.51, 2)
    })

    test('should calculate IPv4 costs correctly', async () => {
      const request = {
        cpuFamily: 'intel-xeon',
        ram: 4,
        cpu: 2,
        storage: 50,
        duration: 1,
        ipv4Count: 3, // First is free, additional 2 cost €1 each
        virtualization: 'LXC' as const,
        template: 'ubuntu-22.04'
      }

      const result = await pricingService.calculateVPSPricing(request)

      // IPv4 cost = (3 - 1) * 1.0 (ip cost) + (3 - 1) * 1.0 * 0.50 (traffic cost) = 2.0 + 1.0 = 3.0
      expect(result.breakdown.ipv4Cost).toBe(3.0)
    })

    test('should calculate multi-month pricing', async () => {
      const request = {
        cpuFamily: 'intel-xeon',
        ram: 4,
        cpu: 2,
        storage: 50,
        duration: 3,
        ipv4Count: 1,
        virtualization: 'LXC' as const,
        template: 'ubuntu-22.04'
      }

      const result = await pricingService.calculateVPSPricing(request)

      expect(result.totalPrice).toBe(result.monthlyPrice * 3)
    })

    test('should validate required fields', async () => {
      const invalidRequests = [
        { /* missing cpuFamily */ ram: 4, cpu: 2, storage: 50 },
        { cpuFamily: '', ram: 4, cpu: 2, storage: 50 },
        { cpuFamily: 'intel-xeon', /* missing ram */ cpu: 2, storage: 50 },
        { cpuFamily: 'intel-xeon', ram: 4, /* missing cpu */ storage: 50 },
        { cpuFamily: 'intel-xeon', ram: 4, cpu: 2 /* missing storage */ },
      ]

      for (const request of invalidRequests) {
        await expect(pricingService.calculateVPSPricing(request as any))
          .rejects.toThrow(ValidationError)
      }
    })

    test('should validate field ranges', async () => {
      const invalidRequests = [
        { cpuFamily: 'intel-xeon', ram: 0, cpu: 2, storage: 50 }, // ram too low
        { cpuFamily: 'intel-xeon', ram: 2000, cpu: 2, storage: 50 }, // ram too high
        { cpuFamily: 'intel-xeon', ram: 4, cpu: 0, storage: 50 }, // cpu too low
        { cpuFamily: 'intel-xeon', ram: 4, cpu: 200, storage: 50 }, // cpu too high
        { cpuFamily: 'intel-xeon', ram: 4, cpu: 2, storage: 0 }, // storage too low
      ]

      for (const request of invalidRequests) {
        await expect(pricingService.calculateVPSPricing(request as any))
          .rejects.toThrow(ValidationError)
      }
    })

    test('should reject invalid virtualization types', async () => {
      const request = {
        cpuFamily: 'intel-xeon',
        ram: 4,
        cpu: 2,
        storage: 50,
        virtualization: 'INVALID' as any
      }

      await expect(pricingService.calculateVPSPricing(request))
        .rejects.toThrow('Virtualisierung muss LXC oder KVM sein')
    })

    test('should handle missing VPS product', async () => {
      mockPrisma.product.findFirst.mockResolvedValue(null)
      mockPrisma.product.findMany.mockResolvedValue([])

      const request = {
        cpuFamily: 'nonexistent-cpu',
        ram: 4,
        cpu: 2,
        storage: 50,
        virtualization: 'KVM' as const
      }

      await expect(pricingService.calculateVPSPricing(request))
        .rejects.toThrow(/Kein aktives VPS-Produkt für CPU-Familie gefunden.*nonexistent-cpu/)
    })

    test('should use default values for optional parameters', async () => {
      const request = {
        cpuFamily: 'intel-xeon',
        ram: 4,
        cpu: 2,
        storage: 50,
        virtualization: 'KVM' as const
        // Missing duration, ipv4Count, but virtualization is KVM (no template needed)
      }

      const result = await pricingService.calculateVPSPricing(request)

      // Should use defaults: duration=1, ipv4Count=1, virtualization=KVM
      expect(result.totalPrice).toBe(result.monthlyPrice)
      expect(result.breakdown.ipv4Cost).toBe(0)
      expect(result.breakdown.virtualizationSurcharge).toBeGreaterThan(0) // KVM has surcharge
    })
  })

  describe('calculateDedicatedPricing', () => {
    const mockProduct = {
      id: 'product-1',
      name: 'Test Server',
      type: 'DEDICATED',
      basePrice: 100.0,
      configuration: JSON.stringify({
        maxIPs: 10,
        setup: 25.0
      }),
      status: 'ACTIVE'
    }

    beforeEach(() => {
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct)
      mockPrisma.product.findMany.mockResolvedValue([])
      // Mock settings for IPv4 pricing
      mockPrisma.setting.findMany.mockResolvedValue([
        { key: 'ipv4_price_per_ip', value: '1.0' },
        { key: 'traffic_price_per_tb', value: '0.50' },
        { key: 'traffic_included_tb', value: '1.0' }
      ])
      // Mock setting.findUnique for setup fee
      mockPrisma.setting.findUnique.mockResolvedValue({ key: 'ipv4_setup_fee', value: '2.0' })
    })

    test('should calculate dedicated server pricing correctly', async () => {
      const request = {
        productId: 'product-1',
        ipv4Count: 1,
        internetSpeed: 100
      }

      const result = await pricingService.calculateDedicatedPricing(request)

      expect(result).toEqual({
        monthlyPrice: 100.0, // base price + 0 ipv4 cost + 0 internet cost
        setupFee: 25.0, // server setup fee only (no IPv4 setup fee for first IP)
        totalPrice: 125.0, // monthlyPrice + setupFee
        totalWithSetup: 125.0, // monthlyPrice + setupFee
        breakdown: {
          basePrice: 100.0,
          ipv4Cost: 0, // First IP is free
          internetSpeedCost: 0, // 100 Mbps is free
          serverSetupFee: 25.0,
          ipv4SetupFee: 0, // First IP has no setup fee
          setupFee: 25.0
        }
      })
    })

    test('should calculate IPv4 costs for dedicated servers', async () => {
      const request = {
        productId: 'product-1',
        ipv4Count: 3, // First is free, additional 2 cost €1 each
        internetSpeed: 100
      }

      const result = await pricingService.calculateDedicatedPricing(request)

      // IPv4 cost = (3 - 1) * 1.0 (ip cost) + (3 - 1) * 1.0 * 0.50 (traffic cost) = 2.0 + 1.0 = 3.0
      expect(result.monthlyPrice).toBe(103.0) // 100 + 3
      expect(result.breakdown.ipv4Cost).toBe(3.0)
    })

    test('should calculate internet speed costs', async () => {
      const request = {
        productId: 'product-1',
        ipv4Count: 1,
        internetSpeed: 1000 // 1000 Mbps costs €200
      }

      const result = await pricingService.calculateDedicatedPricing(request)

      expect(result.monthlyPrice).toBe(300.0) // 100 + 0 + 200
      expect(result.breakdown.internetSpeedCost).toBe(200.0)
    })

    test('should throw error when configuration parsing fails', async () => {
      const productWithInvalidConfig = {
        ...mockProduct,
        configuration: 'invalid-json'
      }
      mockPrisma.product.findUnique.mockResolvedValue(productWithInvalidConfig)

      const request = {
        productId: 'product-1',
        ipv4Count: 1,
        internetSpeed: 100
      }

      // The implementation throws an error when configuration parsing fails
      await expect(pricingService.calculateDedicatedPricing(request))
        .rejects.toThrow(/Fehler beim Parsen der Produktkonfiguration/)
    })

    test('should validate required productId', async () => {
      const invalidRequests = [
        { /* missing productId */ ipv4Count: 1 },
        { productId: '', ipv4Count: 1 },
        { productId: null, ipv4Count: 1 },
      ]

      for (const request of invalidRequests) {
        await expect(pricingService.calculateDedicatedPricing(request as any))
          .rejects.toThrow(ValidationError)
      }
    })

    test('should validate internet speed options', async () => {
      const request = {
        productId: 'product-1',
        ipv4Count: 1,
        internetSpeed: 500 // Invalid speed
      }

      await expect(pricingService.calculateDedicatedPricing(request))
        .rejects.toThrow(/Internetgeschwindigkeit muss/)
    })

    test('should handle missing product', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null)
      mockPrisma.product.findMany.mockResolvedValue([])

      const request = {
        productId: 'nonexistent-product',
        ipv4Count: 1
      }

      await expect(pricingService.calculateDedicatedPricing(request))
        .rejects.toThrow(/Produkt nicht gefunden oder inaktiv/)
    })

    test('should use default values for optional parameters', async () => {
      const request = {
        productId: 'product-1'
        // Missing ipv4Count, internetSpeed
      }

      const result = await pricingService.calculateDedicatedPricing(request)

      // Should use defaults: ipv4Count=1, internetSpeed=100
      expect(result.breakdown.ipv4Cost).toBe(0)
      expect(result.breakdown.internetSpeedCost).toBe(0)
    })
  })

  describe('validateConfiguration', () => {
    const mockVpsProduct = {
      id: 'vps-intel-xeon',
      name: 'Intel Xeon VPS',
      type: 'VPS',
      category: 'vps',
      description: 'Intel Xeon VPS servers',
      status: 'ACTIVE',
      basePrice: 5.0,
      configuration: JSON.stringify({
        type: 'VPS',
        virtualization: ['LXC', 'KVM'],
        minRam: 1,
        maxRam: 64,
        minCpu: 1,
        maxCpu: 16,
        minStorage: 10,
        maxStorage: 500,
        includedRam: 0,
        includedCpu: 0,
        includedStorage: 0
      }),
      features: '["CPU: Intel Xeon", "Flexible RAM", "Flexible Storage", "24/7 Support"]',
      cpuFamily: 'intel-xeon',
      ramPricePerGB: 0.5,
      cpuPricePerVCore: 1.0,
      storagePricePer10GB: 0.25,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const mockDedicatedProduct = {
      id: 'dedicated-1',
      type: 'DEDICATED',
      status: 'ACTIVE',
      basePrice: 100,
      configuration: JSON.stringify({
        setupFee: 25.0
      })
    }

    test('should validate VPS configuration successfully', async () => {
      mockPrisma.product.findFirst.mockResolvedValue(mockVpsProduct)

      const config = {
        cpuFamily: 'intel-xeon',
        ram: 4,
        cpu: 2,
        storage: 50,
        ipv4Count: 2,
        template: 'ub22'
      }

      const result = await pricingService.validateConfiguration('VPS', config)
      expect(result).toBe(true)
    })

    test('should validate dedicated server configuration successfully', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(mockDedicatedProduct)

      const config = {
        productId: 'dedicated-1',
        ipv4Count: 2,
        internetSpeed: 1000,
        system: 'ubuntu-22.10-lts-server'
      }

      const result = await pricingService.validateConfiguration('DEDICATED', config)
      expect(result).toBe(true)
    })

    test('should throw error for missing VPS cpuFamily', async () => {
      const config = {
        ram: 4,
        cpu: 2,
        storage: 50
        // Missing cpuFamily
      }

      await expect(pricingService.validateConfiguration('VPS', config))
        .rejects.toThrow('cpuFamily ist erforderlich und muss eine Zeichenkette sein')
    })

    test('should throw error for missing dedicated productId', async () => {
      const config = {
        ipv4Count: 2,
        internetSpeed: 1000
        // Missing productId
      }

      await expect(pricingService.validateConfiguration('DEDICATED', config))
        .rejects.toThrow('productId ist erforderlich und muss eine Zeichenkette sein')
    })

    test('should validate VPS resource limits', async () => {
      mockPrisma.product.findFirst.mockResolvedValue(mockVpsProduct)

      const invalidConfigs = [
        { cpuFamily: 'intel-xeon', ram: 0, cpu: 2, storage: 50 }, // RAM too low
        { cpuFamily: 'intel-xeon', ram: 100, cpu: 2, storage: 50 }, // RAM too high
        { cpuFamily: 'intel-xeon', ram: 4, cpu: 0, storage: 50 }, // CPU too low
        { cpuFamily: 'intel-xeon', ram: 4, cpu: 20, storage: 50 }, // CPU too high
        { cpuFamily: 'intel-xeon', ram: 4, cpu: 2, storage: 5 }, // Storage too low
        { cpuFamily: 'intel-xeon', ram: 4, cpu: 2, storage: 1500 }, // Storage too high
      ]

      for (const config of invalidConfigs) {
        await expect(pricingService.validateConfiguration('VPS', config))
          .rejects.toThrow()
      }
    })

    test('should handle missing VPS product gracefully', async () => {
      mockPrisma.product.findFirst.mockResolvedValue(null)
      mockPrisma.product.findMany.mockResolvedValue([])

      const config = {
        cpuFamily: 'intel-xeon',
        ram: 4,
        cpu: 2,
        storage: 50
      }

      await expect(pricingService.validateConfiguration('VPS', config))
        .rejects.toThrow(/Kein aktives VPS-Produkt für CPU-Familie gefunden/)
    })

    test('should throw error when configuration parsing fails', async () => {
      const productWithBadConfig = {
        ...mockVpsProduct,
        configuration: 'invalid-json'
      }
      mockPrisma.product.findFirst.mockResolvedValue(productWithBadConfig)

      const config = {
        cpuFamily: 'intel-xeon',
        ram: 4,
        cpu: 2,
        storage: 50
      }

      // The implementation throws an error when configuration parsing fails
      // because it can't validate limits without a valid configuration
      await expect(pricingService.validateConfiguration('VPS', config))
        .rejects.toThrow(/RAM-Limits fehlen in der Produktkonfiguration/)
    })
  })

  describe('validateDiscount', () => {
    const mockDiscount = {
      id: 'discount-1',
      code: 'SAVE10',
      type: 'PERCENTAGE',
      value: 10,
      description: '10% off',
      isActive: true,
      validFrom: new Date(Date.now() - 86400000), // 1 day ago
      validUntil: new Date(Date.now() + 86400000), // 1 day from now
      minAmount: 5.0,
      maxUses: 100,
      usedCount: 50,
      maxDiscount: 50.0
    }

    beforeEach(() => {
      // Reset mock for each test
      mockPrisma.discount.findUnique.mockResolvedValue(mockDiscount)
    })

    test('should validate valid discount successfully', async () => {
      mockPrisma.discount.findUnique.mockResolvedValue(mockDiscount)

      const request = {
        code: 'SAVE10',
        orderAmount: 100.0,
        ipAddress: '127.0.0.1'
      }

      const result = await pricingService.validateDiscount(request)

      expect(result.valid).toBe(true)
      expect(result.discount).toEqual({
        id: 'discount-1',
        code: 'SAVE10',
        type: 'PERCENTAGE',
        value: 10,
        description: '10% off',
        discountAmount: 10.0 // 10% of 100
      })
    })

    test('should calculate fixed amount discount correctly', async () => {
      const fixedDiscount = {
        ...mockDiscount,
        type: 'FIXED_AMOUNT',
        value: 15.0
      }
      mockPrisma.discount.findUnique.mockResolvedValue(fixedDiscount)

      const request = {
        code: 'SAVE10',
        orderAmount: 100.0
      }

      const result = await pricingService.validateDiscount(request)

      expect(result.valid).toBe(true)
      expect(result.discount?.discountAmount).toBe(15.0)
    })

    test('should apply maximum discount limit', async () => {
      const discountWithMax = {
        ...mockDiscount,
        maxDiscount: 5.0 // Max €5 discount
      }
      mockPrisma.discount.findUnique.mockResolvedValue(discountWithMax)

      const request = {
        code: 'SAVE10',
        orderAmount: 100.0 // 10% would be €10, but max is €5
      }

      const result = await pricingService.validateDiscount(request)

      expect(result.valid).toBe(true)
      expect(result.discount?.discountAmount).toBe(5.0)
    })

    test('should not exceed order amount for fixed discounts', async () => {
      const largeFixedDiscount = {
        ...mockDiscount,
        type: 'FIXED_AMOUNT',
        value: 150.0
      }
      mockPrisma.discount.findUnique.mockResolvedValue(largeFixedDiscount)

      const request = {
        code: 'SAVE10',
        orderAmount: 100.0
      }

      const result = await pricingService.validateDiscount(request)

      expect(result.valid).toBe(true)
      expect(result.discount?.discountAmount).toBe(100.0) // Can't exceed order amount
    })

    test('should reject invalid discount codes', async () => {
      mockPrisma.discount.findUnique.mockResolvedValue(null)

      const request = {
        code: 'INVALID',
        orderAmount: 100.0
      }

      const result = await pricingService.validateDiscount(request)

      expect(result.valid).toBe(false)
      expect(result.error).toBe('Ungültiger Rabattcode')
    })

    test('should reject inactive discounts', async () => {
      const inactiveDiscount = {
        ...mockDiscount,
        isActive: false
      }
      mockPrisma.discount.findUnique.mockResolvedValue(inactiveDiscount)

      const request = {
        code: 'SAVE10',
        orderAmount: 100.0
      }

      const result = await pricingService.validateDiscount(request)

      expect(result.valid).toBe(false)
      expect(result.error).toBe('Dieser Rabattcode ist nicht mehr aktiv')
    })

    test('should reject expired discounts', async () => {
      const expiredDiscount = {
        ...mockDiscount,
        validUntil: new Date(Date.now() - 86400000) // Expired 1 day ago
      }
      mockPrisma.discount.findUnique.mockResolvedValue(expiredDiscount)

      const request = {
        code: 'SAVE10',
        orderAmount: 100.0
      }

      const result = await pricingService.validateDiscount(request)

      expect(result.valid).toBe(false)
      expect(result.error).toBe('Dieser Rabattcode ist abgelaufen')
    })

    test('should reject discounts below minimum amount', async () => {
      const request = {
        code: 'SAVE10',
        orderAmount: 3.0 // Below minAmount of 5.0
      }

      mockPrisma.discount.findUnique.mockResolvedValue(mockDiscount)

      const result = await pricingService.validateDiscount(request)

      expect(result.valid).toBe(false)
      expect(result.error).toBe('Mindestbestellbetrag von €5.00 erforderlich')
    })

    test('should reject discounts that have reached usage limit', async () => {
      const maxedDiscount = {
        ...mockDiscount,
        maxUses: 10,
        usedCount: 10 // Reached limit
      }
      mockPrisma.discount.findUnique.mockResolvedValue(maxedDiscount)

      const request = {
        code: 'SAVE10',
        orderAmount: 100.0
      }

      const result = await pricingService.validateDiscount(request)

      expect(result.valid).toBe(false)
      expect(result.error).toBe('Dieser Rabattcode hat sein Nutzungslimit erreicht')
    })

    test('should validate and sanitize discount code', async () => {
      const request = {
        code: 'save10', // lowercase
        orderAmount: 100.0
      }

      mockPrisma.discount.findUnique.mockResolvedValue(mockDiscount)

      await pricingService.validateDiscount(request)

      // Should convert to uppercase
      expect(mockPrisma.discount.findUnique).toHaveBeenCalledWith({
        where: { code: 'SAVE10' }
      })
    })
  })
})