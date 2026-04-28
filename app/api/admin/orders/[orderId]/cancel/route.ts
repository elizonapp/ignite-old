import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'

// POST /api/admin/orders/[orderId]/cancel - Cancel an order
export async function POST(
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

    // Get the order first to check if it exists and can be cancelled
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        },
        services: true
      }
    })

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    if (order.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Only pending orders can be cancelled' },
        { status: 400 }
      )
    }

    // Update the order status to cancelled
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'CANCELLED',
        fulfilledBy: session.user.id,
        fulfilledAt: new Date(),
        notes: `Order cancelled by admin ${session.user.firstName || session.user.username || session.user.email}`
      }
    })

    // Update associated services to cancelled
    await prisma.service.updateMany({
      where: { orderId: orderId },
      data: {
        status: 'CANCELLED'
      }
    })

    // If this is a dedicated server order, mark the product as available again
    if (order.orderType === 'DEDICATED_SERVER' && order.productId) {
      await prisma.product.update({
        where: { id: order.productId },
        data: { status: 'ACTIVE' }
      })
    }

    // Refund the customer (add back to balance)
    await prisma.user.update({
      where: { id: order.userId },
      data: {
        balance: {
          increment: order.amount
        }
      }
    })

    // Create refund transaction record
    await prisma.transaction.create({
      data: {
        userId: order.userId,
        type: 'REFUND',
        amount: order.amount,
        description: `Refund for cancelled order ${order.serviceName}`,
        status: 'COMPLETED',
        reference: orderId
      }
    })

    console.log(`Order ${orderId} cancelled by admin ${session.user.id}, refund of €${order.amount} issued`)

    return NextResponse.json({
      message: 'Order cancelled successfully and refund issued',
      order: updatedOrder
    })

  } catch (error) {
    console.error('Admin order cancellation error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}