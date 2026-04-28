import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'

// GET /api/admin/orders - List all orders
export async function GET(request: NextRequest) {
  try {
    // Check if user is authenticated and is admin
    const session = await verifySession(request)
    
    if (!session) {
      return NextResponse.json(
        { error: 'Authentifizierung erforderlich' },
        { status: 401 }
      )
    }

    if (session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin-Zugriff erforderlich' },
        { status: 403 }
      )
    }

    // SECURITY FIX: Add pagination and limits to prevent data exposure
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100) // Max 100 per page
    const skip = (page - 1) * limit

    // Get orders with pagination
    const [orders, totalCount] = await Promise.all([
      prisma.order.findMany({
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              username: true
            }
          },
          product: {
            select: {
              id: true,
              name: true,
              type: true,
              category: true
            }
          },
          fulfiller: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              username: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        skip,
        take: limit
      }),
      prisma.order.count()
    ])

    // Transform orders for frontend (SECURITY FIXED - removed sensitive data)
    const transformedOrders = orders.map((order: any) => ({
      id: order.id,
      userId: order.userId,
      productId: order.productId,
      serviceName: order.serviceName,
      amount: order.amount,
      status: order.status,
      orderType: order.orderType,
      rackNumber: order.rackNumber,
      unitPosition: order.unitPosition,
      unitHeight: order.unitHeight,
      ipAddress: order.ipAddress,
      // SECURITY FIX: Remove sensitive credentials from API response
      serverUsername: order.serverUsername ? '***' : null,
      serverPassword: order.serverPassword ? '***' : null,
      fulfilledBy: order.fulfilledBy,
      fulfilledAt: order.fulfilledAt?.toISOString() || null,
      notes: order.notes,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      customerName: order.user.firstName && order.user.lastName 
        ? `${order.user.firstName} ${order.user.lastName}`
        : order.user.username || order.user.email,
      customerEmail: order.user.email,
      productName: order.product.name,
      fulfillerName: order.fulfiller 
        ? (order.fulfiller.firstName && order.fulfiller.lastName 
          ? `${order.fulfiller.firstName} ${order.fulfiller.lastName}`
          : order.fulfiller.username)
        : null
    }))

    return NextResponse.json({
      orders: transformedOrders,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasNext: page < Math.ceil(totalCount / limit),
        hasPrev: page > 1
      }
    })

  } catch (error) {
    console.error('Admin orders fetch error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}