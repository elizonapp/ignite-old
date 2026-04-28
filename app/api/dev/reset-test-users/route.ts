import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  // Only allow in development
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({
      error: 'This endpoint is only available in development mode'
    }, { status: 403 })
  }

  try {
    
    const { hashPassword } = await import('@/lib/auth')
    const crypto = await import('crypto')
    
    // Helper function to hash password with SHA-256 (simulating client-side hashing)
    const hashPasswordClient = (password: string): string => {
      return crypto.createHash('sha256').update(password).digest('hex')
    }

    // Delete existing test users
    const testEmails = ['admin@elizon.com', 'user@example.com', 'admin@test.de', 'support@test.de', 'user1@test.de', 'user2@test.de', 'user3@test.de', 'user4@test.de', 'user5@test.de']
    
    // Delete sessions first (foreign key constraint)
    await prisma.session.deleteMany({
      where: {
        user: {
          email: {
            in: testEmails
          }
        }
      }
    })
    
    // Delete users
    await prisma.user.deleteMany({
      where: {
        email: {
          in: testEmails
        }
      }
    })

    // Create admin user with correct double-hashed password
    const adminPasswordClientHash = hashPasswordClient('admin123')
    const adminPassword = await hashPassword(adminPasswordClientHash)
    const admin = await prisma.user.create({
      data: {
        email: 'admin@test.de',
        passwordHash: adminPassword,
        firstName: 'Admin',
        lastName: 'Test',
        role: 'ADMIN',
        balance: 10000,
        isActive: true,
        isEmailVerified: true,
        accountType: 'BUSINESS',
        verificationStatus: 'VERIFIED',
        verificationLimit: 50000.00,
      }
    })

    // Create support user
    const supportPassword = await hashPassword(hashPasswordClient('support123'))
    const support = await prisma.user.create({
      data: {
        email: 'support@test.de',
        passwordHash: supportPassword,
        firstName: 'Support',
        lastName: 'Agent',
        role: 'SUPPORT',
        balance: 0,
        isActive: true,
        isEmailVerified: true,
        accountType: 'PERSONAL',
        verificationStatus: 'VERIFIED',
        verificationLimit: 250.00,
      }
    })

    // Create test users
    const testPasswordClientHash = hashPasswordClient('test123')
    const testPassword = await hashPassword(testPasswordClientHash)
    
    const user1 = await prisma.user.create({
      data: {
        email: 'user1@test.de',
        passwordHash: testPassword,
        firstName: 'Test',
        lastName: 'User 1',
        role: 'USER',
        balance: 500,
        isActive: true,
        isEmailVerified: true,
        accountType: 'PERSONAL',
        verificationStatus: 'PENDING',
        verificationLimit: 250.00,
      }
    })

    const user2 = await prisma.user.create({
      data: {
        email: 'user2@test.de',
        passwordHash: testPassword,
        firstName: 'Test',
        lastName: 'User 2',
        role: 'USER',
        balance: 1000,
        isActive: true,
        isEmailVerified: true,
        accountType: 'BUSINESS',
        verificationStatus: 'VERIFIED',
        verificationLimit: 1000.00,
      }
    })

    const user3 = await prisma.user.create({
      data: {
        email: 'user3@test.de',
        passwordHash: testPassword,
        firstName: 'Test',
        lastName: 'User 3',
        role: 'USER',
        balance: 250,
        isActive: true,
        isEmailVerified: true,
        accountType: 'PERSONAL',
        verificationStatus: 'UNDER_REVIEW',
        verificationLimit: 250.00,
      }
    })

    const user4 = await prisma.user.create({
      data: {
        email: 'user4@test.de',
        passwordHash: testPassword,
        firstName: 'Test',
        lastName: 'User 4',
        role: 'USER',
        balance: 100,
        isActive: true,
        isEmailVerified: true,
        accountType: 'BUSINESS',
        verificationStatus: 'REJECTED',
        verificationLimit: 250.00,
      }
    })

    const user5 = await prisma.user.create({
      data: {
        email: 'user5@test.de',
        passwordHash: testPassword,
        firstName: 'Test',
        lastName: 'User 5',
        role: 'USER',
        balance: 50,
        isActive: true,
        isEmailVerified: true,
        accountType: 'PERSONAL',
        verificationStatus: 'PENDING',
        verificationLimit: 250.00,
      }
    })

    console.log('✅ Test users reset successfully')

    return NextResponse.json({
      message: 'Test users reset successfully',
      users: [
        { email: admin.email, role: admin.role, balance: admin.balance },
        { email: support.email, role: support.role, balance: support.balance },
        { email: user1.email, role: user1.role, balance: user1.balance },
        { email: user2.email, role: user2.role, balance: user2.balance },
        { email: user3.email, role: user3.role, balance: user3.balance },
        { email: user4.email, role: user4.role, balance: user4.balance },
        { email: user5.email, role: user5.role, balance: user5.balance }
      ]
    })
  } catch (error) {
    console.error('Reset test users error:', error)
    return NextResponse.json(
      { error: 'Failed to reset test users', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}


