import { NextRequest, NextResponse } from 'next/server'
import { verifySession } from '@/lib/auth'
import { extractIdFromUrl } from './api-utils'

export function withAuth(
  handler: (request: NextRequest, user: any) => Promise<NextResponse>
) {
  return async (request: NextRequest) => {
    try {
      const session = await verifySession(request)
      
      if (!session?.user) {
        return NextResponse.json(
          { error: 'Nicht autorisiert' },
          { status: 401 }
        )
      }

      return await handler(request, session.user)
    } catch (error) {
      console.error('Auth middleware error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  }
}

// New wrapper for dynamic routes that need parameter extraction
export function withAuthAndParams<T extends Record<string, string>>(
  handler: (request: NextRequest, user: any, params: T) => Promise<NextResponse>,
  paramNames: (keyof T)[] = ['id'] as (keyof T)[]
) {
  return async (request: NextRequest) => {
    try {
      const session = await verifySession(request)
      
      if (!session?.user) {
        return NextResponse.json(
          { error: 'Nicht autorisiert' },
          { status: 401 }
        )
      }

      // Extract parameters from URL
      const params = {} as T
      for (const paramName of paramNames) {
        try {
          params[paramName as keyof T] = extractIdFromUrl(request, paramName as string) as T[keyof T]
        } catch (error) {
          return NextResponse.json(
            { error: `Parameter ${String(paramName)} nicht gefunden` },
            { status: 400 }
          )
        }
      }

      return await handler(request, session.user, params)
    } catch (error) {
      console.error('Auth middleware error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  }
}

export function withAdmin(
  handler: (request: NextRequest, user: any) => Promise<NextResponse>
) {
  return async (request: NextRequest) => {
    try {
      const session = await verifySession(request)
      
      if (!session?.user) {
        return NextResponse.json(
          { error: 'Nicht autorisiert' },
          { status: 401 }
        )
      }

      // Check if user is admin
      if (session.user.role !== 'ADMIN') {
        return NextResponse.json(
          { error: 'Admin-Rechte erforderlich' },
          { status: 403 }
        )
      }

      return await handler(request, session.user)
    } catch (error) {
      console.error('Admin middleware error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  }
}

// Admin wrapper for dynamic routes that need parameter extraction
export function withAdminAndParams<T extends Record<string, string>>(
  handler: (request: NextRequest, user: any, params: T) => Promise<NextResponse>,
  paramNames: (keyof T)[] = ['id'] as (keyof T)[]
) {
  return async (request: NextRequest) => {
    try {
      const session = await verifySession(request)
      
      if (!session?.user) {
        return NextResponse.json(
          { error: 'Nicht autorisiert' },
          { status: 401 }
        )
      }

      // Check if user is admin
      if (session.user.role !== 'ADMIN') {
        return NextResponse.json(
          { error: 'Admin-Rechte erforderlich' },
          { status: 403 }
        )
      }

      // Extract parameters from URL
      const params = {} as T
      for (const paramName of paramNames) {
        try {
          params[paramName as keyof T] = extractIdFromUrl(request, paramName as string) as T[keyof T]
        } catch (error) {
          return NextResponse.json(
            { error: `Parameter ${String(paramName)} nicht gefunden` },
            { status: 400 }
          )
        }
      }

      return await handler(request, session.user, params)
    } catch (error) {
      console.error('Admin middleware error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  }
}