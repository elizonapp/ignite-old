import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// POST /api/discounts/validate - Validate discount code (SECURITY FIXED)
export async function POST(request: NextRequest) {
  try {
    const { code, orderAmount, userId } = await request.json()

    if (!code) {
      return NextResponse.json(
        { error: 'Rabattcode ist erforderlich' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Require user ID for discount validation
    if (!userId) {
      return NextResponse.json(
        { error: 'Benutzerauthentifizierung für Rabattvalidierung erforderlich' },
        { status: 401 }
      )
    }

    // Find discount by code
    const discount = await prisma.discount.findUnique({
      where: { code: code.toUpperCase() }
    })

    if (!discount) {
      return NextResponse.json(
        { 
          valid: false,
          error: 'Ungültiger Rabattcode' 
        },
        { status: 404 }
      )
    }

    // Check if discount is active
    if (!discount.isActive) {
      return NextResponse.json(
        { 
          valid: false,
          error: 'Dieser Rabattcode ist nicht mehr aktiv' 
        },
        { status: 400 }
      )
    }

    // Check if discount has expired
    if (discount.validUntil && new Date() > discount.validUntil) {
      return NextResponse.json(
        { 
          valid: false,
          error: 'Dieser Rabattcode ist abgelaufen' 
        },
        { status: 400 }
      )
    }

    // Check if discount is not yet valid
    if (discount.validFrom && new Date() < discount.validFrom) {
      return NextResponse.json(
        { 
          valid: false,
          error: 'Dieser Rabattcode ist noch nicht gültig' 
        },
        { status: 400 }
      )
    }

    // Note: User-specific usage limits are not implemented in the current schema
    // The discount model only tracks total usage count, not per-user usage

    // Check global usage limits
    if (discount.maxUses && discount.usedCount >= discount.maxUses) {
      return NextResponse.json(
        { 
          valid: false,
          error: 'Dieser Rabattcode hat sein Nutzungslimit erreicht' 
        },
        { status: 400 }
      )
    }

    // Check minimum order amount
    if (discount.minAmount && orderAmount && orderAmount < discount.minAmount) {
      return NextResponse.json(
        { 
          valid: false,
          error: `Minimum order amount of €${discount.minAmount.toFixed(2)} required` 
        },
        { status: 400 }
      )
    }

    // SECURITY FIX: Validate discount value limits
    if (discount.type === 'PERCENTAGE' && discount.value > 100) {
      return NextResponse.json(
        { 
          valid: false,
          error: 'Ungültige Rabattkonfiguration' 
        },
        { status: 400 }
      )
    }

    if (discount.type === 'FIXED_AMOUNT' && discount.value < 0) {
      return NextResponse.json(
        { 
          valid: false,
          error: 'Ungültige Rabattkonfiguration' 
        },
        { status: 400 }
      )
    }

    // Calculate discount amount
    let discountAmount = 0
    if (discount.type === 'PERCENTAGE') {
      discountAmount = (orderAmount || 0) * (discount.value / 100)
      // Apply maximum discount limit if set
      if (discount.maxDiscount && discountAmount > discount.maxDiscount) {
        discountAmount = discount.maxDiscount
      }
    } else if (discount.type === 'FIXED_AMOUNT') {
      discountAmount = discount.value
      // Don't exceed order amount
      if (orderAmount && discountAmount > orderAmount) {
        discountAmount = orderAmount
      }
    }

    return NextResponse.json({
      valid: true,
      discount: {
        id: discount.id,
        code: discount.code,
        type: discount.type,
        value: discount.value,
        description: discount.description,
        discountAmount: Math.round(discountAmount * 100) / 100 // Round to 2 decimal places
      }
    })

  } catch (error) {
    console.error('Validate discount error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}