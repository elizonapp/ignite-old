import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'

// GET /api/admin/deletion-requests/[requestId] - Get specific deletion request
export async function GET(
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

    // Get the specific deletion request with related data
    const deletionRequest = await prisma.deletionRequest.findUnique({
      where: { id: requestId },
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
        service: {
          select: {
            id: true,
            name: true,
            type: true,
            status: true,
            configuration: true
          }
        },
        processor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true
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

    // Transform request for frontend
    const transformedRequest = {
      id: deletionRequest.id,
      userId: deletionRequest.userId,
      serviceId: deletionRequest.serviceId,
      reason: deletionRequest.reason,
      status: deletionRequest.status,
      requestedAt: deletionRequest.requestedAt.toISOString(),
      processedBy: deletionRequest.processedBy,
      processedAt: deletionRequest.processedAt?.toISOString() || null,
      notes: deletionRequest.notes,
      customerName: deletionRequest.user.firstName && deletionRequest.user.lastName 
        ? `${deletionRequest.user.firstName} ${deletionRequest.user.lastName}`
        : deletionRequest.user.username || deletionRequest.user.email,
      customerEmail: deletionRequest.user.email,
      serviceName: deletionRequest.service.name,
      serviceType: deletionRequest.service.type,
      serviceStatus: deletionRequest.service.status,
      processorName: deletionRequest.processor 
        ? (deletionRequest.processor.firstName && deletionRequest.processor.lastName 
          ? `${deletionRequest.processor.firstName} ${deletionRequest.processor.lastName}`
          : deletionRequest.processor.username)
        : null
    }

    return NextResponse.json({
      request: transformedRequest
    })

  } catch (error) {
    console.error('Admin deletion request fetch error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}