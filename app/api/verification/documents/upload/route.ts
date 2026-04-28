import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

const MAX_FILE_SIZE = 3 * 1024 * 1024 // 3MB
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf']
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.pdf']

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const documentType = formData.get('documentType') as any
    const metadata = formData.get('metadata') as string

    if (!file) {
      return NextResponse.json(
        { error: 'Keine Datei hochgeladen' },
        { status: 400 }
      )
    }

    if (!documentType) {
      return NextResponse.json(
        { error: 'Dokumenttyp ist erforderlich' },
        { status: 400 }
      )
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'Datei ist zu groß. Maximum 3MB erlaubt.' },
        { status: 400 }
      )
    }

    // Validate file type
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Ungültiger Dateityp. Nur PNG, JPEG und PDF erlaubt.' },
        { status: 400 }
      )
    }

    // Validate document type
    const validDocumentTypes = [
      'ID_CARD', 'PASSPORT', 'BIRTH_CERTIFICATE', 'PARENT_ID_CARD',
      'REGISTRATION_CERTIFICATE', 'HANDELSREGISTER', 'GEWERBEANMELDUNG',
      'VEREINSREGISTER', 'FOUNDATION_PROTOCOL', 'NOTARIAL_CERTIFICATE',
      'PARTNERSHIP_CONTRACT', 'AUTHORIZATION_LETTER'
    ]

    if (!validDocumentTypes.includes(documentType)) {
      return NextResponse.json(
        { error: 'Ungültiger Dokumenttyp' },
        { status: 400 }
      )
    }

    // Check if user already has this document type uploaded
    const existingDocument = await prisma.verificationDocument.findFirst({
      where: {
        userId: user.id,
        documentType: documentType,
        status: { in: ['PENDING', 'VERIFIED'] }
      }
    })

    if (existingDocument) {
      return NextResponse.json(
        { error: 'Dieser Dokumenttyp wurde bereits hochgeladen' },
        { status: 409 }
      )
    }

    // Create upload directory if it doesn't exist
    const uploadDir = join(process.cwd(), 'uploads', 'verification', user.id)
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true })
    }

    // Generate unique filename
    const fileExtension = ALLOWED_EXTENSIONS.find(ext => 
      file.name.toLowerCase().endsWith(ext)
    ) || '.bin'
    
    const storedName = `${documentType}_${Date.now()}${fileExtension}`
    const filePath = join(uploadDir, storedName)

    // Save file to disk
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(filePath, buffer)

    // Parse metadata to get verificationType
    let verificationType: 'DOCUMENT' | 'BUSINESS' | 'ACCOUNT_UPGRADE' | 'IDENTITY' = 'DOCUMENT' // default
    if (metadata) {
      try {
        const parsedMetadata = JSON.parse(metadata)
        if (parsedMetadata.verificationType && ['DOCUMENT', 'BUSINESS', 'ACCOUNT_UPGRADE', 'IDENTITY'].includes(parsedMetadata.verificationType)) {
          verificationType = parsedMetadata.verificationType
        }
      } catch (e) {
        // Invalid metadata, use default
      }
    }

    // Save document record to database
    const document = await prisma.verificationDocument.create({
      data: {
        userId: user.id,
        documentType: documentType,
        fileName: file.name,
        storedName: storedName,
        filePath: filePath,
        fileSize: file.size,
        mimeType: file.type,
        metadata: metadata || null,
        status: 'PENDING',
        verificationType: verificationType
      }
    })

    return NextResponse.json({
      message: 'Dokument erfolgreich hochgeladen',
      document: {
        id: document.id,
        documentType: document.documentType,
        fileName: document.fileName,
        fileSize: document.fileSize,
        uploadedAt: document.uploadedAt,
        status: document.status
      }
    })

  } catch (error) {
    console.error('Document upload error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler beim Upload' },
      { status: 500 }
    )
  }
})
