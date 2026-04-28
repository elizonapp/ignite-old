import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/prisma'

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const formData = await request.formData()
    const invoiceId = formData.get('invoiceId') as string
    const file = formData.get('file') as File

    if (!invoiceId || !file) {
      return NextResponse.json(
        { error: 'Invoice ID and file are required' },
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

    // Verify user has access to this invoice
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId }
    })

    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      )
    }

    // Only allow access to own invoices unless admin
    if (user.role !== 'ADMIN' && invoice.userId !== user.id) {
      return NextResponse.json(
        { error: 'Zugriff verweigert' },
        { status: 403 }
      )
    }

    // Create unique filename
    const timestamp = Date.now()
    const extension = path.extname(file.name)
    const storedName = `invoice_${invoiceId}_${timestamp}${extension}`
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

    // Create invoice attachment reference using new InvoiceAttachment model
    const invoiceAttachment = await prisma.invoiceAttachment.create({
      data: {
        invoiceId: invoiceId,
        fileId: savedFile.id
      }
    })

    const attachment = {
      id: invoiceAttachment.id,
      invoiceId,
      filename: file.name,
      filepath: storedName,
      filesize: file.size,
      mimetype: file.type,
      fileId: savedFile.id,
      createdAt: new Date()
    }

    return NextResponse.json({
      message: 'File attached to invoice successfully',
      attachment
    })
  } catch (error) {
    console.error('Invoice file upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    )
  }
})

export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const invoiceId = searchParams.get('invoiceId')

    if (!invoiceId) {
      return NextResponse.json(
        { error: 'Invoice ID is required' },
        { status: 400 }
      )
    }

    // Verify user has access to this invoice
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId }
    })

    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      )
    }

    // Only allow access to own invoices unless admin
    if (user.role !== 'ADMIN' && invoice.userId !== user.id) {
      return NextResponse.json(
        { error: 'Zugriff verweigert' },
        { status: 403 }
      )
    }

    // Get invoice attachments
    const attachments = await prisma.invoiceAttachment.findMany({
      where: {
        invoiceId: invoiceId
      },
      include: {
        file: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    })

    return NextResponse.json({
      attachments: attachments.map((att: any) => ({
        id: att.id,
        invoiceId: att.invoiceId,
        filename: att.file?.filename || '',
        filepath: att.file?.filepath || '',
        filesize: att.file?.filesize || 0,
        mimetype: att.file?.mimetype || '',
        fileId: att.file?.id || '',
        uploadedBy: att.file?.user,
        createdAt: att.createdAt
      }))
    })

  } catch (error) {
    console.error('Error fetching invoice attachments:', error)
    return NextResponse.json(
      { error: 'Failed to fetch attachments' },
      { status: 500 }
    )
  }
})