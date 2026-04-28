import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

// GET /api/affiliate/codes - Get user's affiliate codes or all codes (admin)
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (user.role === 'ADMIN') {
      // Admin can see all affiliate codes
      const affiliateCodes = await prisma.affiliateCode.findMany({
        where: userId ? { userId } : {},
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true
            }
          },
          earnings: true,
          codeUsages: true,
          _count: {
            select: {
              earnings: true,
              codeUsages: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      })

      return NextResponse.json({
        success: true,
        affiliateCodes
      })
    } else {
      // Regular users can only see their own codes
      const affiliateCodes = await prisma.affiliateCode.findMany({
        where: { userId: user.id },
        include: {
          earnings: true,
          codeUsages: true,
          _count: {
            select: {
              earnings: true,
              codeUsages: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      })

      return NextResponse.json({
        success: true,
        affiliateCodes
      })
    }

  } catch (error) {
    console.error('Get affiliate codes error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/affiliate/codes - Create new affiliate code (admin only)
export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Only admins can create affiliate codes directly
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Zugriff verweigert' },
        { status: 403 }
      )
    }

    const {
      code,
      description,
      singleTimePercentage,
      recurringPercentage,
      maxUses,
      productCategories,
      affiliateUserId
    } = await request.json()

    // Validate required fields
    if (!code || !singleTimePercentage || !recurringPercentage || !affiliateUserId) {
      return NextResponse.json(
        { error: 'Code, Prozentsätze und Affiliate-Benutzer sind erforderlich' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Enhanced percentage validation
    if (typeof singleTimePercentage !== 'number' || typeof recurringPercentage !== 'number' ||
        singleTimePercentage < 1 || singleTimePercentage > 75 || 
        recurringPercentage < 1 || recurringPercentage > 75) {
      return NextResponse.json(
        { error: 'Prozentsätze müssen gültige Zahlen zwischen 1 und 75 sein' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Validate and sanitize code input
    const sanitizedCode = code.toString().trim().toUpperCase().replace(/[^A-Z0-9-_]/g, '')
    if (sanitizedCode.length < 3 || sanitizedCode.length > 20) {
      return NextResponse.json(
        { error: 'Code muss 3-20 Zeichen lang sein und nur Buchstaben, Zahlen, Bindestriche und Unterstriche enthalten' },
        { status: 400 }
      )
    }

    // Check if affiliate code already exists
    const existingCode = await prisma.affiliateCode.findUnique({
      where: { code: sanitizedCode }
    })

    if (existingCode) {
      return NextResponse.json(
        { error: 'Affiliate-Code existiert bereits' },
        { status: 409 }
      )
    }

    // Check if user exists
    const affiliateUser = await prisma.user.findUnique({
      where: { id: affiliateUserId }
    })

    if (!affiliateUser) {
      return NextResponse.json(
        { error: 'Affiliate-Benutzer nicht gefunden' },
        { status: 404 }
      )
    }

    // Check if user already has an active affiliate code
    const existingUserCode = await prisma.affiliateCode.findFirst({
      where: {
        userId: affiliateUserId,
        isActive: true
      }
    })

    if (existingUserCode) {
      return NextResponse.json(
        { error: 'Benutzer hat bereits einen aktiven Affiliate-Code' },
        { status: 409 }
      )
    }

    const affiliateCode = await prisma.affiliateCode.create({
      data: {
        code: sanitizedCode,
        userId: affiliateUserId,
        description: description ? description.trim().substring(0, 500) : null,
        singleTimePercentage,
        recurringPercentage,
        maxUses: maxUses ? Math.max(1, Math.min(10000, parseInt(maxUses))) : null,
        productCategories: productCategories ? JSON.stringify(productCategories) : null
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
      message: 'Affiliate-Code erfolgreich erstellt',
      affiliateCode
    })

  } catch (error) {
    console.error('Create affiliate code error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})