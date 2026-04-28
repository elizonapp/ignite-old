import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

export const GET = withAuth(async (request: NextRequest, user: any) => {
  // Check admin permissions
  if (user.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Zugriff verweigert' },
      { status: 403 }
    )
  }

  try {
    const services = await prisma.service.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            username: true
          }
        },
        product: {
          select: {
            id: true,
            name: true,
            type: true,
            category: true,
            basePrice: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ services })
  } catch (error) {
    console.error('Get admin services error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})