import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/products/discounts - Get active discounts for products (public endpoint)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const activeOnly = searchParams.get('active') !== 'false' // Default to true

    const whereClause = activeOnly ? {
      isActive: true,
      validFrom: { lte: new Date() },
      OR: [
        { validUntil: null },
        { validUntil: { gte: new Date() } }
      ]
    } : {}

    const discounts = await prisma.discount.findMany({
      where: whereClause,
      select: {
        id: true,
        code: true,
        type: true,
        value: true,
        description: true,
        minAmount: true,
        maxDiscount: true,
        validFrom: true,
        validUntil: true,
        maxUses: true,
        usedCount: true
      },
      orderBy: { createdAt: 'desc' }
    })

    // Filter out fully used discounts
    const availableDiscounts = discounts.filter((discount: any) => 
      !discount.maxUses || discount.usedCount < discount.maxUses
    )

    return NextResponse.json({
      success: true,
      discounts: availableDiscounts
    })

  } catch (error) {
    console.error('Get products discounts error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}

// POST /api/products/discounts/validate - DEPRECATED: Use cart API discount functionality
export async function POST(request: NextRequest) {
  return NextResponse.json(
    { 
      error: 'This endpoint is deprecated. Use PATCH /api/cart with action "apply_discount" instead.',
      deprecated: true,
      migration: {
        newEndpoint: 'PATCH /api/cart',
        example: {
          method: 'PATCH',
          body: JSON.stringify({
            action: 'apply_discount',
            discountCode: 'YOUR_CODE'
          })
        }
      }
    },
    { status: 410 } // HTTP 410 Gone - indicates deprecated endpoint
  )
}