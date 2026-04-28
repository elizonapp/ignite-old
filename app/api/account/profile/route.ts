import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { hashPassword } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Remove password hash from response
    if (user && 'passwordHash' in user) {
      const { passwordHash: _, ...userProfile } = user
      return NextResponse.json({ user: userProfile })
    }
    return NextResponse.json({ user })
  } catch (error) {
    console.error('Get profile error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

export const PUT = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { firstName, lastName, email, currentPassword, newPassword } = await request.json()

    const updateData: any = {}

    // Update basic profile fields
    if (firstName !== undefined) updateData.firstName = firstName
    if (lastName !== undefined) updateData.lastName = lastName
    if (email !== undefined) updateData.email = email

    // Handle password change
    if (newPassword && currentPassword) {
      const { verifyPassword } = await import('@/lib/auth')
      const isValidPassword = await verifyPassword(currentPassword, user.passwordHash)
      
      if (!isValidPassword) {
        return NextResponse.json(
          { error: 'Current password is incorrect' },
          { status: 400 }
        )
      }

      updateData.passwordHash = await hashPassword(newPassword)
      updateData.lastPasswordChange = new Date()
    }

    if (!prisma) {
      return NextResponse.json(
        { error: 'Database connection error' },
        { status: 500 }
      )
    }
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: updateData
    })

    // Remove password hash from response
    if (updatedUser && 'passwordHash' in updatedUser) {
      const { passwordHash: _, ...userProfile } = updatedUser
      return NextResponse.json({
        message: 'Profile updated successfully',
        user: userProfile
      })
    }

    return NextResponse.json({
      message: 'Profile updated successfully',
      user: updatedUser
    })
  } catch (error) {
    console.error('Update profile error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})