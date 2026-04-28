import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

// GET /api/search - Universal search endpoint for autocomplete
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')?.toLowerCase() || ''
    const type = searchParams.get('type') || 'all' // users, services, invoices, all
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50) // SECURITY FIX: Cap limit
    const adminOnly = searchParams.get('adminOnly') === 'true'

    // SECURITY FIX: Enhanced input validation
    if (!query || query.length < 2) {
      return NextResponse.json({
        users: [],
        services: [],
        invoices: [],
        total: 0
      })
    }

    // SECURITY FIX: Validate query length and content
    if (query.length > 100) {
      return NextResponse.json(
        { error: 'Abfrage zu lang' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Enhanced sanitization to prevent injection
    const sanitizedQuery = query
      .replace(/[<>\"'%;()&+\\]/g, '') // Remove dangerous characters
      .replace(/script/gi, '') // Remove script tags
      .replace(/javascript/gi, '') // Remove javascript
      .replace(/on\w+/gi, '') // Remove event handlers
      .trim()
    
    if (sanitizedQuery !== query || sanitizedQuery.length === 0) {
      return NextResponse.json(
        { error: 'Ungültige Zeichen in der Abfrage' },
        { status: 400 }
      )
    }

    // Check admin permissions for admin-only searches
    if (adminOnly && user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin-Zugriff erforderlich' },
        { status: 403 }
      )
    }

    const results: any = {
      users: [],
      services: [],
      invoices: [],
      total: 0
    }

    // Search users
    if (type === 'all' || type === 'users') {
      const userSearch = adminOnly ? {} : { id: user.id } // Regular users can only see themselves
      
      const users = await prisma.user.findMany({
        where: {
          ...userSearch,
          OR: [
            { email: { contains: sanitizedQuery } },
            { firstName: { contains: sanitizedQuery } },
            { lastName: { contains: sanitizedQuery } },
            { username: { contains: sanitizedQuery } },
            { id: { contains: sanitizedQuery } }
          ]
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          username: true,
          role: true,
          createdAt: true
        },
        take: limit,
        orderBy: { createdAt: 'desc' }
      })

      results.users = users.map((u: any) => ({
        id: u.id,
        type: 'user',
        title: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username || u.email,
        subtitle: u.email,
        description: `User • ${u.role}`,
        metadata: u
      }))
    }

    // Search services
    if (type === 'all' || type === 'services') {
      const serviceSearch = adminOnly 
        ? {} 
        : { userId: user.id } // Regular users can only see their own services

      const services = await prisma.service.findMany({
        where: {
          ...serviceSearch,
          OR: [
            { id: { contains: sanitizedQuery } },
            { name: { contains: sanitizedQuery } },
            { productId: { contains: sanitizedQuery } }
          ]
        },
        include: {
          user: adminOnly ? {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              username: true
            }
          } : false,
          product: {
            select: {
              id: true,
              name: true,
              type: true
            }
          }
        },
        take: limit,
        orderBy: { createdAt: 'desc' }
      })

      results.services = services.map((s: any) => ({
        id: s.id,
        type: 'service',
        title: s.name,
        subtitle: `${s.product?.name || 'Unknown Product'} • ${s.status}`,
        description: adminOnly && s.user 
          ? `Service • Owner: ${s.user.firstName || s.user.username || s.user.email}`
          : `Service • ${s.product?.type || 'Unknown Type'}`,
        metadata: s
      }))
    }

    // Search invoices
    if (type === 'all' || type === 'invoices') {
      const invoiceSearch = adminOnly 
        ? {} 
        : { userId: user.id } // Regular users can only see their own invoices

      const invoices = await prisma.invoice.findMany({
        where: {
          ...invoiceSearch,
          OR: [
            { id: { contains: sanitizedQuery } },
            { number: { contains: sanitizedQuery } },
            { description: { contains: sanitizedQuery } }
          ]
        },
        include: adminOnly ? {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              username: true
            }
          }
        } : undefined,
        take: limit,
        orderBy: { createdAt: 'desc' }
      })

      results.invoices = invoices.map((i: any) => ({
        id: i.id,
        type: 'invoice',
        title: i.number,
        subtitle: `€${i.amount} • ${i.status}`,
        description: adminOnly && i.user 
          ? `Invoice • User: ${i.user.firstName || i.user.username || i.user.email}`
          : `Invoice • ${i.description.slice(0, 50)}${i.description.length > 50 ? '...' : ''}`,
        metadata: i
      }))
    }

    results.total = results.users.length + results.services.length + results.invoices.length

    return NextResponse.json(results)
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})