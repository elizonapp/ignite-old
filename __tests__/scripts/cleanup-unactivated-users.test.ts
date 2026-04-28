/**
 * Tests for the unactivated users cleanup script
 */

// Mock PrismaClient before importing the script
const mockPrisma = {
  user: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  emailVerificationToken: {
    deleteMany: jest.fn(),
    create: jest.fn(),
    count: jest.fn(),
  },
  session: {
    deleteMany: jest.fn(),
    create: jest.fn(),
    count: jest.fn(),
  },
  $disconnect: jest.fn(),
};

// Mock the PrismaClient constructor
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => mockPrisma),
}));

// Import the cleanup script after mocking
const cleanupScript = require('../../scripts/cleanup-unactivated-users.js');

describe('Cleanup Unactivated Users', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();
  });

  describe('findUnactivatedUsers', () => {
    it('should find users with unverified emails older than 90 days', async () => {
      // Mock the database query response
      const mockUsers = [
        {
          id: 'user1',
          email: 'old-unverified@test.com',
          isEmailVerified: false,
          createdAt: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000), // 100 days ago
          services: [],
          invoices: [],
          tickets: [],
          transactions: [],
          files: [],
          _count: {
            sessions: 0,
            emailVerificationTokens: 1,
            passwordResetTokens: 0
          }
        }
      ];

      mockPrisma.user.findMany.mockResolvedValue(mockUsers);

      const result = await cleanupScript.findUnactivatedUsers();
      
      expect(result).toHaveLength(1);
      expect(result[0].email).toBe('old-unverified@test.com');
      expect(result[0].isEmailVerified).toBe(false);
      
      // Verify the query was called with correct parameters
      expect(mockPrisma.user.findMany).toHaveBeenCalledWith({
        where: {
          isEmailVerified: false,
          createdAt: {
            lt: expect.any(Date)
          }
        },
        include: {
          services: true,
          invoices: true,
          tickets: true,
          transactions: true,
          files: true,
          _count: {
            select: {
              sessions: true,
              emailVerificationTokens: true,
              passwordResetTokens: true
            }
          }
        }
      });
    });

    it('should return empty array when no unactivated users exist', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);

      const result = await cleanupScript.findUnactivatedUsers();
      expect(result).toHaveLength(0);
    });
  });

  describe('checkUserSafetyForDeletion', () => {
    it('should mark user as safe when they have no critical data', async () => {
      const user = {
        id: 'safe-user-id',
        email: 'safe-user@test.com',
        services: [],
        invoices: [],
        tickets: [],
        transactions: [],
        files: [],
        _count: {
          sessions: 0,
          emailVerificationTokens: 0,
          passwordResetTokens: 0
        }
      };

      const safety = await cleanupScript.checkUserSafetyForDeletion(user);
      
      expect(safety.safe).toBe(true);
      expect(safety.issues).toHaveLength(0);
      expect(safety.relatedData).toEqual({
        sessions: 0,
        emailVerificationTokens: 0,
        passwordResetTokens: 0
      });
    });

    it('should mark user as unsafe when they have services', async () => {
      const userWithServices = {
        id: 'test-id',
        email: 'user-with-services@test.com',
        services: [{ id: 'service1', name: 'Test Service' }],
        invoices: [],
        tickets: [],
        transactions: [],
        files: [],
        _count: {
          sessions: 0,
          emailVerificationTokens: 1,
          passwordResetTokens: 0
        }
      };

      const safety = await cleanupScript.checkUserSafetyForDeletion(userWithServices);
      
      expect(safety.safe).toBe(false);
      expect(safety.issues).toContain('1 services');
    });

    it('should mark user as unsafe when they have invoices', async () => {
      const userWithInvoices = {
        id: 'test-id',
        email: 'user-with-invoices@test.com',
        services: [],
        invoices: [{ id: 'invoice1', amount: 100 }],
        tickets: [],
        transactions: [],
        files: [],
        _count: {
          sessions: 0,
          emailVerificationTokens: 1,
          passwordResetTokens: 0
        }
      };

      const safety = await cleanupScript.checkUserSafetyForDeletion(userWithInvoices);
      
      expect(safety.safe).toBe(false);
      expect(safety.issues).toContain('1 invoices');
    });

    it('should mark user as unsafe when they have multiple types of critical data', async () => {
      const userWithMultipleData = {
        id: 'test-id',
        email: 'user-with-multiple@test.com',
        services: [{ id: 'service1' }],
        invoices: [{ id: 'invoice1' }, { id: 'invoice2' }],
        tickets: [{ id: 'ticket1' }],
        transactions: [],
        files: [],
        _count: {
          sessions: 2,
          emailVerificationTokens: 1,
          passwordResetTokens: 0
        }
      };

      const safety = await cleanupScript.checkUserSafetyForDeletion(userWithMultipleData);
      
      expect(safety.safe).toBe(false);
      expect(safety.issues).toEqual(['1 services', '2 invoices', '1 tickets']);
      expect(safety.relatedData.sessions).toBe(2);
    });
  });

  describe('deleteUser', () => {
    it('should successfully delete a user', async () => {
      const user = {
        id: 'delete-me-id',
        email: 'delete-me@test.com',
        createdAt: new Date('2023-01-01T00:00:00.000Z')
      };

      mockPrisma.user.delete.mockResolvedValue(user);

      const result = await cleanupScript.deleteUser(user);
      expect(result).toBe(true);
      expect(mockPrisma.user.delete).toHaveBeenCalledWith({
        where: { id: user.id }
      });
    });

    it('should return false when deletion fails', async () => {
      const fakeUser = {
        id: 'non-existent-id',
        email: 'fake@test.com'
      };

      mockPrisma.user.delete.mockRejectedValue(new Error('User not found'));

      const result = await cleanupScript.deleteUser(fakeUser);
      expect(result).toBe(false);
    });
  });
});