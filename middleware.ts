import { NextRequest, NextResponse } from 'next/server'
import path from 'path';

// Rate limiting storage (in production, use Redis or database)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

// CSRF token storage (in production, use secure storage)
const csrfTokens = new Set<string>()

function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const realIP = request.headers.get('x-real-ip')
  return forwarded?.split(',')[0] || realIP || 'unknown'
}

function generateCSRFToken(): string {
  return crypto.randomUUID()
}

function isRateLimited(ip: string, endpoint?: string): boolean {
  const now = Date.now()
  
  // Different rate limits for different endpoint types
  let windowMs: number
  let maxRequests: number
  let keyPrefix = ''
  
  if (endpoint?.startsWith('/api/auth/')) {
    // Stricter limits for authentication endpoints
    windowMs = parseInt(process.env.AUTH_RATE_LIMIT_WINDOW || '300000') // 5 minutes
    maxRequests = parseInt(process.env.AUTH_RATE_LIMIT_MAX_REQUESTS || '5')
    keyPrefix = 'auth:'
  } else if (endpoint?.startsWith('/api/payments/')) {
    // Moderate limits for payment endpoints
    windowMs = parseInt(process.env.PAYMENT_RATE_LIMIT_WINDOW || '600000') // 10 minutes
    maxRequests = parseInt(process.env.PAYMENT_RATE_LIMIT_MAX_REQUESTS || '20')
    keyPrefix = 'payment:'
  } else {
    // Default limits for other API endpoints
    windowMs = parseInt(process.env.RATE_LIMIT_WINDOW || '900000') // 15 minutes
    maxRequests = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100')
    keyPrefix = 'api:'
  }
  
  const key = `${keyPrefix}${ip}`
  const record = rateLimitMap.get(key)
  
  if (!record || now > record.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs })
    return false
  }
  
  if (record.count >= maxRequests) {
    return true
  }
  
  record.count++
  return false
}

function addSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https://maps.googleapis.com https://maps.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://maps.googleapis.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self';"
  )
  
  // SECURITY FIX: Add HSTS header for production
  if (process.env.NODE_ENV === 'production') {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')
  }
  
  return response
}

async function handleAuthRedirects(request: NextRequest, pathname: string) {
  // Check if user is authenticated by looking for session token
  // Note: This is a simplified check for middleware. Full authentication 
  // validation happens in individual API routes.
  const sessionToken = request.cookies.get('session_token')?.value
  const isAuthenticated = !!sessionToken
  
  // Redirect authenticated users away from login/register pages
  const authPages = ['/cp/login', '/cp/signup']
  if (authPages.includes(pathname) && isAuthenticated) {
    return NextResponse.redirect(new URL('/cp', request.url))
  }
  
  // Protect CP routes - require authentication for all /cp routes except login/signup
  if (pathname.startsWith('/cp') && !authPages.includes(pathname) && !isAuthenticated) {
    return NextResponse.redirect(new URL('/cp/login', request.url))
  }
  
  // Continue with CSRF and other middleware logic
  return handleCSRFAndSecurity(request, pathname)
}

async function redirectOnMaintenance(request: NextRequest, pathname: string) {
  if (process.env.MAINTENANCE_MODE === 'true') {
    return NextResponse.redirect(new URL('/maintenance', request.url))
  }
  return NextResponse.next()
}

