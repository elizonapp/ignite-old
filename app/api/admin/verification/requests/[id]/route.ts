import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { ConsolidatedVerificationService } from '@/lib/verificationConsolidated'

// GET /api/admin/verification/requests - Get all pending verification requests
export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const verifications = await ConsolidatedVerificationService.getPendingVerifications()
    
    return NextResponse.json({
      success: true,
      verifications
    })
  } catch (error) {
    console.error('Get pending verifications error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// PUT /api/admin/verification/requests/[id] - Update verification status
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAdmin(async (req: NextRequest, user: any) => {
    try {
      const { status, rejectionReason } = await req.json()

      if (!status || !['VERIFIED', 'REJECTED', 'UNDER_REVIEW'].includes(status)) {
        return NextResponse.json(
          { error: 'Valid status is required (VERIFIED, REJECTED, UNDER_REVIEW)' },
          { status: 400 }
        )
      }

      if (status === 'REJECTED' && !rejectionReason) {
        return NextResponse.json(
          { error: 'Rejection reason is required when rejecting verification' },
          { status: 400 }
        )
      }

      const verification = await ConsolidatedVerificationService.updateVerificationStatus(
        id,
        status,
        user.id,
        rejectionReason
      )

      return NextResponse.json({
        success: true,
        verification
      })
    } catch (error: any) {
      if (error.message === 'Verification not found') {
        return NextResponse.json(
          { error: 'Verification not found' },
          { status: 404 }
        )
      }
      
      console.error('Update verification status error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}
