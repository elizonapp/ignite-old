import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

// PUT /api/affiliate/payouts/[payoutId] - Update payout status (admin only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ payoutId: string }> }
) {
  const { payoutId } = await params

  return withAuth(async (req: NextRequest, user: any) => {
    try {
      // Only admins can update payouts
      if (user.role !== 'ADMIN') {
        return NextResponse.json(
          { error: 'Zugriff verweigert' },
          { status: 403 }
        )
      }

      const { action, notes } = await request.json()

      if (!['approve', 'reject', 'complete'].includes(action)) {
        return NextResponse.json(
          { error: 'Invalid action. Must be approve, reject, or complete' },
          { status: 400 }
        )
      }

      // Get the payout
      const payout = await prisma.affiliatePayout.findUnique({
        where: { id: payoutId },
        include: { user: true }
      })

      if (!payout) {
        return NextResponse.json(
          { error: 'Payout not found' },
          { status: 404 }
        )
      }

      let newStatus: any
      let shouldRestoreBalance = false

      switch (action) {
        case 'approve':
          if (payout.status !== 'PENDING') {
            return NextResponse.json(
              { error: 'Can only approve pending payouts' },
              { status: 400 }
            )
          }
          newStatus = 'PROCESSING'
          break

        case 'reject':
          if (!['PENDING', 'PROCESSING'].includes(payout.status)) {
            return NextResponse.json(
              { error: 'Can only reject pending or processing payouts' },
              { status: 400 }
            )
          }
          newStatus = 'CANCELLED'
          shouldRestoreBalance = true
          break

        case 'complete':
          if (payout.status !== 'PROCESSING') {
            return NextResponse.json(
              { error: 'Can only complete processing payouts' },
              { status: 400 }
            )
          }
          newStatus = 'COMPLETED'
          break

        default:
          return NextResponse.json(
            { error: 'Invalid action' },
            { status: 400 }
          )
      }

      // Update payout and potentially restore balance in a transaction
      const updateData: any = {
        status: { set: newStatus },
        notes: notes || payout.notes,
        processedAt: ['COMPLETED', 'CANCELLED'].includes(newStatus) ? new Date() : null
      }

      if (shouldRestoreBalance) {
        // Restore the balance if rejecting
        await prisma.$transaction([
          prisma.affiliatePayout.update({
            where: { id: payoutId },
            data: updateData
          }),
          prisma.user.update({
            where: { id: payout.userId },
            data: {
              affiliateBalance: {
                increment: payout.amount
              }
            }
          })
        ])
      } else {
        await prisma.affiliatePayout.update({
          where: { id: payoutId },
          data: updateData
        })
      }

      return NextResponse.json({
        success: true,
        message: `Payout ${action}d successfully`
      })

    } catch (error) {
      console.error('Update affiliate payout error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}