async function handleCSRFAndSecurity(request: NextRequest, pathname: string) {
  let response = NextResponse.next()

  // Add CSRF token to response for client-side requests
  if (!pathname.startsWith('/api/')) {
    const csrfToken = generateCSRFToken()
    csrfTokens.add(csrfToken)
    response.cookies.set('csrf-token', csrfToken, {
      httpOnly: false, // Needs to be accessible by client-side JS
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 // 1 day
    })

    // For non-API routes, validate CSRF token from cookie for state-changing requests
    if (request.method === 'POST' || request.method === 'PUT' || request.method === 'DELETE') {
      const cookieToken = request.cookies.get('csrf-token')?.value
      if (!cookieToken || !csrfTokens.has(cookieToken)) {
        response = NextResponse.json(
          { error: 'Invalid CSRF token' },
          { status: 403 }
        )
        return addSecurityHeaders(response)
      }
      csrfTokens.delete(cookieToken)
    }
  }

  return addSecurityHeaders(response)
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  
  if (!pathname.startsWith('/maintenance') && !pathname.startsWith('/api') && process.env.MAINTENANCE_MODE === 'true') {
    return NextResponse.redirect(new URL('/maintenance', request.url))
  }
  
  const ip = getClientIP(request)

  // Skip middleware for static files and internal Next.js routes
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/_next') ||
    pathname.includes('.') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next()
  }

  // Authentication-related redirects for non-API routes
  if (!pathname.startsWith('/api/')) {
    return handleAuthRedirects(request, pathname)
  }

  // Rate limiting for API routes
  if (pathname.startsWith('/api/')) {
    // Skip rate limiting for:
    // 1. Localhost (development)
    // 2. Development mode
    // 3. Requests with dev-panel header
    const isLocalhost = ip === '127.0.0.1' || ip === '::1' || ip === 'unknown'
    const isDevelopment = process.env.NODE_ENV === 'development'
    const isDevPanel = request.headers.get('x-dev-panel') === 'true'
    
    if(!isLocalhost && !isDevelopment && !isDevPanel) {
      if (isRateLimited(ip, pathname)) {
        const response = NextResponse.json(
          { error: 'Too many requests. Please try again later.' },
          { status: 429 }
        )
        return addSecurityHeaders(response)
      }
    }
  }

  // CSRF protection for state-changing operations
  if (
    pathname.startsWith('/api/') &&
    (request.method === 'POST' || request.method === 'PUT' || request.method === 'DELETE')
  ) {
    // Skip CSRF for specific auth endpoints that don't need it (login, register)
    // but include others like password reset, 2FA setup, etc.
    const skipCSRFPaths = [
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/verify-email', // Email verification should not require CSRF
      '/api/payments/webhook', // Webhooks use their own verification
      '/api/admin/seed', // Database seeding for development/demo purposes
      '/api/dev/reset-test-users', // Development endpoint for resetting test users
      '/api/cart', // Cart operations should allow multiple rapid additions
      '/api/pricing/calculate'
    ]

    if (!skipCSRFPaths.some(path => pathname.startsWith(path))) {
      // For API routes, read CSRF token from headers first, then cookies
      const csrfTokenFromHeader = request.headers.get('x-csrf-token')
      const csrfTokenFromCookie = request.cookies.get('csrf-token')
      
      const csrfToken = csrfTokenFromHeader || csrfTokenFromCookie?.value

      // Debug logging only in development
      if (process.env.NODE_ENV === 'development') {
        console.log('CSRF Token validation:', { 
          header: csrfTokenFromHeader, 
          cookie: csrfTokenFromCookie?.value,
          pathname,
          method: request.method,
          tokenExists: csrfToken ? csrfTokens.has(csrfToken) : false
        })
      }

      if (!csrfToken || !csrfTokens.has(csrfToken)) {
        const response = NextResponse.json(
          { error: 'Invalid CSRF token' },
          { status: 403 }
        )
        return addSecurityHeaders(response)
      }

      // Remove used token (one-time use)
      csrfTokens.delete(csrfToken)
      
      // Generate and set a new CSRF token for the next request
      const newCsrfToken = generateCSRFToken()
      csrfTokens.add(newCsrfToken)
      
      // Debug logging only in development
      if (process.env.NODE_ENV === 'development') {
        console.log('CSRF Token refreshed:', { 
          oldToken: csrfToken,
          newToken: newCsrfToken,
          pathname,
          method: request.method
        })
      }
      
      // Set the new token in the response cookie
      const response = NextResponse.next()
      response.cookies.set('csrf-token', newCsrfToken, {
        httpOnly: false, // Needs to be accessible by client-side JS
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 60 * 60 * 24 // 1 day
      })
      
      return addSecurityHeaders(response)
    }
  }

  return addSecurityHeaders(NextResponse.next())
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)  
     * - _next (all Next.js internal files)
     * - favicon.ico (favicon file)
     * - public files (served statically)
     */
    '/((?!_next|favicon.ico|.*\\.).*)',
  ],
}