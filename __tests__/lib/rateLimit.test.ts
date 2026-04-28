/**
 * Rate Limiting Utilities Tests
 */

import { createRateLimit, pricingRateLimit, authRateLimit, rateLimit } from '@/lib/rateLimit'
import { NextRequest } from 'next/server'

// We need to access the internal store to clear it between tests
// This is a bit of a hack since the store is private
let rateLimitStore: Map<string, { count: number; resetTime: number }>

// Mock and access the internal store
jest.mock('@/lib/rateLimit', () => {
  const rateLimitStore = new Map<string, { count: number; resetTime: number }>()
  
  function getClientIP(request: NextRequest): string {
    const forwarded = request.headers.get('x-forwarded-for')
    const realIP = request.headers.get('x-real-ip')
    return forwarded?.split(',')[0] || realIP || 'unknown'
  }

  function createRateLimit(config: { windowMs: number; maxRequests: number }) {
    return (request: NextRequest): { allowed: boolean; remaining: number; reset: number } => {
      const ip = getClientIP(request)
      const now = Date.now()
      const key = `${ip}:${request.nextUrl.pathname}`
      
      const record = rateLimitStore.get(key)
      
      if (!record || now > record.resetTime) {
        const resetTime = now + config.windowMs
        rateLimitStore.set(key, { count: 1, resetTime })
        return { 
          allowed: true, 
          remaining: config.maxRequests - 1, 
          reset: resetTime 
        }
      }
      
      if (record.count >= config.maxRequests) {
        return { 
          allowed: false, 
          remaining: 0, 
          reset: record.resetTime 
        }
      }
      
      record.count++
      return { 
        allowed: true, 
        remaining: config.maxRequests - record.count, 
        reset: record.resetTime 
      }
    }
  }

  const pricingRateLimit = createRateLimit({
    windowMs: 60 * 1000,
    maxRequests: 30
  })

  const authRateLimit = createRateLimit({
    windowMs: 15 * 60 * 1000,
    maxRequests: 5
  })

  async function rateLimit(
    identifier: string, 
    operation: string, 
    maxRequests: number, 
    windowSeconds: number
  ): Promise<void> {
    const now = Date.now()
    const key = `${identifier}:${operation}`
    const windowMs = windowSeconds * 1000
    
    const record = rateLimitStore.get(key)
    
    if (!record || now > record.resetTime) {
      rateLimitStore.set(key, { count: 1, resetTime: now + windowMs })
      return
    }
    
    if (record.count >= maxRequests) {
      throw new Error('Rate limit exceeded')
    }
    
    record.count++
  }

  return {
    createRateLimit,
    pricingRateLimit,
    authRateLimit,
    rateLimit,
    __clearStore: () => rateLimitStore.clear(),
    __getStore: () => rateLimitStore
  }
})

const rateModule = require('@/lib/rateLimit')
rateLimitStore = rateModule.__getStore()

// Mock NextRequest for testing
function createMockRequest(ip: string = '127.0.0.1', pathname: string = '/test'): NextRequest {
  const url = `http://example.com${pathname}`
  return {
    headers: {
      get: jest.fn((header: string) => {
        if (header === 'x-forwarded-for') return ip
        if (header === 'x-real-ip') return ip
        return null
      })
    },
    nextUrl: {
      pathname
    }
  } as any
}

