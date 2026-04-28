import { NextRequest, NextResponse } from 'next/server'
import { verifySession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { InputValidator } from '@/lib/validation'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await verifySession(request)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Nicht autorisiert' },
        { status: 401 }
      )
    }

    const { id } = await params
    const addressData = await request.json()

    // Validate address data with user account type
    const validatedAddress = InputValidator.validateBillingInfo(addressData, session.user.accountType)

    // Check if address belongs to user
    const existingAddress = await (prisma as any).address.findFirst({
      where: { 
        id,
        userId: session.user.id 
      }
    })

    if (!existingAddress) {
      return NextResponse.json(
        { error: 'Adresse nicht gefunden' },
        { status: 404 }
      )
    }

    // If setting as default, unset all other default addresses
    if (addressData.isDefault === true) {
      await (prisma as any).address.updateMany({
        where: { 
          userId: session.user.id,
          isDefault: true,
          id: { not: id }
        },
        data: { isDefault: false }
      })
    }

    const updatedAddress = await (prisma as any).address.update({
      where: { id },
      data: {
        ...validatedAddress,
        isDefault: addressData.isDefault === true
      }
    })

    return NextResponse.json({ 
      address: updatedAddress,
      message: 'Adresse erfolgreich aktualisiert',
      success: true
    })
  } catch (error) {
    console.error('Update address error:', error)
    return NextResponse.json(
      { 
        error: 'Fehler beim Aktualisieren der Adresse',
        details: error instanceof Error ? error.message : 'Validation failed'
      },
      { status: 400 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await verifySession(request)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Nicht autorisiert' },
        { status: 401 }
      )
    }

    const { id } = await params

    // Check if address belongs to user
    const existingAddress = await (prisma as any).address.findFirst({
      where: { 
        id,
        userId: session.user.id 
      }
    })

    if (!existingAddress) {
      return NextResponse.json(
        { error: 'Adresse nicht gefunden' },
        { status: 404 }
      )
    }

    // If deleting default address, set another address as default
    if (existingAddress.isDefault) {
      const nextAddress = await (prisma as any).address.findFirst({
        where: { 
          userId: session.user.id,
          id: { not: id }
        },
        orderBy: { createdAt: 'asc' }
      })

      if (nextAddress) {
        await (prisma as any).address.update({
          where: { id: nextAddress.id },
          data: { isDefault: true }
        })
      }
    }

    await (prisma as any).address.delete({
      where: { id }
    })

    return NextResponse.json({ 
      message: 'Adresse erfolgreich gelöscht',
      success: true
    })
  } catch (error) {
    console.error('Delete address error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}
