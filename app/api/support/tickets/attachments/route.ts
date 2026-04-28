import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/prisma'

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const formData = await request.formData()
    const ticketId = formData.get('ticketId') as string
    const file = formData.get('file') as File

    if (!ticketId || !file) {
      return NextResponse.json(
        { error: 'Ticket ID and file are required' },
        { status: 400 }
      )
    }

    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size must be less than 10MB' },
        { status: 400 }
      )
    }

    // Validate file type
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/pdf', 'text/plain', 'application/zip',
      'application/x-zip-compressed', 'application/vnd.rar',
      'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]
    
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'File type not allowed' },
        { status: 400 }
      )
    }

    // Create unique filename
    const timestamp = Date.now()
    const extension = path.extname(file.name)
    const storedName = `support_${ticketId}_${timestamp}${extension}`
    const uploadsDir = path.join(process.cwd(), 'uploads')
    const filepath = path.join(uploadsDir, storedName)

    // Ensure uploads directory exists
    try {
      await mkdir(uploadsDir, { recursive: true })
    } catch (error) {
      // Directory might already exist, ignore error
    }

    // Convert file to buffer and save
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(filepath, buffer)

    // Save file metadata to database using new File model
    const savedFile = await prisma.file.create({
      data: {
        filename: file.name,
        storedName: storedName,
        filepath: storedName, // Store relative path from uploads directory
        filesize: file.size,
        mimetype: file.type,
        uploadedBy: user.id
      }
    })

    // Create ticket attachment reference using new TicketAttachment model
    const ticketAttachment = await prisma.ticketAttachment.create({
      data: {
        ticketId: ticketId,
        fileId: savedFile.id
      }
    })

    // Return response in original format for backward compatibility
    const attachment = {
      id: ticketAttachment.id,
      ticketId,
      filename: file.name,
      filepath: storedName,
      filesize: file.size,
      mimetype: file.type,
      fileId: savedFile.id, // Include new file ID for potential future use
      createdAt: new Date()
    }

    return NextResponse.json({
      message: 'File uploaded successfully',
      attachment
    })
  } catch (error) {
    console.error('File upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    )
  }
})