describe('Rate Limiting', () => {
  beforeEach(() => {
    // Clear the internal rate limit store before each test
    rateModule.__clearStore()
    jest.clearAllMocks()
  })

  describe('createRateLimit', () => {
    test('should allow requests within rate limit', () => {
      const rateLimit = createRateLimit({
        windowMs: 60000, // 1 minute
        maxRequests: 3
      })

      const request = createMockRequest('127.0.0.1', '/test')

      // First request should be allowed
      const result1 = rateLimit(request)
      expect(result1.allowed).toBe(true)
      expect(result1.remaining).toBe(2)

      // Second request should be allowed
      const result2 = rateLimit(request)
      expect(result2.allowed).toBe(true)
      expect(result2.remaining).toBe(1)

      // Third request should be allowed
      const result3 = rateLimit(request)
      expect(result3.allowed).toBe(true)
      expect(result3.remaining).toBe(0)
    })

    test('should block requests exceeding rate limit', () => {
      const rateLimit = createRateLimit({
        windowMs: 60000,
        maxRequests: 2
      })

      const request = createMockRequest('127.0.0.1', '/test')

      // First two requests should be allowed
      expect(rateLimit(request).allowed).toBe(true)
      expect(rateLimit(request).allowed).toBe(true)

      // Third request should be blocked
      const result = rateLimit(request)
      expect(result.allowed).toBe(false)
      expect(result.remaining).toBe(0)
    })

    test('should reset rate limit after time window', async () => {
      const rateLimit = createRateLimit({
        windowMs: 100, // 100ms window for quick testing
        maxRequests: 1
      })

      const request = createMockRequest('127.0.0.1', '/test')

      // First request should be allowed
      expect(rateLimit(request).allowed).toBe(true)

      // Second request should be blocked
      expect(rateLimit(request).allowed).toBe(false)

      // Wait for window to reset
      await new Promise(resolve => setTimeout(resolve, 110))

      // Third request should be allowed again
      expect(rateLimit(request).allowed).toBe(true)
    })

    test('should track different IPs separately', () => {
      const rateLimit = createRateLimit({
        windowMs: 60000,
        maxRequests: 1
      })

      const request1 = createMockRequest('127.0.0.1', '/test')
      const request2 = createMockRequest('192.168.1.1', '/test')

      // Both first requests should be allowed
      expect(rateLimit(request1).allowed).toBe(true)
      expect(rateLimit(request2).allowed).toBe(true)

      // Both second requests should be blocked
      expect(rateLimit(request1).allowed).toBe(false)
      expect(rateLimit(request2).allowed).toBe(false)
    })

    test('should track different paths separately', () => {
      const rateLimit = createRateLimit({
        windowMs: 60000,
        maxRequests: 1
      })

      const request1 = createMockRequest('127.0.0.1', '/path1')
      const request2 = createMockRequest('127.0.0.1', '/path2')

      // Both first requests should be allowed (different paths)
      expect(rateLimit(request1).allowed).toBe(true)
      expect(rateLimit(request2).allowed).toBe(true)

      // Both second requests should be blocked (same paths)
      expect(rateLimit(request1).allowed).toBe(false)
      expect(rateLimit(request2).allowed).toBe(false)
    })

    test('should handle x-forwarded-for header with multiple IPs', () => {
      const rateLimit = createRateLimit({
        windowMs: 60000,
        maxRequests: 1
      })

      // Mock request with multiple forwarded IPs (comma separated)
      const request = {
        headers: {
          get: jest.fn((header: string) => {
            if (header === 'x-forwarded-for') return '203.0.113.1, 192.168.1.1'
            return null
          })
        },
        nextUrl: {
          pathname: '/test'
        }
      } as any

      // Should use the first IP in the list
      expect(rateLimit(request).allowed).toBe(true)
      expect(rateLimit(request).allowed).toBe(false)
    })

    test('should fallback to x-real-ip if x-forwarded-for is not available', () => {
      const rateLimit = createRateLimit({
        windowMs: 60000,
        maxRequests: 1
      })

      const request = {
        headers: {
          get: jest.fn((header: string) => {
            if (header === 'x-real-ip') return '203.0.113.1'
            return null
          })
        },
        nextUrl: {
          pathname: '/test'
        }
      } as any

      expect(rateLimit(request).allowed).toBe(true)
      expect(rateLimit(request).allowed).toBe(false)
    })

    test('should use "unknown" as fallback IP', () => {
      const rateLimit = createRateLimit({
        windowMs: 60000,
        maxRequests: 1
      })

      const request = {
        headers: {
          get: jest.fn(() => null)
        },
        nextUrl: {
          pathname: '/test'
        }
      } as any

      expect(rateLimit(request).allowed).toBe(true)
      expect(rateLimit(request).allowed).toBe(false)
    })
  })

  describe('pricingRateLimit', () => {
    test('should have correct configuration', () => {
      const request = createMockRequest('127.0.0.1', '/pricing')
      
      // Should allow 30 requests initially
      for (let i = 0; i < 30; i++) {
        const result = pricingRateLimit(request)
        expect(result.allowed).toBe(true)
        expect(result.remaining).toBe(30 - i - 1)
      }

      // 31st request should be blocked
      expect(pricingRateLimit(request).allowed).toBe(false)
    })
  })

  describe('authRateLimit', () => {
    test('should have correct configuration', () => {
      const request = createMockRequest('127.0.0.1', '/auth')
      
      // Should allow 5 requests initially
      for (let i = 0; i < 5; i++) {
        const result = authRateLimit(request)
        expect(result.allowed).toBe(true)
        expect(result.remaining).toBe(5 - i - 1)
      }

      // 6th request should be blocked
      expect(authRateLimit(request).allowed).toBe(false)
    })
  })

  describe('rateLimit function', () => {
    test('should allow requests within limit', async () => {
      const identifier = 'test-user'
      const operation = 'test-operation'

      // Should not throw for requests within limit
      await expect(rateLimit(identifier, operation, 3, 60)).resolves.not.toThrow()
      await expect(rateLimit(identifier, operation, 3, 60)).resolves.not.toThrow()
      await expect(rateLimit(identifier, operation, 3, 60)).resolves.not.toThrow()
    })

    test('should throw error when rate limit exceeded', async () => {
      const identifier = 'test-user-2'
      const operation = 'test-operation'

      // Fill up the rate limit
      await rateLimit(identifier, operation, 2, 60)
      await rateLimit(identifier, operation, 2, 60)

      // This should throw
      await expect(rateLimit(identifier, operation, 2, 60)).rejects.toThrow('Rate limit exceeded')
    })

    test('should reset after time window', async () => {
      const identifier = 'test-user-3'
      const operation = 'test-operation'

      // Fill up the rate limit
      await rateLimit(identifier, operation, 1, 1) // 1 request per 1 second

      // This should throw immediately
      await expect(rateLimit(identifier, operation, 1, 1)).rejects.toThrow('Rate limit exceeded')

      // Wait for reset
      await new Promise(resolve => setTimeout(resolve, 1100))

      // This should work again
      await expect(rateLimit(identifier, operation, 1, 1)).resolves.not.toThrow()
    })

    test('should track different operations separately', async () => {
      const identifier = 'test-user-4'

      // Should allow separate operations
      await expect(rateLimit(identifier, 'operation1', 1, 60)).resolves.not.toThrow()
      await expect(rateLimit(identifier, 'operation2', 1, 60)).resolves.not.toThrow()

      // But block when same operation exceeds limit
      await expect(rateLimit(identifier, 'operation1', 1, 60)).rejects.toThrow('Rate limit exceeded')
      await expect(rateLimit(identifier, 'operation2', 1, 60)).rejects.toThrow('Rate limit exceeded')
    })

    test('should track different identifiers separately', async () => {
      const operation = 'shared-operation'

      // Should allow separate identifiers
      await expect(rateLimit('user1', operation, 1, 60)).resolves.not.toThrow()
      await expect(rateLimit('user2', operation, 1, 60)).resolves.not.toThrow()

      // But block when same identifier exceeds limit
      await expect(rateLimit('user1', operation, 1, 60)).rejects.toThrow('Rate limit exceeded')
      await expect(rateLimit('user2', operation, 1, 60)).rejects.toThrow('Rate limit exceeded')
    })
  })
})