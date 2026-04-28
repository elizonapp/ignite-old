import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { 
  getVerificationLimitInfo, 
  canPerformTransaction, 
  needsDocumentUpload 
} from '@/lib/verification-limits'

// GET /api/verification/limits - Get user verification limit info
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const limitInfo = await getVerificationLimitInfo(user.id)
    const needsUpload = await needsDocumentUpload(user.id)

    return NextResponse.json({
      ...limitInfo,
      needsDocumentUpload: needsUpload
    })
  } catch (error) {
    console.error('Get verification limits error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/verification/limits - Check if user can perform transaction
export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { amount, transactionType = 'BALANCE_INCREASE' } = await request.json()

    if (typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { error: 'Ungültiger Betrag' },
        { status: 400 }
      )
    }

    if (!['BALANCE_INCREASE', 'DIRECT_PAYMENT'].includes(transactionType)) {
      return NextResponse.json(
        { error: 'Ungültiger Transaktionstyp' },
        { status: 400 }
      )
    }

    const result = await canPerformTransaction(user.id, amount, transactionType)

    return NextResponse.json(result)
  } catch (error) {
    console.error('Check transaction permission error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})
