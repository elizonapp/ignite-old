import { MACBindingService } from '@/lib/mac-binding';
import { prisma } from '@/lib/prisma';

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  prisma: {
    mACBinding: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn()
    },
    iPv4Assignment: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn()
    }
  }
}));

describe('MACBindingService', () => {
  let service: MACBindingService;
  let mockPrisma: any;

  beforeEach(() => {
    service = new MACBindingService();
    mockPrisma = prisma as any;
    jest.clearAllMocks();
  });

  describe('createMACBinding', () => {
    it('should create MAC binding successfully', async () => {
      const config = {
        macAddress: '00:11:22:33:44:55',
        ipAddress: '192.168.1.10',
        assignmentId: 'assignment-1',
        isActive: true
      };

      const mockAssignment = {
        id: 'assignment-1',
        ipAddress: '192.168.1.10',
        isActive: true,
        ipv4Block: { id: 'block-1' },
        service: { name: 'vm-1' },
        user: { username: 'user1' }
      };

      mockPrisma.mACBinding.findFirst.mockResolvedValue(null);
      mockPrisma.iPv4Assignment.findUnique.mockResolvedValue(mockAssignment);
      mockPrisma.mACBinding.create.mockResolvedValue({ id: 'binding-1' });
      mockPrisma.iPv4Assignment.update.mockResolvedValue({});

      const result = await service.createMACBinding(config);

      expect(mockPrisma.mACBinding.create).toHaveBeenCalledWith({
        data: {
          macAddress: '00:11:22:33:44:55',
          ipv4AssignmentId: 'assignment-1',
          isActive: true
        },
        include: expect.any(Object)
      });

      expect(mockPrisma.iPv4Assignment.update).toHaveBeenCalledWith({
        where: { id: 'assignment-1' },
        data: { macAddress: '00:11:22:33:44:55' }
      });
    });

    it('should throw error for invalid MAC address format', async () => {
      const config = {
        macAddress: 'invalid-mac',
        ipAddress: '192.168.1.10',
        assignmentId: 'assignment-1',
        isActive: true
      };

      await expect(service.createMACBinding(config)).rejects.toThrow('Invalid MAC address format');
    });

    it('should throw error when MAC address already bound', async () => {
      const config = {
        macAddress: '00:11:22:33:44:55',
        ipAddress: '192.168.1.10',
        assignmentId: 'assignment-1',
        isActive: true
      };

      mockPrisma.mACBinding.findFirst.mockResolvedValue({ id: 'existing-binding' });

      await expect(service.createMACBinding(config)).rejects.toThrow('MAC address is already bound to another IP');
    });

    it('should throw error when assignment not found', async () => {
      const config = {
        macAddress: '00:11:22:33:44:55',
        ipAddress: '192.168.1.10',
        assignmentId: 'invalid-assignment',
        isActive: true
      };

      mockPrisma.mACBinding.findFirst.mockResolvedValue(null);
      mockPrisma.iPv4Assignment.findUnique.mockResolvedValue(null);

      await expect(service.createMACBinding(config)).rejects.toThrow('Invalid or inactive IPv4 assignment');
    });

    it('should throw error when IP address does not match', async () => {
      const config = {
        macAddress: '00:11:22:33:44:55',
        ipAddress: '192.168.1.10',
        assignmentId: 'assignment-1',
        isActive: true
      };

      const mockAssignment = {
        id: 'assignment-1',
        ipAddress: '192.168.1.20', // Different IP
        isActive: true
      };

      mockPrisma.mACBinding.findFirst.mockResolvedValue(null);
      mockPrisma.iPv4Assignment.findUnique.mockResolvedValue(mockAssignment);

      await expect(service.createMACBinding(config)).rejects.toThrow('IP address does not match the assignment');
    });
  });

  describe('updateMACBinding', () => {
    it('should update MAC binding successfully', async () => {
      const existingBinding = {
        id: 'binding-1',
        macAddress: '00:11:22:33:44:55',
        ipv4AssignmentId: 'assignment-1',
        ipv4Assignment: { ipAddress: '192.168.1.10' }
      };

      mockPrisma.mACBinding.findUnique.mockResolvedValue(existingBinding);
      mockPrisma.mACBinding.findFirst.mockResolvedValue(null);
      mockPrisma.mACBinding.update.mockResolvedValue({ id: 'binding-1' });

      const result = await service.updateMACBinding('binding-1', {
        macAddress: '00:11:22:33:44:66',
        isActive: true
      });

      expect(mockPrisma.mACBinding.update).toHaveBeenCalledWith({
        where: { id: 'binding-1' },
        data: {
          macAddress: '00:11:22:33:44:66',
          isActive: true
        },
        include: expect.any(Object)
      });
    });

    it('should throw error when binding not found', async () => {
      mockPrisma.mACBinding.findUnique.mockResolvedValue(null);

      await expect(
        service.updateMACBinding('invalid-binding', { macAddress: '00:11:22:33:44:66' })
      ).rejects.toThrow('MAC binding not found');
    });

    it('should throw error when new MAC address already bound', async () => {
      const existingBinding = {
        id: 'binding-1',
        macAddress: '00:11:22:33:44:55',
        ipv4AssignmentId: 'assignment-1'
      };

      mockPrisma.mACBinding.findUnique.mockResolvedValue(existingBinding);
      mockPrisma.mACBinding.findFirst.mockResolvedValue({ id: 'conflicting-binding' });

      await expect(
        service.updateMACBinding('binding-1', { macAddress: '00:11:22:33:44:66' })
      ).rejects.toThrow('MAC address is already bound to another IP');
    });
  });

  describe('removeMACBinding', () => {
    it('should remove MAC binding successfully', async () => {
      const binding = {
        id: 'binding-1',
        ipv4AssignmentId: 'assignment-1'
      };

      mockPrisma.mACBinding.findUnique.mockResolvedValue(binding);
      mockPrisma.mACBinding.update.mockResolvedValue({});
      mockPrisma.iPv4Assignment.update.mockResolvedValue({});

      const result = await service.removeMACBinding('binding-1');

      expect(result).toBe(true);
      expect(mockPrisma.mACBinding.update).toHaveBeenCalledWith({
        where: { id: 'binding-1' },
        data: { isActive: false }
      });

      expect(mockPrisma.iPv4Assignment.update).toHaveBeenCalledWith({
        where: { id: 'assignment-1' },
        data: { macAddress: null }
      });
    });

    it('should throw error when binding not found', async () => {
      mockPrisma.mACBinding.findUnique.mockResolvedValue(null);

      await expect(service.removeMACBinding('invalid-binding')).rejects.toThrow('MAC binding not found');
    });
  });

  describe('getMACBindingByMAC', () => {
    it('should get MAC binding by MAC address', async () => {
      const mockBinding = {
        id: 'binding-1',
        macAddress: '00:11:22:33:44:55',
        ipv4Assignment: {
          ipAddress: '192.168.1.10',
          service: { name: 'vm-1' },
          user: { username: 'user1' }
        }
      };

      mockPrisma.mACBinding.findFirst.mockResolvedValue(mockBinding);

      const result = await service.getMACBindingByMAC('00:11:22:33:44:55');

      expect(result).toEqual(mockBinding);
      expect(mockPrisma.mACBinding.findFirst).toHaveBeenCalledWith({
        where: {
          macAddress: '00:11:22:33:44:55',
          isActive: true
        },
        include: expect.any(Object)
      });
    });

    it('should return null when no binding found', async () => {
      mockPrisma.mACBinding.findFirst.mockResolvedValue(null);

      const result = await service.getMACBindingByMAC('00:11:22:33:44:55');

      expect(result).toBeNull();
    });
  });

  describe('getMACBindingByIP', () => {
    it('should get MAC binding by IP address', async () => {
      const mockBinding = {
        id: 'binding-1',
        macAddress: '00:11:22:33:44:55',
        ipv4Assignment: {
          ipAddress: '192.168.1.10',
          service: { name: 'vm-1' },
          user: { username: 'user1' }
        }
      };

      mockPrisma.mACBinding.findFirst.mockResolvedValue(mockBinding);

      const result = await service.getMACBindingByIP('192.168.1.10');

      expect(result).toEqual(mockBinding);
    });
  });

  describe('getUserMACBindings', () => {
    it('should get MAC bindings for user', async () => {
      const mockBindings = [
        {
          id: 'binding-1',
          macAddress: '00:11:22:33:44:55',
          ipv4Assignment: {
            ipAddress: '192.168.1.10',
            service: { name: 'vm-1' }
          }
        }
      ];

      mockPrisma.mACBinding.findMany.mockResolvedValue(mockBindings);

      const result = await service.getUserMACBindings('user-1');

      expect(result).toEqual(mockBindings);
      expect(mockPrisma.mACBinding.findMany).toHaveBeenCalledWith({
        where: {
          ipv4Assignment: {
            userId: 'user-1',
            isActive: true
          },
          isActive: true
        },
        include: expect.any(Object),
        orderBy: { createdAt: 'desc' }
      });
    });
  });

  describe('validateMACAddress', () => {
    it('should validate correct MAC address formats', () => {
      expect(service.validateMACAddress('00:11:22:33:44:55')).toBe(true);
      expect(service.validateMACAddress('00-11-22-33-44-55')).toBe(true);
      expect(service.validateMACAddress('00:11:22:33:44:AA')).toBe(true);
      expect(service.validateMACAddress('00:11:22:33:44:aa')).toBe(true);
    });

    it('should reject invalid MAC address formats', () => {
      expect(service.validateMACAddress('00:11:22:33:44')).toBe(false);
      expect(service.validateMACAddress('00:11:22:33:44:55:66')).toBe(false);
      expect(service.validateMACAddress('invalid-mac')).toBe(false);
      expect(service.validateMACAddress('00:11:22:33:44:GG')).toBe(false);
    });
  });

  describe('normalizeMACAddress', () => {
    it('should normalize MAC address to lowercase with colons', () => {
      expect(service.normalizeMACAddress('00:11:22:33:44:55')).toBe('00:11:22:33:44:55');
      expect(service.normalizeMACAddress('00-11-22-33-44-55')).toBe('00:11:22:33:44:55');
      expect(service.normalizeMACAddress('00:11:22:33:44:AA')).toBe('00:11:22:33:44:aa');
    });
  });

  describe('generateRandomMACAddress', () => {
    it('should generate valid MAC address format', () => {
      const mac = service.generateRandomMACAddress();
      expect(service.validateMACAddress(mac)).toBe(true);
      expect(mac).toMatch(/^[0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2}$/);
    });
  });

  describe('isValidMACRange', () => {
    it('should validate MAC address ranges', () => {
      expect(service.isValidMACRange('00:11:22:33:44:55')).toBe(true);
      expect(service.isValidMACRange('02:11:22:33:44:55')).toBe(true);
    });

    it('should reject multicast addresses', () => {
      expect(service.isValidMACRange('01:11:22:33:44:55')).toBe(false);
      expect(service.isValidMACRange('03:11:22:33:44:55')).toBe(false);
    });

    it('should reject broadcast addresses', () => {
      expect(service.isValidMACRange('ff:ff:ff:ff:ff:ff')).toBe(false);
    });
  });
});
