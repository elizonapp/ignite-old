import { NextRequest } from 'next/server';
import { GET } from '@/app/api/user/ipv4/assignments/route';
import { getSession } from '@/lib/auth';

// Mock auth
jest.mock('@/lib/auth', () => ({
  getSession: jest.fn()
}));

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  prisma: {
    iPv4Assignment: {
      findMany: jest.fn()
    }
  }
}));

describe('/api/user/ipv4/assignments', () => {
  let mockGetSession: jest.MockedFunction<typeof getSession>;
  let mockPrisma: any;

  beforeEach(() => {
    mockGetSession = getSession as jest.MockedFunction<typeof getSession>;
    mockPrisma = require('@/lib/prisma').prisma;
    jest.clearAllMocks();
  });

  describe('GET', () => {
    it('should return user IPv4 assignments', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'user-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'user-1',
          email: 'user@example.com',
          username: 'user',
          passwordHash: 'hash',
          firstName: 'User',
          lastName: 'Test',
          role: 'USER' as const,
          balance: 0,
          affiliateBalance: 0,
          isActive: true,
          isEmailVerified: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          lastLogin: null,
          lastPasswordChange: null,
          proxmoxUsername: null,
          accountType: 'PERSONAL' as const,
          verificationStatus: 'PENDING' as const,
          verificationLimit: 250
        }
      };

      const assignedAt = new Date();
      const mockAssignments = [
        {
          id: 'assignment-1',
          ipAddress: '192.168.1.10',
          subnetMask: '255.255.255.0',
          gateway: '192.168.1.1',
          macAddress: '00:11:22:33:44:55',
          isActive: true,
          assignedAt: assignedAt,
          notes: 'Production server',
          ipv4Block: {
            id: 'block-1',
            name: 'Production Network',
            network: '192.168.1.0/24',
            datacenter: 'NYC-01'
          },
          service: {
            id: 'service-1',
            name: 'Web Server',
            type: 'VPS',
            status: 'ACTIVE'
          },
          macBindings: [],
          vxlanConfigs: [],
        }
      ];

      mockGetSession.mockResolvedValue(mockSession);
      mockPrisma.iPv4Assignment.findMany.mockResolvedValue(mockAssignments);

      const request = new NextRequest('http://localhost:3000/api/user/ipv4/assignments');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      // Dates are serialized to ISO strings in JSON responses
      expect(data.assignments).toHaveLength(1);
      expect(data.assignments[0].id).toBe(mockAssignments[0].id);
      expect(data.assignments[0].ipAddress).toBe(mockAssignments[0].ipAddress);
      expect(new Date(data.assignments[0].assignedAt).toISOString()).toBe(assignedAt.toISOString());
      expect(mockPrisma.iPv4Assignment.findMany).toHaveBeenCalledWith({
        where: {
          userId: 'user-1',
          isActive: true
        },
        include: expect.any(Object),
        orderBy: { assignedAt: 'desc' }
      });
    });

    it('should filter assignments by service ID', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'user-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'user-1',
          email: 'user@example.com',
          username: 'user',
          passwordHash: 'hash',
          firstName: 'User',
          lastName: 'Test',
          role: 'USER' as const,
          balance: 0,
          affiliateBalance: 0,
          isActive: true,
          isEmailVerified: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          lastLogin: null,
          lastPasswordChange: null,
          proxmoxUsername: null,
          accountType: 'PERSONAL' as const,
          verificationStatus: 'PENDING' as const,
          verificationLimit: 250
        }
      };

      mockGetSession.mockResolvedValue(mockSession);
      mockPrisma.iPv4Assignment.findMany.mockResolvedValue([]);

      const request = new NextRequest('http://localhost:3000/api/user/ipv4/assignments?serviceId=service-1');
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(mockPrisma.iPv4Assignment.findMany).toHaveBeenCalledWith({
        where: {
          userId: 'user-1',
          isActive: true,
          serviceId: 'service-1'
        },
        include: expect.any(Object),
        orderBy: { assignedAt: 'desc' }
      });
    });

    it('should return empty array when user has no assignments', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'user-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'user-1',
          email: 'user@example.com',
          username: 'user',
          passwordHash: 'hash',
          firstName: 'User',
          lastName: 'Test',
          role: 'USER' as const,
          balance: 0,
          affiliateBalance: 0,
          isActive: true,
          isEmailVerified: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          lastLogin: null,
          lastPasswordChange: null,
          proxmoxUsername: null,
          accountType: 'PERSONAL' as const,
          verificationStatus: 'PENDING' as const,
          verificationLimit: 250
        }
      };

      mockGetSession.mockResolvedValue(mockSession);
      mockPrisma.iPv4Assignment.findMany.mockResolvedValue([]);

      const request = new NextRequest('http://localhost:3000/api/user/ipv4/assignments');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.assignments).toEqual([]);
    });

    it('should return 401 for unauthorized user', async () => {
      mockGetSession.mockResolvedValue(null);

      const request = new NextRequest('http://localhost:3000/api/user/ipv4/assignments');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
    });

    it('should handle database errors', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'user-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'user-1',
          email: 'user@example.com',
          username: 'user',
          passwordHash: 'hash',
          firstName: 'User',
          lastName: 'Test',
          role: 'USER' as const,
          balance: 0,
          affiliateBalance: 0,
          isActive: true,
          isEmailVerified: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          lastLogin: null,
          lastPasswordChange: null,
          proxmoxUsername: null,
          accountType: 'PERSONAL' as const,
          verificationStatus: 'PENDING' as const,
          verificationLimit: 250
        }
      };

      mockGetSession.mockResolvedValue(mockSession);
      mockPrisma.iPv4Assignment.findMany.mockRejectedValue(new Error('Database error'));

      const request = new NextRequest('http://localhost:3000/api/user/ipv4/assignments');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe('Internal server error');
    });

    it('should include proper relationships in response', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'user-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'user-1',
          email: 'user@example.com',
          username: 'user',
          passwordHash: 'hash',
          firstName: 'User',
          lastName: 'Test',
          role: 'USER' as const,
          balance: 0,
          affiliateBalance: 0,
          isActive: true,
          isEmailVerified: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          lastLogin: null,
          lastPasswordChange: null,
          proxmoxUsername: null,
          accountType: 'PERSONAL' as const,
          verificationStatus: 'PENDING' as const,
          verificationLimit: 250
        }
      };

      const mockAssignments = [
        {
          id: 'assignment-1',
          ipAddress: '192.168.1.10',
          ipv4Block: {
            id: 'block-1',
            name: 'Production Network',
            network: '192.168.1.0/24',
            datacenter: 'NYC-01'
          },
          service: {
            id: 'service-1',
            name: 'Web Server',
            type: 'VPS',
            status: 'ACTIVE'
          },
          macBindings: [
            {
              id: 'binding-1',
              macAddress: '00:11:22:33:44:55',
              isActive: true
            }
          ],
          vxlanConfigs: [
            {
              id: 'vxlan-1',
              name: 'Production VXLAN',
              vni: 1000,
              isActive: true
            }
          ],
        }
      ];

      mockGetSession.mockResolvedValue(mockSession);
      mockPrisma.iPv4Assignment.findMany.mockResolvedValue(mockAssignments);

      const request = new NextRequest('http://localhost:3000/api/user/ipv4/assignments');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.assignments[0]).toHaveProperty('ipv4Block');
      expect(data.assignments[0]).toHaveProperty('service');
      expect(data.assignments[0]).toHaveProperty('macBindings');
      expect(data.assignments[0]).toHaveProperty('vxlanConfigs');
    });
  });
});
