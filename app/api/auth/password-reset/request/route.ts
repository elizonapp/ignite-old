import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateToken } from '@/lib/auth'
import { emailService } from '@/lib/email'

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      )
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email }
    })

    // Always return success to prevent email enumeration
    if (user) {
      // Generate a password reset token
      const resetToken = generateToken({ 
        userId: user.id, 
        type: 'password_reset',
        expires: Date.now() + 3600000 // 1 hour
      })

      // Store the reset token in the database
      if (prisma.passwordResetToken?.create) {
        await prisma.passwordResetToken.create({
          data: {
            token: resetToken,
            userId: user.id,
            expiresAt: new Date(Date.now() + 3600000) // 1 hour
          }
        })
      }

      // Generate reset link
      const resetLink = `${process.env.NEXT_PUBLIC_APP_URL}/cp/account/password-reset/${resetToken}`
      
      try {
        // Send password reset email
        await emailService.sendPasswordResetEmail({
          email: user.email,
          resetLink,
          userName: user.firstName || user.username || undefined
        })
      } catch (emailError) {
        console.error('Failed to send password reset email:', emailError)
        // Continue with success response to prevent email enumeration
      }
    }

    return NextResponse.json({
      message: 'If an account with that email exists, we have sent a password reset link.'
    })

  } catch (error) {
    console.error('Password reset request error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}