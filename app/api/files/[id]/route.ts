import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { readFile, unlink } from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/prisma'

export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Extract ID from URL
    const url = new URL(request.url)
    const id = url.pathname.split('/').pop()

    // Get file metadata from database
    const file = await prisma.file.findUnique({
      where: {
        id: id
      },
      include: {
        user: {
          select: {
            id: true
          }
        }
      }
    })

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      )
    }

    // Check if user owns the file or is admin
    if (file.uploadedBy !== user.id && user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Zugriff verweigert' },
        { status: 403 }
      )
    }

    // Check if this is a metadata request
    const { searchParams } = new URL(request.url)
    const metadataOnly = searchParams.get('metadata') === 'true'

    if (metadataOnly) {
      return NextResponse.json({
        file: {
          id: file.id,
          filename: file.filename,
          filesize: file.filesize,
          mimetype: file.mimetype,
          createdAt: file.createdAt
        }
      })
    }

    // Serve the actual file
    const filePath = path.join(process.cwd(), 'uploads', file.filepath)
    
    try {
      const fileBuffer = await readFile(filePath)
      const fileArray = new Uint8Array(fileBuffer)
      
      return new NextResponse(fileArray, {
        headers: {
          'Content-Type': file.mimetype || 'application/octet-stream',
          'Content-Length': file.filesize.toString(),
          'Content-Disposition': `attachment; filename="${file.filename}"`
        }
      })
    } catch (fileError) {
      console.error('Error reading file:', fileError)
      return NextResponse.json(
        { error: 'File not found on disk' },
        { status: 404 }
      )
    }

  } catch (error) {
    console.error('Error serving file:', error)
    return NextResponse.json(
      { error: 'Failed to serve file' },
      { status: 500 }
    )
  }
})

export const DELETE = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Extract ID from URL
    const url = new URL(request.url)
    const id = url.pathname.split('/').pop()

    if (!id) {
      return NextResponse.json(
        { error: 'File ID is required' },
        { status: 400 }
      )
    }

    // Get file metadata from database
    const file = await prisma.file.findUnique({
      where: {
        id: id
      },
      include: {
        ticketAttachments: true,
        invoiceAttachments: true
      }
    })

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      )
    }

    // Check if user owns the file or is admin
    if (file.uploadedBy !== user.id && user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Zugriff verweigert' },
        { status: 403 }
      )
    }

    // Check if file is still referenced by tickets or invoices
    if (file.ticketAttachments.length > 0 || file.invoiceAttachments.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete file that is still referenced by tickets or invoices' },
        { status: 400 }
      )
    }

    // Delete file from database (this will cascade delete attachments)
    await prisma.file.delete({
      where: {
        id: id
      }
    })

    // Try to delete physical file (don't fail if it doesn't exist)
    try {
      const filePath = path.join(process.cwd(), 'uploads', file.filepath)
      await unlink(filePath)
    } catch (fileError) {
      console.warn('Could not delete physical file:', fileError)
    }

    return NextResponse.json({
      message: 'File deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting file:', error)
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    )
  }
})