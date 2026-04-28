import { NextRequest, NextResponse } from 'next/server'
import { withAuthAndParams } from '@/lib/middleware'
import { reviewAccountUpgrade } from '@/lib/account-upgrade'

// PUT /api/admin/account-upgrades/[requestId] - Review upgrade request
export const PUT = withAuthAndParams(async (
  request: NextRequest, 
  user: any,
  params: { requestId: string }
) => {
  try {
    // Check if user is admin
    if (user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Admin-Rechte erforderlich' },
        { status: 403 }
      )
    }

    const { requestId } = params
    const { status, rejectionReason, notes } = await request.json()

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return NextResponse.json(
        { error: 'Ungültiger Status. Muss APPROVED oder REJECTED sein.' },
        { status: 400 }
      )
    }

    const result = await reviewAccountUpgrade(
      requestId,
      status,
      user.id,
      rejectionReason,
      notes
    )

    if (result.success) {
      return NextResponse.json({
        message: result.message
      })
    } else {
      return NextResponse.json(
        { error: result.message },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error('Review account upgrade error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler beim Überprüfen des Upgrade-Antrags' },
      { status: 500 }
    )
  }
})
