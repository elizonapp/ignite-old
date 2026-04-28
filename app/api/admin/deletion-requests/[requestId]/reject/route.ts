import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'

// POST /api/admin/deletion-requests/[requestId]/reject - Reject a deletion request
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ requestId: string }> }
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

    const { requestId } = await params
    const { reason } = await request.json()

    // Get the deletion request first to check if it exists and is pending
    const deletionRequest = await prisma.deletionRequest.findUnique({
      where: { id: requestId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        },
        service: {
          select: {
            id: true,
            name: true,
            type: true
          }
        }
      }
    })

    if (!deletionRequest) {
      return NextResponse.json(
        { error: 'Deletion request not found' },
        { status: 404 }
      )
    }

    if (deletionRequest.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Only pending deletion requests can be rejected' },
        { status: 400 }
      )
    }

    // Update the deletion request to rejected
    const updatedRequest = await prisma.deletionRequest.update({
      where: { id: requestId },
      data: {
        status: 'REJECTED',
        processedBy: session.user.id,
        processedAt: new Date(),
        notes: reason || `Rejected by admin ${session.user.firstName || session.user.username || session.user.email}`
      }
    })

    // Reactivate the service if it was suspended
    await prisma.service.update({
      where: { id: deletionRequest.serviceId },
      data: {
        status: 'ACTIVE' // Reactivate the service
      }
    })

    console.log(`Deletion request ${requestId} rejected by admin ${session.user.id}`)

    return NextResponse.json({
      message: 'Deletion request rejected successfully',
      request: updatedRequest
    })

  } catch (error) {
    console.error('Admin deletion request rejection error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}