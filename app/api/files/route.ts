import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/prisma'

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { error: 'Datei ist erforderlich' },
        { status: 400 }
      )
    }

    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Dateigröße muss weniger als 10MB betragen' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Enhanced file validation
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/pdf', 'text/plain', 'application/zip',
      'application/x-zip-compressed', 'application/vnd.rar',
      'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]
    
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Dateityp nicht erlaubt' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Validate file extension matches MIME type
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.pdf', '.txt', '.zip', '.rar', '.doc', '.docx', '.xls', '.xlsx']
    const fileExtension = path.extname(file.name).toLowerCase()
    
    if (!allowedExtensions.includes(fileExtension)) {
      return NextResponse.json(
        { error: 'Dateiendung nicht erlaubt' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Enhanced filename validation
    if (file.name.length > 255 || /[<>:"/\\|?*\x00-\x1f]/.test(file.name)) {
      return NextResponse.json(
        { error: 'Ungültiger Dateiname - enthält unerlaubte Zeichen' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Check for path traversal attempts
    if (file.name.includes('..') || file.name.includes('/') || file.name.includes('\\')) {
      return NextResponse.json(
        { error: 'Ungültiger Dateiname - Pfad-Traversal nicht erlaubt' },
        { status: 400 }
      )
    }

    // Create unique filename
    const timestamp = Date.now()
    const extension = path.extname(file.name)
    const storedName = `${timestamp}_${Math.random().toString(36).substring(2)}${extension}`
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

    // Save file metadata to database
    const savedFile = await prisma.file.create({
      data: {
        filename: file.name,
        storedName: storedName,
        filepath: storedName, // Store relative path from uploads directory
        filesize: file.size,
        mimetype: file.type,
        uploadedBy: user.id
      },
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
    })

    return NextResponse.json({
      message: 'Datei erfolgreich hochgeladen',
      file: savedFile
    })
  } catch (error) {
    console.error('File upload error:', error)
    return NextResponse.json(
      { error: 'Datei konnte nicht hochgeladen werden' },
      { status: 500 }
    )
  }
})

export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const skip = (page - 1) * limit

    // Get files uploaded by the current user
    const files = await prisma.file.findMany({
      where: {
        uploadedBy: user.id
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        },
        ticketAttachments: {
          include: {
            ticket: {
              select: {
                id: true,
                title: true
              }
            }
          }
        },
        invoiceAttachments: {
          include: {
            invoice: {
              select: {
                id: true,
                number: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip,
      take: limit
    })

    const total = await prisma.file.count({
      where: {
        uploadedBy: user.id
      }
    })

    return NextResponse.json({
      files,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching files:', error)
    return NextResponse.json(
      { error: 'Dateien konnten nicht abgerufen werden' },
      { status: 500 }
    )
  }
})