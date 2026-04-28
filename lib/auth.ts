import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { NextRequest } from 'next/server'
import { prisma } from './prisma'

/**
 * Hash password using BCrypt
 * 
 * IMPORTANT: The password parameter is expected to be a SHA-256 hash from the client,
 * not a plaintext password. This implements double-hashing for enhanced privacy:
 * 
 * 1. Client: SHA-256(plaintext) → hash sent to server
 * 2. Server: BCrypt(SHA-256 hash) → stored in database
 * 
 * This ensures the server never sees the original plaintext password.
 */
export async function hashPassword(password: string): Promise<string> {
  // Password here is already SHA-256 hashed by the client
  return bcrypt.hash(password, 12)
}

/**
 * Verify password using BCrypt
 * 
 * The password parameter is expected to be a SHA-256 hash from the client.
 * This compares it against the BCrypt hash stored in the database.
 */
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  // Password here is already SHA-256 hashed by the client
  return bcrypt.compare(password, hashedPassword)
}

export function generateToken(payload: object): string {
  return jwt.sign(payload, process.env.JWT_SECRET!, { expiresIn: '7d' })
}

export function verifyToken(token: string): string | jwt.JwtPayload | null {
  try {
    return jwt.verify(token, process.env.JWT_SECRET!)
  } catch {
    return null
  }
}

export async function getUserFromSession(request: NextRequest) {
  const token = request.cookies.get('session_token')?.value
  
  if (!token) {
    return null
  }

  try {
    const session = await prisma.session.findUnique({
      where: { token },
      include: { user: true }
    })

    if (!session || session.expiresAt < new Date()) {
      return null
    }

    // Since we're using a mock, we need to handle the user properly
    if ('user' in session && session.user) {
      return session.user
    }

    return null
  } catch {
    return null
  }
}

export async function createSession(userId: string, ipAddress?: string, userAgent?: string) {
  const token = generateToken({ userId })
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

  return prisma.session.create({
    data: {
      userId,
      token,
      expiresAt,
      ipAddress,
      userAgent
    }
  })
}

export async function deleteSession(token: string) {
  return prisma.session.delete({
    where: { token }
  })
}

export async function getSession(request: NextRequest) {
  const token = request.cookies.get('session_token')?.value
  
  if (!token) {
    return null
  }

  try {
    const session = await prisma.session.findUnique({
      where: { token },
      include: { user: true }
    })

    if (!session || session.expiresAt < new Date()) {
      return null
    }

    return session
  } catch {
    return null
  }
}

export async function verifySession(request: NextRequest) {
  const session = await getSession(request)
  
  if (!session || !session.user) {
    return null
  }

  return {
    userId: session.userId,
    user: session.user,
    session: session
  }
}

/**
 * Auth function for testing compatibility
 * Returns the session object (same as getSession)
 */
export async function auth(request: NextRequest) {
  return getSession(request)
}