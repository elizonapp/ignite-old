import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { getVerificationStatistics, updateVerificationStatus } from '@/lib/verification-limits'

// GET /api/admin/verification - Get verification statistics and pending verifications
export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const accountType = searchParams.get('accountType')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: any = {}
    if (status) where.verificationStatus = status
    if (accountType) where.accountType = accountType

    const [users, statistics, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          verificationDocuments: {
            orderBy: { uploadedAt: 'desc' }
          },
          businessDetails: true,
          _count: {
            select: {
              verificationDocuments: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit
      }),
      getVerificationStatistics(),
      prisma.user.count({ where })
    ])

    return NextResponse.json({
      users,
      statistics,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Get verification data error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})
