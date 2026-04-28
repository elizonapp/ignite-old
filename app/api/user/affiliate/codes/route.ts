import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

// GET /api/user/affiliate/codes - Get user's own affiliate codes
export const GET = withAuth(async (_: NextRequest, user: any) => {
  try {
    const affiliateCodes = await prisma.affiliateCode.findMany({
      where: {
        userId: user.id
      },
      include: {
        earnings: true,
        codeUsages: {
          include: {
            user: {
              select: {
                email: true,
                firstName: true,
                lastName: true
              }
            }
          }
        },
        _count: {
          select: {
            earnings: true,
            codeUsages: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json({
      success: true,
      affiliateCodes
    })

  } catch (error) {
    console.error('Get user affiliate codes error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// Users cannot create affiliate codes directly - they must request them
// This endpoint is read-only for users