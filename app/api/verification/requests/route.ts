import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { ConsolidatedVerificationService } from '@/lib/verificationConsolidated'

// GET /api/verification/requests - Get user's verification requests
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const verifications = await ConsolidatedVerificationService.getUserVerifications(user.id)
    
    return NextResponse.json({
      success: true,
      verifications
    })
  } catch (error) {
    console.error('Get verification requests error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/verification/requests - Create verification request
export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const body = await request.json()
    const { verificationType, documentType, businessDetails, files } = body

    if (!verificationType) {
      return NextResponse.json(
        { error: 'Verification type is required' },
        { status: 400 }
      )
    }

    // Validate business details if provided
    if (verificationType === 'BUSINESS' && businessDetails) {
      const isValid = ConsolidatedVerificationService.validateBusinessDetails(businessDetails)
      if (!isValid) {
        return NextResponse.json(
          { error: 'Invalid business details provided' },
          { status: 400 }
        )
      }
    }

    const verification = await ConsolidatedVerificationService.createVerificationRequest({
      userId: user.id,
      verificationType,
      documentType,
      businessDetails,
      files
    })

    return NextResponse.json({
      success: true,
      verification
    }, { status: 201 })
  } catch (error: any) {
    if (error.message === 'Verifikation bereits in Bearbeitung') {
      return NextResponse.json(
        { error: 'Verification already in progress' },
        { status: 409 }
      )
    }
    
    console.error('Create verification request error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})
