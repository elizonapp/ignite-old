import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

// GET /api/affiliate/payouts - Get affiliate payouts
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const status = searchParams.get('status');

    if (user.role === 'ADMIN') {
      // Admin can see all payouts
      const payouts = await prisma.affiliatePayout.findMany({
        where: {
          ...(userId && { userId }),
          ...(status && { status: status as any })
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              affiliateBalance: true
            }
          }
        },
        orderBy: { requestedAt: 'desc' }
      })

      return NextResponse.json({
        success: true,
        payouts
      })
    } else {
      // Regular users can only see their own payouts
      const payouts = await prisma.affiliatePayout.findMany({
        where: { 
          userId: user.id,
          ...(status && { status: status as any })
        },
        orderBy: { requestedAt: 'desc' }
      })

      return NextResponse.json({
        success: true,
        payouts
      })
    }

  } catch (error) {
    console.error('Get affiliate payouts error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/affiliate/payouts - Request affiliate payout
export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const {
      amount,
      iban
    } = await request.json()

    // Validate required fields
    if (!amount || !iban) {
      return NextResponse.json(
        { error: 'Amount and IBAN are required' },
        { status: 400 }
      )
    }

    // Validate minimum payout amount
    if (amount < 25) {
      return NextResponse.json(
        { error: 'Minimum payout amount is €25.00' },
        { status: 400 }
      )
    }

    // Get user's current affiliate balance
    const currentUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { affiliateBalance: true }
    })

    if (!currentUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Check if user has sufficient balance
    if (currentUser.affiliateBalance < amount) {
      return NextResponse.json(
        { error: 'Insufficient affiliate balance' },
        { status: 400 }
      )
    }

    // Check for pending payouts
    const pendingPayout = await prisma.affiliatePayout.findFirst({
      where: {
        userId: user.id,
        status: { in: ['PENDING', 'PROCESSING'] }
      }
    })

    if (pendingPayout) {
      return NextResponse.json(
        { error: 'You already have a pending payout request' },
        { status: 409 }
      )
    }

    // Basic IBAN validation (more sophisticated validation would be needed in production)
    const ibanRegex = /^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/;
    if (!ibanRegex.test(iban.replace(/\s/g, '').toUpperCase())) {
      return NextResponse.json(
        { error: 'Invalid IBAN format' },
        { status: 400 }
      )
    }

    // Create payout request and deduct from affiliate balance
    const [payout] = await prisma.$transaction([
      prisma.affiliatePayout.create({
        data: {
          userId: user.id,
          amount,
          iban: iban.replace(/\s/g, '').toUpperCase(),
          status: 'PENDING'
        }
      }),
      prisma.user.update({
        where: { id: user.id },
        data: {
          affiliateBalance: {
            decrement: amount
          }
        }
      })
    ])

    return NextResponse.json({
      success: true,
      message: 'Payout request submitted successfully',
      payout
    })

  } catch (error) {
    console.error('Create affiliate payout error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})