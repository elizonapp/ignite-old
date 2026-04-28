import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

// Validate amount for 0.10€ increments
const validateAmountIncrements = (amount: number): boolean => {
  // Round to avoid floating point precision issues
  const cents = Math.round(amount * 100);
  return cents % 10 === 0; // Only allow increments of 10 cents
}

// GET /api/account/funds - Get user balance/funds information
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    // User object from middleware already contains balance
    return NextResponse.json({
      success: true,
      funds: {
        balance: user.balance || 0,
        currency: 'EUR',
        lastUpdated: user.updatedAt
      }
    })

  } catch (error) {
    console.error('Get funds error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/account/funds - Initiate payment for adding funds (SECURITY FIXED)
export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { amount, paymentMethod } = await request.json()

    if (!amount || amount <= 0) {
      return NextResponse.json(
        { error: 'Ungültiger Betrag' },
        { status: 400 }
      )
    }

    if (amount < 5.00 || amount > 250.00) {
      return NextResponse.json(
        { error: 'Betrag muss zwischen €5,00 und €250,00 liegen' },
        { status: 400 }
      )
    }

    if (!validateAmountIncrements(amount)) {
      return NextResponse.json(
        { error: 'Betrag muss in Schritten von €0,10 sein (z.B. €5,20, €10,30)' },
        { status: 400 }
      )
    }

    if (!paymentMethod || !['credit-card', 'bank-transfer'].includes(paymentMethod)) {
      return NextResponse.json(
        { error: 'Ungültige Zahlungsmethode' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Create pending transaction instead of directly adding funds
    const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    
    // Create pending transaction that will be completed only after payment verification
    const transaction = await prisma.transaction.create({
      data: {
        userId: user.id,
        type: 'DEPOSIT',
        amount: amount,
        description: `Account top-up via ${paymentMethod}`,
        status: 'PENDING',
        reference: transactionId
      }
    })

    // Return payment initiation response - actual balance update happens in webhook
    return NextResponse.json({
      success: true,
      message: 'Zahlung eingeleitet - Guthaben wird nach erfolgreicher Zahlungsverifizierung hinzugefügt',
      transaction: {
        id: transaction.id,
        reference: transactionId,
        amount,
        paymentMethod,
        status: 'pending',
        redirectUrl: null // Will be set by payment provider integration
      }
    })

  } catch (error) {
    console.error('Add funds error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})