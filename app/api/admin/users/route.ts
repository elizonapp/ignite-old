import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role')
    
    // Build where clause based on role filter
    const whereClause: any = {}
    if (role) {
      const roles = role.split(',')
      if (roles.length === 1) {
        whereClause.role = roles[0]
      } else {
        whereClause.role = { in: roles }
      }
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        balance: true,
        isActive: true,
        isEmailVerified: true,
        createdAt: true,
        lastLogin: true
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ users })
  } catch (error) {
    console.error('Get users error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

export const PUT = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { userId, isActive, role, balance } = await request.json()

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    const updateData: any = {}
    if (isActive !== undefined) updateData.isActive = isActive
    if (role !== undefined) updateData.role = role
    if (balance !== undefined) updateData.balance = balance

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        balance: true,
        isActive: true,
        isEmailVerified: true,
        createdAt: true,
        lastLogin: true
      }
    })

    return NextResponse.json({
      message: 'User updated successfully',
      user: updatedUser
    })
  } catch (error) {
    console.error('Update user error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})