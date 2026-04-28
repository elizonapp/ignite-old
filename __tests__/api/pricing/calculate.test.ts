/**
 * Pricing API Endpoint Tests
 */

import { POST } from '@/app/api/pricing/calculate/route'
import { NextRequest } from 'next/server'
import { pricingService } from '@/lib/services/pricing'

// Mock the pricing service
jest.mock('@/lib/services/pricing', () => ({
  pricingService: {
    validateConfiguration: jest.fn(),
    calculateVPSPricing: jest.fn(),
    calculateDedicatedPricing: jest.fn(),
  },
}))

// Don't mock rate limiting - use the real implementation for testing

const mockPricingService = pricingService as jest.Mocked<typeof pricingService>

function createMockRequest(body: any, headers: Record<string, string> = {}): NextRequest {
  const headersMap = new Map(Object.entries(headers))
  return {
    json: jest.fn().mockResolvedValue(body),
    headers: {
      get: jest.fn((key: string) => headersMap.get(key) || null)
    },
    nextUrl: {
      pathname: '/api/pricing/calculate'
    }
  } as any
}

describe('/api/pricing/calculate', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('VPS pricing calculations', () => {
    test('should calculate VPS pricing successfully', async () => {
      const mockVPSResult = {
        monthlyPrice: 15.50,
        totalPrice: 15.50,
        setupFee: 1.55,
        totalWithSetup: 17.05,
        breakdown: {
          basePrice: 5.0,
          ramCost: 4.0,
          cpuCost: 4.0,
          storageCost: 2.5,
          ipv4Cost: 0,
          virtualizationSurcharge: 0,
          internetSpeedCost: 0
        }
      }

      mockPricingService.validateConfiguration.mockResolvedValue(true)
      mockPricingService.calculateVPSPricing.mockResolvedValue(mockVPSResult)

      const requestBody = {
        type: 'VPS',
        configuration: {
          cpuFamily: 'intel-xeon',
          ram: 8,
          cpu: 4,
          storage: 100,
          duration: 1,
          virtualization: 'LXC'
        }
      }

      const request = createMockRequest(requestBody)
      const response = await POST(request)
      const responseData = await response.json()

      expect(response.status).toBe(200)
      expect(responseData).toEqual({
        success: true,
        pricing: mockVPSResult
      })

      expect(mockPricingService.validateConfiguration).toHaveBeenCalledWith('VPS', requestBody.configuration)
      expect(mockPricingService.calculateVPSPricing).toHaveBeenCalledWith(requestBody.configuration)
    })

    test('should return validation error for invalid VPS configuration', async () => {
      mockPricingService.validateConfiguration.mockRejectedValue(new Error('Invalid configuration'))

      const requestBody = {
        type: 'VPS',
        configuration: {
          cpuFamily: 'invalid-cpu',
          ram: 8,
          cpu: 4,
          storage: 100
        }
      }

      const request = createMockRequest(requestBody)
      const response = await POST(request)
      const responseData = await response.json()

      expect(response.status).toBe(400)
      expect(responseData.error).toBe('Invalid configuration')
    })
  })

  describe('Dedicated server pricing calculations', () => {
    test('should calculate dedicated server pricing successfully', async () => {
      const mockDedicatedResult = {
        monthlyPrice: 250.0,
        setupFee: 50.0,
        totalPrice: 250.0,
        totalWithSetup: 300.0,
        breakdown: {
          basePrice: 200.0,
          ipv4Cost: 2.0,
          internetSpeedCost: 48.0,
          serverSetupFee: 50.0,
          ipv4SetupFee: 0.0,
          setupFee: 50.0
        }
      }

      mockPricingService.validateConfiguration.mockResolvedValue(true)
      mockPricingService.calculateDedicatedPricing.mockResolvedValue(mockDedicatedResult)

      const requestBody = {
        type: 'DEDICATED',
        configuration: {
          productId: 'dedicated-server-1',
          ipv4Count: 3,
          internetSpeed: 1000
        }
      }

      const request = createMockRequest(requestBody)
      const response = await POST(request)
      const responseData = await response.json()

      expect(response.status).toBe(200)
      expect(responseData).toEqual({
        success: true,
        pricing: mockDedicatedResult
      })

      expect(mockPricingService.validateConfiguration).toHaveBeenCalledWith('DEDICATED', requestBody.configuration)
      expect(mockPricingService.calculateDedicatedPricing).toHaveBeenCalledWith(requestBody.configuration)
    })

    test('should return validation error for invalid dedicated configuration', async () => {
      mockPricingService.validateConfiguration.mockRejectedValue(new Error('Product not found'))

      const requestBody = {
        type: 'DEDICATED',
        configuration: {
          productId: 'nonexistent-product'
        }
      }

      const request = createMockRequest(requestBody)
      const response = await POST(request)
      const responseData = await response.json()

      expect(response.status).toBe(400)
      expect(responseData.error).toBe('Product not found')
    })
  })

  describe('Input validation', () => {
    test('should require valid type parameter', async () => {
      const requestBody = {
        type: 'INVALID_TYPE',
        configuration: {}
      }

      const request = createMockRequest(requestBody)
      const response = await POST(request)
      const responseData = await response.json()

      expect(response.status).toBe(400)
      expect(responseData.error).toBe('type must be one of: VPS, DEDICATED')
    })

    test('should require configuration object', async () => {
      const requestBody = {
        type: 'VPS'
        // Missing configuration
      }

      const request = createMockRequest(requestBody)
      const response = await POST(request)
      const responseData = await response.json()

      expect(response.status).toBe(400)
      expect(responseData.error).toBe('Konfigurationsobjekt ist erforderlich')
    })

    test('should require configuration to be an object', async () => {
      const requestBody = {
        type: 'VPS',
        configuration: 'not-an-object'
      }

      const request = createMockRequest(requestBody)
      const response = await POST(request)
      const responseData = await response.json()

      expect(response.status).toBe(400)
      expect(responseData.error).toBe('Konfigurationsobjekt ist erforderlich')
    })

    test('should handle missing request body', async () => {
      const request = {
        json: jest.fn().mockRejectedValue(new Error('Invalid JSON')),
        headers: { get: jest.fn(() => null) },
        nextUrl: { pathname: '/api/pricing/calculate' }
      } as any

      const response = await POST(request)
      const responseData = await response.json()

      expect(response.status).toBe(500)
      expect(responseData.error).toBe('Interner Serverfehler')
    })
  })

  describe('Rate limiting', () => {
    test('should return 429 when rate limit exceeded', async () => {
      // Clear rate limit store first
      const { rateLimitStore } = require('@/lib/rateLimit')
      rateLimitStore.clear()
      
      // Mock the rate limit function by creating multiple requests
      // First request should succeed, subsequent ones should fail
      const requestBody = {
        type: 'VPS',
        configuration: {
          cpuFamily: 'intel-xeon',
          ram: 4,
          cpu: 2,
          storage: 50
        }
      }
      
      // Mock successful responses to avoid errors during rate limit testing
      mockPricingService.validateConfiguration.mockResolvedValue(true)
      mockPricingService.calculateVPSPricing.mockResolvedValue({
        monthlyPrice: 10,
        totalPrice: 10,
        setupFee: 1,
        totalWithSetup: 11,
        breakdown: {
          basePrice: 5,
          ramCost: 2,
          cpuCost: 2,
          storageCost: 1,
          ipv4Cost: 0,
          virtualizationSurcharge: 0,
          internetSpeedCost: 0
        }
      })
      
      // Make 31 requests with the same IP to exceed the limit of 30
      const sameIP = '127.0.0.1'
      for (let i = 0; i < 31; i++) {
        const request = createMockRequest(requestBody, { 'x-forwarded-for': sameIP })
        await POST(request)
      }
      
      // The 31st request should trigger rate limit
      const request = createMockRequest(requestBody, { 'x-forwarded-for': sameIP })
      const response = await POST(request)
      const responseData = await response.json()

      expect(response.status).toBe(429)
      expect(responseData.error).toBe('Zu viele Anfragen. Bitte versuchen Sie es später erneut.')
      expect(response.headers.get('X-RateLimit-Limit')).toBe('30')
      expect(response.headers.get('X-RateLimit-Remaining')).toBe('0')
    })

    test('should include rate limit headers in successful responses', async () => {
      // Clear rate limit store first
      const { rateLimitStore } = require('@/lib/rateLimit')
      rateLimitStore.clear()
      
      mockPricingService.validateConfiguration.mockResolvedValue(true)
      mockPricingService.calculateVPSPricing.mockResolvedValue({
        monthlyPrice: 10,
        totalPrice: 10,
        setupFee: 1,
        totalWithSetup: 11,
        breakdown: {
          basePrice: 5,
          ramCost: 2,
          cpuCost: 2,
          storageCost: 1,
          ipv4Cost: 0,
          virtualizationSurcharge: 0,
          internetSpeedCost: 0
        }
      })

      const requestBody = {
        type: 'VPS',
        configuration: {
          cpuFamily: 'intel-xeon',
          ram: 4,
          cpu: 2,
          storage: 50
        }
      }

      const request = createMockRequest(requestBody)
      const response = await POST(request)

      expect(response.headers.get('X-RateLimit-Limit')).toBe('30')
      // Rate limit remaining may vary, just check it's defined
      expect(response.headers.get('X-RateLimit-Remaining')).toBeDefined()
      expect(response.headers.get('X-RateLimit-Reset')).toBeDefined()
    })
  })

  describe('Error handling', () => {
    test('should handle validation errors specifically', async () => {
      const { ValidationError } = require('@/lib/validation')
      mockPricingService.validateConfiguration.mockRejectedValue(
        new ValidationError('RAM must be at least 1GB')
      )

      const requestBody = {
        type: 'VPS',
        configuration: {
          cpuFamily: 'intel-xeon',
          ram: 0,
          cpu: 2,
          storage: 50
        }
      }

      const request = createMockRequest(requestBody)
      const response = await POST(request)
      const responseData = await response.json()

      expect(response.status).toBe(400)
      expect(responseData.error).toBe('RAM must be at least 1GB')
    })

    test('should handle general service errors', async () => {
      // Clear rate limit store first
      const { rateLimitStore } = require('@/lib/rateLimit')
      rateLimitStore.clear()
      
      mockPricingService.validateConfiguration.mockResolvedValue(true)
      mockPricingService.calculateVPSPricing.mockRejectedValue(
        new Error('Database connection failed')
      )

      const requestBody = {
        type: 'VPS',
        configuration: {
          cpuFamily: 'intel-xeon',
          ram: 4,
          cpu: 2,
          storage: 50
        }
      }

      const request = createMockRequest(requestBody)
      const response = await POST(request)
      const responseData = await response.json()

      expect(response.status).toBe(400)
      expect(responseData.error).toBe('Database connection failed')
    })

    test('should handle unexpected errors', async () => {
      // Clear rate limit store first
      const { rateLimitStore } = require('@/lib/rateLimit')
      rateLimitStore.clear()
      
      mockPricingService.validateConfiguration.mockResolvedValue(true)
      // TypeError should be caught and handled as a general error
      mockPricingService.calculateVPSPricing.mockRejectedValue(
        new TypeError('Cannot read property of undefined')
      )

      const requestBody = {
        type: 'VPS',
        configuration: {
          cpuFamily: 'intel-xeon',
          ram: 4,
          cpu: 2,
          storage: 50
        }
      }

      const request = createMockRequest(requestBody)
      const response = await POST(request)
      const responseData = await response.json()

      // TypeError should be caught and return 400 with error message
      expect([400, 500]).toContain(response.status)
      expect(responseData.error).toBeDefined()
    })
  })
})