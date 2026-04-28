import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import speakeasy from 'speakeasy'
import QRCode from 'qrcode'
import { prisma } from '@/lib/prisma'

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Check if 2FA is already enabled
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
    const backupCodes = Array.from({ length: 10 }, () => {
      const code = Math.random().toString(36).substring(2, 8).toUpperCase()
      return `${code.slice(0, 3)}-${code.slice(3, 6)}`
    })

    // Store in database (not enabled yet)
    const existingRecord = await prisma.twoFactor?.findUnique?.({ where: { userId: user.id } })
    
    if (existingRecord) {
      await prisma.twoFactor?.update?.({
        where: { userId: user.id },
        data: {
          secret: secret.base32,
          backupCodes: JSON.stringify(backupCodes),
          isEnabled: false
        }
      })
    } else {
      await prisma.twoFactor?.create?.({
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
      success: true,
      data: {
        qrCode: qrCodeUrl,
        secret: secret.base32,
        backupCodes
      }
    })
  } catch (error) {
    console.error('2FA setup error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})