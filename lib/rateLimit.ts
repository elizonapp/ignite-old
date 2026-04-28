// Rate limiting for specific endpoints
import { NextRequest } from 'next/server'
import { SettingsService } from '@/lib/services/settings'

interface RateLimitConfig {
  windowMs: number
  maxRequests: number
}

// In-memory store for rate limiting (in production, use Redis)
export const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

export function createRateLimit(config: RateLimitConfig) {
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

function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const realIP = request.headers.get('x-real-ip')
  return forwarded?.split(',')[0] || realIP || 'unknown'
}

// Dynamic rate limiters that use settings
export async function createDynamicPricingRateLimit() {
  const settings = await SettingsService.getRateLimitSettings()
  return createRateLimit({
    windowMs: settings.pricingWindowMinutes * 60 * 1000,
    maxRequests: settings.pricingMaxRequests
  })
}

export async function createDynamicAuthRateLimit() {
  const settings = await SettingsService.getRateLimitSettings()
  return createRateLimit({
    windowMs: settings.authWindowMinutes * 60 * 1000,
    maxRequests: settings.authMaxRequests
  })
}

// Predefined rate limiters (fallback for when settings can't be loaded)
export const pricingRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 30 // 30 requests per minute per IP
})

export const authRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5 // 5 login attempts per 15 minutes
})

// General purpose rate limiting function
export async function rateLimit(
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
    throw new Error('Rate-Limit überschritten')
  }
  
  record.count++
}