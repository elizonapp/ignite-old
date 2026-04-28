import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'

// GET /api/admin/orders/[orderId] - Get specific order
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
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

    const { orderId } = await params

    // Get the specific order with related data
    const order = await prisma.order.findUnique({
      where: { id: orderId },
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
            category: true,
            description: true
          }
        },
        fulfiller: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true
          }
        },
        services: {
          select: {
            id: true,
            name: true,
            status: true
          }
        }
      }
    })

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    // Transform order for frontend
    const transformedOrder = {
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
      serverUsername: order.serverUsername,
      serverPassword: order.serverPassword,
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
      productDescription: order.product.description,
      fulfillerName: order.fulfiller 
        ? (order.fulfiller.firstName && order.fulfiller.lastName 
          ? `${order.fulfiller.firstName} ${order.fulfiller.lastName}`
          : order.fulfiller.username)
        : null,
      services: order.services
    }

    return NextResponse.json({
      order: transformedOrder
    })

  } catch (error) {
    console.error('Admin order fetch error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}