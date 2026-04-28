import { NextRequest, NextResponse } from 'next/server'
import { withAdmin, withAdminAndParams } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { updateVerificationStatus } from '@/lib/verification-limits'

// GET /api/admin/verification/[userId] - Get detailed verification info for a user
export const GET = withAdminAndParams(async (
  request: NextRequest, 
  user: any,
  params: { userId: string }
) => {
  try {
    const targetUser = await prisma.user.findUnique({
      where: { id: params.userId },
      include: {
        verificationDocuments: {
          orderBy: { uploadedAt: 'desc' }
        },
        businessDetails: true,
        addresses: true
      }
    })

    if (!targetUser) {
      return NextResponse.json(
        { error: 'Benutzer nicht gefunden' },
        { status: 404 }
      )
    }

    return NextResponse.json({ user: targetUser })
  } catch (error) {
    console.error('Get user verification details error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}, ['userId'])

// PUT /api/admin/verification/[userId] - Update user verification status
export const PUT = withAdminAndParams(async (
  request: NextRequest, 
  user: any,
  params: { userId: string }
) => {
  try {
    const { status, reason } = await request.json()

    if (!['VERIFIED', 'REJECTED', 'UNDER_REVIEW'].includes(status)) {
      return NextResponse.json(
        { error: 'Ungültiger Verifizierungsstatus' },
        { status: 400 }
      )
    }

    await updateVerificationStatus(params.userId, status, user.id, reason)

    return NextResponse.json({
      message: 'Verifizierungsstatus erfolgreich aktualisiert'
    })
  } catch (error) {
    console.error('Update verification status error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler beim Aktualisieren des Verifizierungsstatus' },
      { status: 500 }
    )
  }
}, ['userId'])
