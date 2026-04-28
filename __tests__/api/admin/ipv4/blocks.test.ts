import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/admin/ipv4/blocks/route';
import { getSession } from '@/lib/auth';

// Mock auth
jest.mock('@/lib/auth', () => ({
  getSession: jest.fn()
}));

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  prisma: {
    iPv4Block: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn()
    }
  }
}));

describe('/api/admin/ipv4/blocks', () => {
  let mockGetSession: jest.MockedFunction<typeof getSession>;
  let mockPrisma: any;

  beforeEach(() => {
    mockGetSession = getSession as jest.MockedFunction<typeof getSession>;
    mockPrisma = require('@/lib/prisma').prisma;
    jest.clearAllMocks();
  });

  describe('GET', () => {
    it('should return IPv4 blocks for admin user', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'admin-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'admin-1',
          email: 'admin@example.com',
          username: 'admin',
          passwordHash: 'hash',
          firstName: 'Admin',
          lastName: 'User',
          role: 'ADMIN' as const,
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
          verificationStatus: 'VERIFIED' as const,
          verificationLimit: 10000
        }
      };

      const mockBlocks = [
        {
          id: 'block-1',
          name: 'Production Network',
          network: '192.168.1.0/24',
          gateway: '192.168.1.1',
          subnetMask: '255.255.255.0',
          allocationType: 'SUBNET',
          datacenter: 'NYC-01',
          isActive: true,
          assignments: [],
          reservations: [],
          vxlanConfigs: [],
          _count: { assignments: 5, reservations: 2 }
        }
      ];

      mockGetSession.mockResolvedValue(mockSession);
      mockPrisma.iPv4Block.findMany.mockResolvedValue(mockBlocks);

      const request = new NextRequest('http://localhost:3000/api/admin/ipv4/blocks');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.blocks).toEqual(mockBlocks);
    });

    it('should filter blocks by datacenter', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'admin-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'admin-1',
          email: 'admin@example.com',
          username: 'admin',
          passwordHash: 'hash',
          firstName: 'Admin',
          lastName: 'User',
          role: 'ADMIN' as const,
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
          verificationStatus: 'VERIFIED' as const,
          verificationLimit: 10000
        }
      };

      mockGetSession.mockResolvedValue(mockSession);
      mockPrisma.iPv4Block.findMany.mockResolvedValue([]);

      const request = new NextRequest('http://localhost:3000/api/admin/ipv4/blocks?datacenter=NYC-01');
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(mockPrisma.iPv4Block.findMany).toHaveBeenCalledWith({
        where: { datacenter: 'NYC-01' },
        include: expect.any(Object),
        orderBy: { createdAt: 'desc' }
      });
    });

    it('should filter blocks by active status', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'admin-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'admin-1',
          email: 'admin@example.com',
          username: 'admin',
          passwordHash: 'hash',
          firstName: 'Admin',
          lastName: 'User',
          role: 'ADMIN' as const,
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
          verificationStatus: 'VERIFIED' as const,
          verificationLimit: 10000
        }
      };

      mockGetSession.mockResolvedValue(mockSession);
      mockPrisma.iPv4Block.findMany.mockResolvedValue([]);

      const request = new NextRequest('http://localhost:3000/api/admin/ipv4/blocks?isActive=true');
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(mockPrisma.iPv4Block.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        include: expect.any(Object),
        orderBy: { createdAt: 'desc' }
      });
    });

    it('should return 401 for unauthorized user', async () => {
      mockGetSession.mockResolvedValue(null);

      const request = new NextRequest('http://localhost:3000/api/admin/ipv4/blocks');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
    });

    it('should return 401 for non-admin user', async () => {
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

      const request = new NextRequest('http://localhost:3000/api/admin/ipv4/blocks');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
    });

    it('should handle database errors', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'admin-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'admin-1',
          email: 'admin@example.com',
          username: 'admin',
          passwordHash: 'hash',
          firstName: 'Admin',
          lastName: 'User',
          role: 'ADMIN' as const,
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
          verificationStatus: 'VERIFIED' as const,
          verificationLimit: 10000
        }
      };

      mockGetSession.mockResolvedValue(mockSession);
      mockPrisma.iPv4Block.findMany.mockRejectedValue(new Error('Database error'));

      const request = new NextRequest('http://localhost:3000/api/admin/ipv4/blocks');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe('Internal server error');
    });
  });

  describe('POST', () => {
    it('should create IPv4 block successfully', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'admin-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'admin-1',
          email: 'admin@example.com',
          username: 'admin',
          passwordHash: 'hash',
          firstName: 'Admin',
          lastName: 'User',
          role: 'ADMIN' as const,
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
          verificationStatus: 'VERIFIED' as const,
          verificationLimit: 10000
        }
      };

      const blockData = {
        name: 'Test Network',
        network: '192.168.1.0/24',
        gateway: '192.168.1.1',
        subnetMask: '255.255.255.0',
        allocationType: 'SUBNET',
        datacenter: 'NYC-01'
      };

      const createdAt = new Date();
      const updatedAt = new Date();
      const mockCreatedBlock = {
        id: 'block-1',
        ...blockData,
        isActive: true,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString()
      };

      mockGetSession.mockResolvedValue(mockSession);
      mockPrisma.iPv4Block.findFirst.mockResolvedValue(null);
      mockPrisma.iPv4Block.create.mockResolvedValue({
        ...mockCreatedBlock,
        createdAt,
        updatedAt
      });

      const request = new NextRequest('http://localhost:3000/api/admin/ipv4/blocks', {
        method: 'POST',
        body: JSON.stringify(blockData),
        headers: { 'Content-Type': 'application/json' }
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      // Dates are serialized to ISO strings in JSON responses
      expect(data.block.id).toBe(mockCreatedBlock.id);
      expect(data.block.name).toBe(mockCreatedBlock.name);
      expect(data.block.network).toBe(mockCreatedBlock.network);
      expect(new Date(data.block.createdAt).toISOString()).toBe(mockCreatedBlock.createdAt);
      expect(new Date(data.block.updatedAt).toISOString()).toBe(mockCreatedBlock.updatedAt);
    });

    it('should return 400 when network already exists', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'admin-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'admin-1',
          email: 'admin@example.com',
          username: 'admin',
          passwordHash: 'hash',
          firstName: 'Admin',
          lastName: 'User',
          role: 'ADMIN' as const,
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
          verificationStatus: 'VERIFIED' as const,
          verificationLimit: 10000
        }
      };

      const blockData = {
        name: 'Test Network',
        network: '192.168.1.0/24',
        gateway: '192.168.1.1',
        subnetMask: '255.255.255.0',
        allocationType: 'SUBNET',
        datacenter: 'NYC-01'
      };

      mockGetSession.mockResolvedValue(mockSession);
      mockPrisma.iPv4Block.findFirst.mockResolvedValue({ id: 'existing-block' });

      const request = new NextRequest('http://localhost:3000/api/admin/ipv4/blocks', {
        method: 'POST',
        body: JSON.stringify(blockData),
        headers: { 'Content-Type': 'application/json' }
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Network already exists');
    });

    it('should return 400 for invalid data', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'admin-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'admin-1',
          email: 'admin@example.com',
          username: 'admin',
          passwordHash: 'hash',
          firstName: 'Admin',
          lastName: 'User',
          role: 'ADMIN' as const,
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
          verificationStatus: 'VERIFIED' as const,
          verificationLimit: 10000
        }
      };

      const invalidData = {
        name: 'Test Network',
        network: 'invalid-network', // Invalid CIDR
        gateway: '192.168.1.1',
        subnetMask: '255.255.255.0',
        allocationType: 'SUBNET',
        datacenter: 'NYC-01'
      };

      mockGetSession.mockResolvedValue(mockSession);

      const request = new NextRequest('http://localhost:3000/api/admin/ipv4/blocks', {
        method: 'POST',
        body: JSON.stringify(invalidData),
        headers: { 'Content-Type': 'application/json' }
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Validation error');
      expect(data.details).toBeDefined();
    });

    it('should return 401 for unauthorized user', async () => {
      mockGetSession.mockResolvedValue(null);

      const blockData = {
        name: 'Test Network',
        network: '192.168.1.0/24',
        gateway: '192.168.1.1',
        subnetMask: '255.255.255.0',
        allocationType: 'SUBNET',
        datacenter: 'NYC-01'
      };

      const request = new NextRequest('http://localhost:3000/api/admin/ipv4/blocks', {
        method: 'POST',
        body: JSON.stringify(blockData),
        headers: { 'Content-Type': 'application/json' }
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
    });

    it('should handle database errors', async () => {
      const mockSession = {
        id: 'session-1',
        userId: 'admin-1',
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date(),
        ipAddress: null,
        userAgent: null,
        user: {
          id: 'admin-1',
          email: 'admin@example.com',
          username: 'admin',
          passwordHash: 'hash',
          firstName: 'Admin',
          lastName: 'User',
          role: 'ADMIN' as const,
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
          verificationStatus: 'VERIFIED' as const,
          verificationLimit: 10000
        }
      };

      const blockData = {
        name: 'Test Network',
        network: '192.168.1.0/24',
        gateway: '192.168.1.1',
        subnetMask: '255.255.255.0',
        allocationType: 'SUBNET',
        datacenter: 'NYC-01'
      };

      mockGetSession.mockResolvedValue(mockSession);
      mockPrisma.iPv4Block.findFirst.mockResolvedValue(null);
      mockPrisma.iPv4Block.create.mockRejectedValue(new Error('Database error'));

      const request = new NextRequest('http://localhost:3000/api/admin/ipv4/blocks', {
        method: 'POST',
        body: JSON.stringify(blockData),
        headers: { 'Content-Type': 'application/json' }
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe('Internal server error');
    });
  });
});
