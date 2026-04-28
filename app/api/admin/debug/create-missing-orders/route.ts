import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'

// POST /api/admin/debug/create-missing-orders - Create missing orders for existing dedicated services
export async function POST(request: NextRequest) {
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

    // Find dedicated services that don't have associated orders
    const dedicatedServices = await prisma.service.findMany({
      where: {
        type: 'DEDICATED',
        orderId: null, // Services without orders
        status: {
          in: ['ACTIVE', 'PENDING']
        }
      },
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
            basePrice: true
          }
        }
      }
    })

    const createdOrders = []

    // Create orders for each service that doesn't have one
    for (const service of dedicatedServices) {
      try {
        // Check if there's already an order for this service
        const existingOrder = await prisma.order.findFirst({
          where: {
            userId: service.userId,
            productId: service.productId,
            serviceName: service.name,
            orderType: 'DEDICATED_SERVER'
          }
        })

        if (existingOrder) {
          console.log(`Order already exists for service ${service.id}`)
          continue
        }

        // Create the order
        const order = await prisma.order.create({
          data: {
            userId: service.userId,
            productId: service.productId,
            serviceName: service.name,
            amount: service.product.basePrice || 0, // Use product price or 0 if not available
            status: 'PENDING',
            orderType: 'DEDICATED_SERVER',
            notes: `Order created for existing service ${service.id} - ${new Date().toISOString()}`
          }
        })

        // Link the service to the order
        await prisma.service.update({
          where: { id: service.id },
          data: {
            orderId: order.id
          }
        })

        createdOrders.push({
          orderId: order.id,
          serviceId: service.id,
          serviceName: service.name,
          customerEmail: service.user.email
        })

        console.log(`Created order ${order.id} for service ${service.id}`)

      } catch (error) {
        console.error(`Failed to create order for service ${service.id}:`, error)
      }
    }

    return NextResponse.json({
      message: `Created ${createdOrders.length} missing orders`,
      createdOrders,
      totalServices: dedicatedServices.length,
      debug: {
        timestamp: new Date().toISOString(),
        adminUserId: session.user.id
      }
    })

  } catch (error) {
    console.error('Create missing orders error:', error)
    return NextResponse.json(
      { 
        error: 'Interner Serverfehler',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
