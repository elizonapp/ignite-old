import { NextRequest, NextResponse } from 'next/server'
import { verifySession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { readFile } from 'fs/promises'
import { existsSync } from 'fs'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const session = await verifySession(request)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Nicht autorisiert' },
        { status: 401 }
      )
    }

    const { documentId } = await params

    // Get document from database
    const document = await prisma.verificationDocument.findUnique({
      where: { id: documentId },
      include: {
        user: {
          select: {
            id: true,
            email: true
          }
        }
      }
    })

    if (!document) {
      return NextResponse.json(
        { error: 'Dokument nicht gefunden' },
        { status: 404 }
      )
    }

    // Check authorization: Admin or document owner
    const isAdmin = session.user.role === 'ADMIN'
    const isOwner = session.user.id === document.userId

    if (!isAdmin && !isOwner) {
      return NextResponse.json(
        { error: 'Keine Berechtigung für dieses Dokument' },
        { status: 403 }
      )
    }

    // Check if file exists
    if (!existsSync(document.filePath)) {
      return NextResponse.json(
        { error: 'Datei nicht gefunden auf dem Server' },
        { status: 404 }
      )
    }

    // Read file
    const fileBuffer = await readFile(document.filePath)

    // Return file with appropriate headers
    return new NextResponse(new Uint8Array(fileBuffer), {
      headers: {
        'Content-Type': document.mimeType,
        'Content-Disposition': `attachment; filename="${document.fileName}"`,
        'Content-Length': document.fileSize.toString(),
      },
    })
  } catch (error) {
    console.error('Document download error:', error)
    return NextResponse.json(
      { error: 'Fehler beim Herunterladen des Dokuments' },
      { status: 500 }
    )
  }
}

