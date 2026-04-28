import { NextRequest, NextResponse } from 'next/server'
import { verifySession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(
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
    const address = await (prisma as any).address.findFirst({
      where: { 
        id,
        userId: session.user.id 
      }
    })

    if (!address) {
      return NextResponse.json(
        { error: 'Adresse nicht gefunden' },
        { status: 404 }
      )
    }

    // Unset all other default addresses
    await (prisma as any).address.updateMany({
      where: { 
        userId: session.user.id,
        isDefault: true
      },
      data: { isDefault: false }
    })

    // Set this address as default
    const updatedAddress = await (prisma as any).address.update({
      where: { id },
      data: { isDefault: true }
    })

    return NextResponse.json({ 
      address: updatedAddress,
      message: 'Standardadresse erfolgreich gesetzt',
      success: true
    })
  } catch (error) {
    console.error('Set default address error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}
