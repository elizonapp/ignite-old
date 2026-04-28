import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifySession } from '@/lib/auth'
import { emailService } from '@/lib/email'

// POST /api/admin/deletion-requests/[requestId]/complete - Complete a deletion request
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

    // Get the deletion request first to check if it exists and is approved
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
            type: true,
            rackNumber: true,
            unitPosition: true,
            unitHeight: true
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

    if (deletionRequest.status !== 'APPROVED') {
      return NextResponse.json(
        { error: 'Only approved deletion requests can be completed' },
        { status: 400 }
      )
    }

    // Mark the deletion request as completed
    const updatedRequest = await prisma.deletionRequest.update({
      where: { id: requestId },
      data: {
        status: 'COMPLETED',
        processedBy: session.user.id,
        processedAt: new Date(),
        notes: `Data deletion completed by admin ${session.user.firstName || session.user.username || session.user.email}`
      }
    })

    // Get the service with product info before deletion
    const serviceToDelete = await prisma.service.findUnique({
      where: { id: deletionRequest.serviceId },
      select: { id: true, type: true, productId: true }
    })

    // Delete the service from the database
    await prisma.service.delete({
      where: { id: deletionRequest.serviceId }
    })

    // If it's a dedicated server, mark the product as available again
    if (serviceToDelete?.type === 'DEDICATED' && serviceToDelete.productId) {
      await prisma.product.update({
        where: { id: serviceToDelete.productId },
        data: { status: 'ACTIVE' }
      })
    }

    // Send legal confirmation email to customer
    const customerName = deletionRequest.user.firstName || deletionRequest.user.lastName || 'Customer'
    const deletionDate = new Date().toLocaleDateString()
    
    const legalNotice = `This email serves as legal confirmation that all data associated with your dedicated server service "${deletionRequest.service.name}" has been permanently and irrecoverably deleted from our systems on ${deletionDate}. This deletion was performed in accordance with our data protection policies and your explicit request. No backup copies, logs, or traces of your data remain in our possession. This action is permanent and cannot be reversed.`

    await emailService.sendDeletionConfirmationEmail({
      email: deletionRequest.user.email,
      userName: customerName,
      serviceName: deletionRequest.service.name,
      deletionDate,
      legalNotice
    })

    console.log(`Deletion request ${requestId} completed by admin ${session.user.id}, service ${deletionRequest.serviceId} permanently deleted`)

    return NextResponse.json({
      message: 'Deletion completed successfully and legal confirmation sent',
      request: updatedRequest
    })

  } catch (error) {
    console.error('Admin deletion request completion error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}