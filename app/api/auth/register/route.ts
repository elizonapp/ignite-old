import { NextRequest, NextResponse } from 'next/server'
import { hashPassword, generateToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { emailService } from '@/lib/email'

export async function POST(request: NextRequest) {
  try {
    const { email, password, firstName, lastName, accountType } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    if (!accountType || !['PERSONAL', 'BUSINESS'].includes(accountType)) {
      return NextResponse.json(
        { error: 'Account type is required and must be PERSONAL or BUSINESS' },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 409 }
      )
    }

    // Hash password and create user (not activated yet)
    // Note: password is already SHA-256 hashed by client
    console.log('[REGISTER DEBUG] Received password hash length:', password.length)
    const passwordHash = await hashPassword(password)
    console.log('[REGISTER DEBUG] BCrypt hash created, length:', passwordHash.length)
    
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        lastName,
        role: 'USER',
        balance: 0,
        isActive: false, // User is not active until email is verified
        isEmailVerified: false,
        accountType: accountType,
        verificationStatus: 'PENDING',
        verificationLimit: 250.0 // Default limit for unverified accounts
      }
    })
    
    console.log('[REGISTER DEBUG] User created:', {
      id: user.id,
      email: user.email,
      isActive: user.isActive,
      passwordHashStored: passwordHash.substring(0, 10) + '...'
    })

    // Generate email verification token
    const verificationToken = generateToken({ 
      userId: user.id, 
      type: 'email_verification' 
    })
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

    // Store verification token in database
    await prisma.emailVerificationToken.create({
      data: {
        token: verificationToken,
        userId: user.id,
        expiresAt
      }
    })

    // Send verification email
    const verificationLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/cp/verify-email?token=${verificationToken}`
    
    try {
      await emailService.sendEmailVerificationEmail({
        email: user.email,
        verificationLink,
        userName: user.firstName || undefined
      })
      console.log(`Verification email sent to ${user.email}`)
      console.log(`Verification link: ${verificationLink}`)
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError)
      // Don't fail the registration if email fails, just log it
      console.log(`Manual verification link: ${verificationLink}`)
    }

    return NextResponse.json({
      message: 'Registration successful. Please check your email to verify your account.',
      requiresVerification: true
    })
  } catch (error) {
    console.error('Registration error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}