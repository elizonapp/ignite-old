import { NextRequest, NextResponse } from 'next/server'
import { verifyPassword, createSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email }
    })

    // Debug logging
    console.log('[LOGIN DEBUG] User lookup:', {
      email,
      userFound: !!user,
      isActive: user?.isActive,
      isEmailVerified: user?.isEmailVerified,
      passwordHashLength: user?.passwordHash?.length,
      receivedPasswordLength: password.length
    })

    if (!user) {
      console.log('[LOGIN DEBUG] User not found')
      return NextResponse.json(
        { error: 'Ungültige Anmeldedaten' },
        { status: 401 }
      )
    }

    if (!user.isActive) {
      console.log('[LOGIN DEBUG] User not active - email verification required')
      return NextResponse.json(
        { error: 'Bitte verifizieren Sie zuerst Ihre E-Mail-Adresse. Überprüfen Sie Ihr Postfach.' },
        { status: 401 }
      )
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, user.passwordHash)
    console.log('[LOGIN DEBUG] Password verification:', {
      isValid: isValidPassword,
      receivedHash: password.substring(0, 10) + '...',
      storedHash: user.passwordHash.substring(0, 10) + '...'
    })

    if (!isValidPassword) {
      console.log('[LOGIN DEBUG] Password verification failed')
      return NextResponse.json(
        { error: 'Ungültige Anmeldedaten' },
        { status: 401 }
      )
    }

    // Create session
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent')
    const session = await createSession(user.id, ipAddress, userAgent || undefined)

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() }
    })

    // Set session cookie
    const response = NextResponse.json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        balance: user.balance
      }
    })

    response.cookies.set('session_token', session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 // 7 days
    })

    return response
  } catch (error) {
    console.error('Login error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}