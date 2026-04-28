import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    if (!prisma) {
      return NextResponse.json(
        { error: 'Database connection not available' },
        { status: 500 }
      )
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    // Validate pagination parameters
    if (page < 1 || limit < 1 || limit > 1000) {
      return NextResponse.json(
        { error: 'Ungültige Pagination-Parameter' },
        { status: 400 }
      )
    }

    // Get total count for pagination info
    const totalCount = await prisma.transaction.count({
      where: { userId: user.id }
    })

    // Get paginated transactions
    const transactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      skip: skip,
      take: limit
    })

    const totalPages = Math.ceil(totalCount / limit)

    return NextResponse.json({ 
      transactions,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    })
  } catch (error) {
    console.error('Get transactions error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { amount, description } = await request.json()

    // Input validation
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { error: 'Valid positive amount is required' },
        { status: 400 }
      )
    }

    if (amount > 10000) {
      return NextResponse.json(
        { error: 'Amount exceeds maximum limit of €10,000' },
        { status: 400 }
      )
    }

    if (!prisma) {
      return NextResponse.json(
        { error: 'Database connection not available' },
        { status: 500 }
      )
    }

    // Sanitize description
    const sanitizedDescription = description ? 
      description.trim().substring(0, 255) : 'Account top-up'

    // Use a transaction to ensure consistency
    const result = await prisma.$transaction(async (tx: any) => {
      // Create deposit transaction
      const transaction = await tx.transaction.create({
        data: {
          userId: user.id,
          type: 'DEPOSIT',
          amount: amount,
          description: sanitizedDescription,
          status: 'COMPLETED'
        }
      })

      // Update user balance (atomic update)
      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          balance: {
            increment: amount
          }
        }
      })

      return { transaction, newBalance: updatedUser.balance }
    })

    return NextResponse.json({
      message: 'Balance added successfully',
      transaction: result.transaction,
      newBalance: result.newBalance
    })
  } catch (error) {
    console.error('Add funds error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})