import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateToken } from '@/lib/auth'
import { emailService } from '@/lib/email'

// Legacy endpoint - redirect to new structure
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
    // In production, you would send an actual email here
    if (user) {
      // Generate a password reset token
      const resetToken = generateToken({ 
        userId: user.id, 
        type: 'password_reset',
        expires: Date.now() + 3600000 // 1 hour
      })

      // In a real application, you would:
      // 1. Store the reset token in the database with expiration
      // 2. Send an email with the reset link
      
      // Generate reset link
      const resetLink = `${process.env.NEXT_PUBLIC_APP_URL}/cp/password-reset/confirm?token=${resetToken}`
      
      try {
        // Send password reset email
        await emailService.sendPasswordResetEmail({
          email: user.email,
          resetLink,
          userName: user.firstName || user.username || undefined
        })
        console.log(`Password reset email sent to ${email.replace(/(.{2}).*(@.*)/, '$1***$2')}`)
      } catch (emailError) {
        console.error('Failed to send password reset email:', emailError)
        // Continue with success response to prevent email enumeration
        // In production, you might want to log this for monitoring
      }
    }

    return NextResponse.json({
      message: 'If an account with that email exists, we have sent a password reset link.'
    })

  } catch (error) {
    console.error('Password reset error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}