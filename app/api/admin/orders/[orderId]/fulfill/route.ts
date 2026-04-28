import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'
import { emailService } from '@/lib/email'

// POST /api/admin/orders/[orderId]/fulfill - Fulfill an order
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
    const fulfillmentData = await request.json()

    // Validate required fields
    const { rackNumber, unitPosition, unitHeight, ipAddress, serverUsername, serverPassword, notes } = fulfillmentData

    if (!rackNumber || !unitPosition || !unitHeight || !ipAddress || !serverUsername || !serverPassword) {
      return NextResponse.json(
        { error: 'All server configuration fields are required' },
        { status: 400 }
      )
    }

    // Get the order first to check if it exists and is pending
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
        { error: 'Order is not pending fulfillment' },
        { status: 400 }
      )
    }

    // Update the order with fulfillment data
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'FULFILLED',
        rackNumber,
        unitPosition,
        unitHeight,
        ipAddress,
        serverUsername,
        serverPassword,
        notes,
        fulfilledBy: session.user.id,
        fulfilledAt: new Date()
      }
    })

    // Update associated services
    await prisma.service.updateMany({
      where: { orderId: orderId },
      data: {
        status: 'ACTIVE',
        rackNumber,
        unitPosition,
        unitHeight,
        ipAddress,
        serverUsername,
        serverPassword
      }
    })

    // Send fulfillment email to customer
    const customerName = order.user.firstName || order.user.lastName || 'Customer'
    await emailService.sendDedicatedServerFulfillmentEmail({
      email: order.user.email,
      customerName,
      serviceName: order.serviceName,
      ipAddress,
      serverUsername,
      serverPassword,
      rackNumber,
      unitPosition,
      unitHeight,
      notes
    })

    console.log(`Order ${orderId} fulfilled by admin ${session.user.id}`)

    return NextResponse.json({
      message: 'Order fulfilled successfully',
      order: updatedOrder
    })

  } catch (error) {
    console.error('Admin order fulfillment error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}