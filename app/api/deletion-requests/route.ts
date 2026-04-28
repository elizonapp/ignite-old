import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'
import { emailService } from '@/lib/email'

// POST /api/deletion-requests - Create a deletion request
export async function POST(request: NextRequest) {
  try {
    // Check if user is authenticated
    const session = await verifySession(request)
    
    if (!session) {
      return NextResponse.json(
        { error: 'Authentifizierung erforderlich' },
        { status: 401 }
      )
    }

    const { serviceId, reason } = await request.json()

    if (!serviceId) {
      return NextResponse.json(
        { error: 'Service ID is required' },
        { status: 400 }
      )
    }

    // Check if the service exists and belongs to the user
    const service = await prisma.service.findFirst({
      where: {
        id: serviceId,
        userId: session.user.id
      },
      include: {
        product: {
          select: {
            name: true,
            type: true
          }
        }
      }
    })

    if (!service) {
      return NextResponse.json(
        { error: 'Service not found or access denied' },
        { status: 404 }
      )
    }

    // Check if there's already a pending or approved deletion request for this service
    const existingRequest = await prisma.deletionRequest.findFirst({
      where: {
        serviceId: serviceId,
        status: {
          in: ['PENDING', 'APPROVED']
        }
      }
    })

    if (existingRequest) {
      return NextResponse.json(
        { error: 'A deletion request for this service is already pending or approved' },
        { status: 400 }
      )
    }

    // Create the deletion request
    const deletionRequest = await prisma.deletionRequest.create({
      data: {
        userId: session.user.id,
        serviceId: serviceId,
        reason: reason || null,
        status: 'PENDING'
      }
    })

    // Notify all admins about the new deletion request
    await notifyAdminsOfDeletionRequest(deletionRequest.id, session.user, service)

    console.log(`Deletion request ${deletionRequest.id} created for service ${serviceId} by user ${session.user.id}`)

    return NextResponse.json({
      message: 'Deletion request submitted successfully',
      requestId: deletionRequest.id
    })

  } catch (error) {
    console.error('Deletion request creation error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}

async function notifyAdminsOfDeletionRequest(
  requestId: string,
  user: { id: string; email: string; firstName: string | null; lastName: string | null },
  service: any
) {
  try {
    // Get all admin users
    const admins = await prisma.user.findMany({
      where: {
        role: 'ADMIN',
        isActive: true
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true
      }
    })

    // Send email notification to each admin
    const userName = user.firstName || user.lastName || user.email
    for (const admin of admins) {
      await emailService.sendAdminDeletionRequestNotification({
        adminEmail: admin.email,
        adminName: admin.firstName || 'Admin',
        customerName: userName,
        customerEmail: user.email,
        serviceName: service.name,
        serviceType: service.type,
        requestId: requestId
      })
    }

    console.log(`Notified ${admins.length} admins about deletion request ${requestId}`)

  } catch (error) {
    console.error(`Failed to notify admins about deletion request ${requestId}:`, error)
    // Don't throw - this is not critical enough to fail the whole process
  }
}