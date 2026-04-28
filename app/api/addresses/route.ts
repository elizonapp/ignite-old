import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { InputValidator } from '@/lib/validation'

export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const addresses = await (prisma as any).address.findMany({
      where: { userId: user.id },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'asc' }
      ]
    })

    return NextResponse.json({ 
      addresses,
      success: true
    })
  } catch (error) {
    console.error('Get addresses error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const addressData = await request.json()

    // Validate address data with user account type
    const validatedAddress = InputValidator.validateBillingInfo(addressData, user.accountType)

    // Check if this is the first address (should be default)
    const existingAddresses = await (prisma as any).address.count({
      where: { userId: user.id }
    })

    // Check address limit (max 10 addresses per user)
    const MAX_ADDRESSES = 10
    if (existingAddresses >= MAX_ADDRESSES) {
      return NextResponse.json(
        { 
          error: `Sie können maximal ${MAX_ADDRESSES} Adressen speichern. Bitte löschen Sie eine vorhandene Adresse, um eine neue hinzuzufügen.`,
          limit: MAX_ADDRESSES
        },
        { status: 400 }
      )
    }

    const isDefault = existingAddresses === 0 || addressData.isDefault === true

    // If setting as default, unset all other default addresses
    if (isDefault) {
      await (prisma as any).address.updateMany({
        where: { 
          userId: user.id,
          isDefault: true 
        },
        data: { isDefault: false }
      })
    }

    const address = await (prisma as any).address.create({
      data: {
        userId: user.id,
        ...validatedAddress,
        isDefault
      }
    })

    return NextResponse.json({ 
      address,
      message: 'Adresse erfolgreich gespeichert',
      success: true
    })
  } catch (error) {
    console.error('Save address error:', error)
    return NextResponse.json(
      { 
        error: 'Fehler beim Speichern der Adresse',
        details: error instanceof Error ? error.message : 'Validation failed'
      },
      { status: 400 }
    )
  }
})
