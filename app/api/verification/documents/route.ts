import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

// GET /api/verification/documents - Get user's verification documents
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const verificationType = searchParams.get('verificationType')

    const whereClause: any = {
      userId: user.id
    }

    // Filter by verificationType if provided
    if (verificationType) {
      whereClause.verificationType = verificationType
    }

    const documents = await prisma.verificationDocument.findMany({
      where: whereClause,
      orderBy: {
        uploadedAt: 'desc'
      },
      select: {
        id: true,
        documentType: true,
        fileName: true,
        fileSize: true,
        status: true,
        uploadedAt: true,
        verifiedAt: true,
        rejectionReason: true,
        metadata: true,
        verificationType: true
      }
    })

    return NextResponse.json({ documents })
  } catch (error) {
    console.error('Get documents error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// DELETE /api/verification/documents - Delete a verification document
export const DELETE = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const documentId = searchParams.get('documentId')

    if (!documentId) {
      return NextResponse.json(
        { error: 'Dokument-ID ist erforderlich' },
        { status: 400 }
      )
    }

    // Check if document belongs to user and is not verified
    const document = await prisma.verificationDocument.findFirst({
      where: {
        id: documentId,
        userId: user.id,
        status: { in: ['PENDING', 'REJECTED'] }
      }
    })

    if (!document) {
      return NextResponse.json(
        { error: 'Dokument nicht gefunden oder kann nicht gelöscht werden' },
        { status: 404 }
      )
    }

    // Delete file from disk
    try {
      const fs = await import('fs/promises')
      await fs.unlink(document.filePath)
    } catch (fileError) {
      console.warn('Failed to delete file from disk:', fileError)
    }

    // Delete from database
    await prisma.verificationDocument.delete({
      where: { id: documentId }
    })

    return NextResponse.json({
      message: 'Dokument erfolgreich gelöscht'
    })
  } catch (error) {
    console.error('Delete document error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})
