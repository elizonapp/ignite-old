import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import speakeasy from 'speakeasy'
import QRCode from 'qrcode'
import { prisma } from '@/lib/prisma'

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Check if 2FA is already enabled
    if (!prisma) {
      return NextResponse.json(
        { error: 'Database connection error' },
        { status: 500 }
      )
    }
    const existingTwoFactor = await prisma.twoFactor?.findUnique?.({
      where: { userId: user.id }
    })

    if (existingTwoFactor?.isEnabled) {
      return NextResponse.json(
        { error: '2FA is already enabled' },
        { status: 400 }
      )
    }

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `Elizon (${user.email})`,
      issuer: 'Elizon Hosting'
    })

    // Generate backup codes
    const backupCodes = Array.from({ length: 10 }, () => 
      Math.random().toString(36).substring(2, 10).toUpperCase()
    )

    // Store in database (not enabled yet)
    if (prisma.twoFactor?.create) {
      await prisma.twoFactor.create({
        data: {
          userId: user.id,
          secret: secret.base32,
          backupCodes: JSON.stringify(backupCodes),
          isEnabled: false
        }
      })
    }

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url!)

    return NextResponse.json({
      message: '2FA setup initiated',
      qrCode: qrCodeUrl,
      secret: secret.base32,
      backupCodes
    })
  } catch (error) {
    console.error('2FA enable error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})