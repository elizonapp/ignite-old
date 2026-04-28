import { NextRequest, NextResponse } from 'next/server'
import { withAdminAndParams } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

// PUT /api/admin/verification/documents/[documentId] - Verify or reject a document
export const PUT = withAdminAndParams(async (
  request: NextRequest, 
  user: any,
  params: { documentId: string }
) => {
  try {
    const { status, rejectionReason } = await request.json()

    if (!['VERIFIED', 'REJECTED'].includes(status)) {
      return NextResponse.json(
        { error: 'Ungültiger Dokumentstatus' },
        { status: 400 }
      )
    }

    const document = await prisma.verificationDocument.findUnique({
      where: { id: params.documentId },
      include: {
        user: true
      }
    })

    if (!document) {
      return NextResponse.json(
        { error: 'Dokument nicht gefunden' },
        { status: 404 }
      )
    }

    const updateData: any = {
      status,
      verifiedAt: new Date(),
      verifiedBy: user.id
    }

    if (status === 'REJECTED') {
      if (!rejectionReason) {
        return NextResponse.json(
          { error: 'Ablehnungsgrund ist erforderlich' },
          { status: 400 }
        )
      }
      updateData.rejectionReason = rejectionReason
    }

    await prisma.verificationDocument.update({
      where: { id: params.documentId },
      data: updateData
    })

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId: document.userId,
        title: 'Dokumentverifizierung',
        message: status === 'VERIFIED' 
          ? 'Ihr Dokument wurde erfolgreich verifiziert.'
          : `Ihr Dokument wurde abgelehnt. Grund: ${rejectionReason}`,
        type: status === 'VERIFIED' ? 'SUCCESS' : 'ERROR'
      }
    })

    return NextResponse.json({
      message: `Dokument ${status === 'VERIFIED' ? 'verifiziert' : 'abgelehnt'}`
    })
  } catch (error) {
    console.error('Update document verification error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler beim Aktualisieren der Dokumentverifizierung' },
      { status: 500 }
    )
  }
}, ['documentId'])
