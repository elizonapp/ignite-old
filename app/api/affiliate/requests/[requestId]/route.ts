import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

// PUT /api/affiliate/requests/[requestId] - Update request status (admin only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ requestId: string }> }
) {
  const { requestId } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
  try {
    // Only admins can update requests
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Zugriff verweigert' },
        { status: 403 }
      )
    }

    const { action, adminNotes } = await request.json()

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be approve or reject' },
        { status: 400 }
      )
    }

    // Get the request
    const affiliateRequest = await prisma.affiliateRequest.findUnique({
      where: { id: requestId },
      include: { user: true }
    })

    if (!affiliateRequest) {
      return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 }
      )
    }

    if (affiliateRequest.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Request has already been processed' },
        { status: 400 }
      )
    }

    // Update the request
    const updatedRequest = await prisma.affiliateRequest.update({
      where: { id: requestId },
      data: {
        status: action === 'approve' ? 'APPROVED' : 'REJECTED',
        adminNotes,
        reviewedAt: new Date(),
        reviewedBy: user.id
      }
    })

    // If approving a quote adjustment, update the affiliate code
    if (action === 'approve' && affiliateRequest.requestType === 'QUOTE_ADJUSTMENT' && affiliateRequest.requestedPercentage) {
      // Find the user's affiliate code and update it
      await prisma.affiliateCode.updateMany({
        where: {
          userId: affiliateRequest.userId,
          isActive: true
        },
        data: {
          singleTimePercentage: affiliateRequest.requestedPercentage,
          recurringPercentage: Math.max(1, Math.floor(affiliateRequest.requestedPercentage / 2)) // Recurring is half of single-time
        }
      })
    }

    return NextResponse.json({
      success: true,
      message: `Request ${action}d successfully`,
      request: updatedRequest
    })

  } catch (error) {
    console.error('Update affiliate request error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
  })(request)
}