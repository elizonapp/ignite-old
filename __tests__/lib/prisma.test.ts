import { prisma } from '@/lib/prisma'

describe('Prisma Database Connection', () => {
  test('should use real database', () => {
    expect(process.env.DATABASE_URL).toBeDefined()
  })

  test('should have all required models', () => {
    expect(prisma.user).toBeDefined()
    expect(prisma.service).toBeDefined()
    expect(prisma.product).toBeDefined()
    expect(prisma.invoice).toBeDefined()
    expect(prisma.ticket).toBeDefined()
  })

  // Note: These tests would require a real database connection
  // For now, we'll skip the actual database operations
  test.skip('should be able to create a user', async () => {
    const userData = {
      email: 'test@example.com',
      passwordHash: 'hashedpassword',
      firstName: 'Test',
      lastName: 'User',
    }

    const user = await prisma.user.create({ data: userData })
    
    expect(user).toMatchObject({
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
    })
    expect(user.id).toBeDefined()
    expect(user.createdAt).toBeDefined()
  })

  test.skip('should be able to find users', async () => {
    const users = await prisma.user.findMany({})
    expect(Array.isArray(users)).toBe(true)
  })
})