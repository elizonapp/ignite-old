import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import speakeasy from 'speakeasy'
import { prisma } from '@/lib/prisma'

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { token } = await request.json()

    if (!token) {
      return NextResponse.json(
        { error: 'Verification token is required' },
        { status: 400 }
      )
    }

    // Get 2FA record
    if (!prisma) {
      return NextResponse.json(
        { error: 'Database connection error' },
        { status: 500 }
      )
    }
    const twoFactor = await prisma.twoFactor?.findUnique?.({
      where: { userId: user.id }
    })

    if (!twoFactor) {
      return NextResponse.json(
        { error: '2FA not set up' },
        { status: 400 }
      )
    }

    // Verify token
    const isValid = speakeasy.totp.verify({
      secret: twoFactor.secret,
      token,
      window: 2
    })

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid verification code' },
        { status: 400 }
      )
    }

    // Enable 2FA
    if (prisma.twoFactor?.update) {
      await prisma.twoFactor.update({
        where: { userId: user.id },
        data: { isEnabled: true }
      })
    }

    return NextResponse.json({
      message: '2FA enabled successfully'
    })
  } catch (error) {
    console.error('2FA verify error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})