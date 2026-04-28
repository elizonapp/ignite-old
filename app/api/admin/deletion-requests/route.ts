import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'

// GET /api/admin/deletion-requests - List all deletion requests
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

    // Get all deletion requests with related data
    const requests = await prisma.deletionRequest.findMany({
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
            type: true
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
      },
      orderBy: {
        requestedAt: 'desc'
      }
    })

    // Transform requests for frontend
    const transformedRequests = requests.map((request: any) => ({
      id: request.id,
      userId: request.userId,
      serviceId: request.serviceId,
      reason: request.reason,
      status: request.status,
      requestedAt: request.requestedAt.toISOString(),
      processedBy: request.processedBy,
      processedAt: request.processedAt?.toISOString() || null,
      notes: request.notes,
      customerName: request.user.firstName && request.user.lastName 
        ? `${request.user.firstName} ${request.user.lastName}`
        : request.user.username || request.user.email,
      customerEmail: request.user.email,
      serviceName: request.service.name,
      serviceType: request.service.type,
      processorName: request.processor 
        ? (request.processor.firstName && request.processor.lastName 
          ? `${request.processor.firstName} ${request.processor.lastName}`
          : request.processor.username)
        : null
    }))

    return NextResponse.json({
      requests: transformedRequests
    })

  } catch (error) {
    console.error('Admin deletion requests fetch error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}