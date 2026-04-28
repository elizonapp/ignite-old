import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, createSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json()

    if (!token) {
      return NextResponse.json(
        { error: 'Verification token is required' },
        { status: 400 }
      )
    }

    // Verify the token
    const payload = verifyToken(token)
    if (!payload || typeof payload === 'string') {
      return NextResponse.json(
        { error: 'Invalid or expired verification token' },
        { status: 400 }
      )
    }

    // Check if it's an email verification token
    if (typeof payload === 'object' && payload.type !== 'email_verification') {
      return NextResponse.json(
        { error: 'Invalid token type' },
        { status: 400 }
      )
    }

    // Check if token exists in database and hasn't been used
    const verificationToken = await prisma.emailVerificationToken.findUnique({
      where: { token },
      include: { user: true }
    })

    if (!verificationToken || verificationToken.expiresAt < new Date() || verificationToken.usedAt) {
      return NextResponse.json(
        { error: 'Invalid or expired verification token' },
        { status: 400 }
      )
    }

    // Update user to verify email and activate account
    await prisma.$transaction([
      prisma.user.update({
        where: { id: verificationToken.userId },
        data: { 
          isEmailVerified: true,
          isActive: true
        }
      }),
      prisma.emailVerificationToken.update({
        where: { token },
        data: { usedAt: new Date() }
      })
    ])

    return NextResponse.json({
      message: 'Email verified successfully. Your account is now active.'
    })

  } catch (error) {
    console.error('Email verification error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}

// Also support GET for clickable email links
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token = searchParams.get('token')

  if (!token) {
    return NextResponse.redirect(
      new URL('/cp/login?error=missing_token', request.url)
    )
  }

  try {
    // Verify the token
    const payload = verifyToken(token)
    if (!payload || typeof payload === 'string') {
      return NextResponse.redirect(
        new URL('/cp/login?error=invalid_token', request.url)
      )
    }

    // Check if it's an email verification token
    if (typeof payload === 'object' && payload.type !== 'email_verification') {
      return NextResponse.redirect(
        new URL('/cp/login?error=invalid_token_type', request.url)
      )
    }

    // Check if token exists in database and hasn't been used
    const verificationToken = await prisma.emailVerificationToken.findUnique({
      where: { token },
      include: { user: true }
    })

    if (!verificationToken || verificationToken.expiresAt < new Date() || verificationToken.usedAt) {
      return NextResponse.redirect(
        new URL('/cp/login?error=token_expired', request.url)
      )
    }

    console.log('[EMAIL VERIFICATION] Activating user:', verificationToken.user.email)

    // Update user to verify email and activate account
    await prisma.$transaction([
      prisma.user.update({
        where: { id: verificationToken.userId },
        data: { 
          isEmailVerified: true,
          isActive: true,
          lastLogin: new Date()
        }
      }),
      prisma.emailVerificationToken.update({
        where: { token },
        data: { usedAt: new Date() }
      })
    ])

    // Create session for automatic login
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent')
    const session = await createSession(verificationToken.userId, ipAddress, userAgent || undefined)

    console.log('[EMAIL VERIFICATION] Session created, redirecting to /cp')

    // Redirect to control panel with session cookie set
    const response = NextResponse.redirect(new URL('/cp?verified=true', request.url))
    
    response.cookies.set('session_token', session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/'
    })

    return response

  } catch (error) {
    console.error('Email verification error:', error)
    // Redirect to login page with error
    return NextResponse.redirect(
      new URL('/cp/login?error=verification_failed', request.url)
    )
  }
}