import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

// PUT /api/affiliate/codes/[codeId] - Update affiliate code (admin only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ codeId: string }> }
) {
  const { codeId } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
  try {
    // Only admins can update affiliate codes
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Zugriff verweigert' },
        { status: 403 }
      )
    }

    const {
      singleTimePercentage,
      recurringPercentage,
      description,
      isActive,
      maxUses,
      productCategories
    } = await request.json()

    // Validate percentages
    if (singleTimePercentage && (singleTimePercentage < 1 || singleTimePercentage > 75)) {
      return NextResponse.json(
        { error: 'Single time percentage must be between 1 and 75' },
        { status: 400 }
      )
    }

    if (recurringPercentage && (recurringPercentage < 1 || recurringPercentage > 75)) {
      return NextResponse.json(
        { error: 'Recurring percentage must be between 1 and 75' },
        { status: 400 }
      )
    }

    // Check if affiliate code exists
    const existingCode = await prisma.affiliateCode.findUnique({
      where: { id: codeId }
    })

    if (!existingCode) {
      return NextResponse.json(
        { error: 'Affiliate code not found' },
        { status: 404 }
      )
    }

    const affiliateCode = await prisma.affiliateCode.update({
      where: { id: codeId },
      data: {
        ...(singleTimePercentage !== undefined && { singleTimePercentage }),
        ...(recurringPercentage !== undefined && { recurringPercentage }),
        ...(description !== undefined && { description }),
        ...(isActive !== undefined && { isActive }),
        ...(maxUses !== undefined && { maxUses }),
        ...(productCategories !== undefined && { 
          productCategories: productCategories ? JSON.stringify(productCategories) : null 
        })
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
      success: true,
      message: 'Affiliate code updated successfully',
      affiliateCode
    })

  } catch (error) {
    console.error('Update affiliate code error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
  })(request)
}