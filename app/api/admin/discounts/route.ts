import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

// GET /api/admin/discounts - Get all discounts (admin only)
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Only admins can access this endpoint
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Zugriff verweigert' },
        { status: 403 }
      )
    }

    const discounts = await prisma.discount.findMany({
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json({
      success: true,
      discounts
    })

  } catch (error) {
    console.error('Get admin discounts error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/admin/discounts - Create discount (admin only)
export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Only admins can create discounts
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Zugriff verweigert' },
        { status: 403 }
      )
    }

    const {
      code,
      type,
      value,
      description,
      maxUses,
      minAmount,
      maxDiscount
    } = await request.json()

    // Validate required fields
    if (!code || !type || value === undefined) {
      return NextResponse.json(
        { error: 'Code, type, and value are required' },
        { status: 400 }
      )
    }

    // Validate discount type and value
    if (!['PERCENTAGE', 'FIXED_AMOUNT'].includes(type)) {
      return NextResponse.json(
        { error: 'Type must be PERCENTAGE or FIXED_AMOUNT' },
        { status: 400 }
      )
    }

    if (type === 'PERCENTAGE' && (value < 0 || value > 100)) {
      return NextResponse.json(
        { error: 'Percentage value must be between 0 and 100' },
        { status: 400 }
      )
    }

    if (type === 'FIXED_AMOUNT' && value < 0) {
      return NextResponse.json(
        { error: 'Fixed amount value cannot be negative' },
        { status: 400 }
      )
    }

    // Check if discount code already exists
    const existingDiscount = await prisma.discount.findUnique({
      where: { code: code.toUpperCase() }
    })

    if (existingDiscount) {
      return NextResponse.json(
        { error: 'Discount code already exists' },
        { status: 409 }
      )
    }

    const discount = await prisma.discount.create({
      data: {
        code: code.toUpperCase(),
        type,
        value,
        description,
        maxUses,
        minAmount,
        maxDiscount
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Discount created successfully',
      discount
    }, { status: 201 })

  } catch (error) {
    console.error('Create admin discount error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})