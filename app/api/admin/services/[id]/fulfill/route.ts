import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'
import { emailService } from '@/lib/email'

// POST /api/admin/services/[id]/fulfill - Fulfill a dedicated server service
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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

    const { id: serviceId } = await params
    const fulfillmentData = await request.json()

    // Validate required fields
    const { rackNumber, unitPosition, unitHeight, ipAddress, serverUsername, serverPassword, notes } = fulfillmentData

    if (!rackNumber || !unitPosition || !unitHeight || !ipAddress || !serverUsername || !serverPassword) {
      return NextResponse.json(
        { error: 'All server configuration fields are required' },
        { status: 400 }
      )
    }

    // Get the service first to check if it exists and is a dedicated server
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        },
        product: {
          select: {
            id: true,
            name: true,
            type: true
          }
        },
        order: true
      }
    })

    if (!service) {
      return NextResponse.json(
        { error: 'Service not found' },
        { status: 404 }
      )
    }

    if (service.type !== 'DEDICATED') {
      return NextResponse.json(
        { error: 'This service is not a dedicated server' },
        { status: 400 }
      )
    }

    if (service.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Service must be active to fulfill' },
        { status: 400 }
      )
    }

    // Check if service is already fulfilled
    if (service.rackNumber || service.ipAddress) {
      return NextResponse.json(
        { error: 'Service is already fulfilled' },
        { status: 400 }
      )
    }

    // Update the service with fulfillment data
    const updatedService = await prisma.service.update({
      where: { id: serviceId },
      data: {
        rackNumber,
        unitPosition,
        unitHeight,
        ipAddress,
        serverUsername,
        serverPassword
      }
    })

    // Update associated order if it exists
    if (service.order) {
      await prisma.order.update({
        where: { id: service.order.id },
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
    }

    // Send fulfillment email to customer
    const customerName = service.user.firstName || service.user.lastName || 'Customer'
    await emailService.sendDedicatedServerFulfillmentEmail({
      email: service.user.email,
      customerName,
      serviceName: service.name,
      ipAddress,
      serverUsername,
      serverPassword,
      rackNumber,
      unitPosition,
      unitHeight,
      notes
    })

    console.log(`Service ${serviceId} fulfilled by admin ${session.user.id}`)

    return NextResponse.json({
      message: 'Service fulfilled successfully',
      service: updatedService
    })

  } catch (error) {
    console.error('Admin service fulfillment error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}
