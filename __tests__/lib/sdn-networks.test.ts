import { SDNNetworkService } from '@/lib/sdn-networks';
import { prisma } from '@/lib/prisma';

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  prisma: {
    sDNNetwork: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn()
    },
    iPv4Assignment: {
      count: jest.fn()
    },
    vXLANConfig: {
      count: jest.fn()
    }
  }
}));

describe('SDNNetworkService', () => {
  let service: SDNNetworkService;
  let mockPrisma: any;

  beforeEach(() => {
    service = new SDNNetworkService();
    mockPrisma = prisma as any;
    jest.clearAllMocks();
  });

  describe('createSDNNetwork', () => {
    it('should create SDN network successfully', async () => {
      const config = {
        name: 'Test SDN Network',
        datacenter: 'NYC-01',
        vlan: 100,
        subnet: '10.0.0.0/24',
        gateway: '10.0.0.1',
        bridge: 'vmbr100',
        mtu: 1500
      };

      mockPrisma.sDNNetwork.findFirst.mockResolvedValue(null);
      mockPrisma.sDNNetwork.create.mockResolvedValue({ id: 'sdn-1' });

      const result = await service.createSDNNetwork('user-1', 'Test Network', 'NYC-01', config);

      expect(mockPrisma.sDNNetwork.create).toHaveBeenCalledWith({
        data: {
          name: 'Test Network',
          userId: 'user-1',
          datacenter: 'NYC-01',
          networkConfig: JSON.stringify(config),
          isActive: true
        }
      });
    });

    it('should throw error when network name already exists', async () => {
      const config = {
        name: 'Test SDN Network',
        datacenter: 'NYC-01',
        vlan: 100
      };

      mockPrisma.sDNNetwork.findFirst.mockResolvedValue({ id: 'existing-sdn' });

      await expect(
        service.createSDNNetwork('user-1', 'Test Network', 'NYC-01', config)
      ).rejects.toThrow('SDN network name already exists in this datacenter');
    });

    it('should throw error for invalid VLAN ID', async () => {
      const config = {
        name: 'Test SDN Network',
        datacenter: 'NYC-01',
        vlan: 5000 // Invalid VLAN ID
      };

      await expect(
        service.createSDNNetwork('user-1', 'Test Network', 'NYC-01', config)
      ).rejects.toThrow('VLAN ID must be between 1 and 4094');
    });

    it('should throw error for invalid subnet format', async () => {
      const config = {
        name: 'Test SDN Network',
        datacenter: 'NYC-01',
        subnet: 'invalid-subnet'
      };

      await expect(
        service.createSDNNetwork('user-1', 'Test Network', 'NYC-01', config)
      ).rejects.toThrow('Invalid subnet format (use CIDR notation)');
    });

    it('should throw error for invalid gateway IP', async () => {
      const config = {
        name: 'Test SDN Network',
        datacenter: 'NYC-01',
        gateway: 'invalid-gateway'
      };

      await expect(
        service.createSDNNetwork('user-1', 'Test Network', 'NYC-01', config)
      ).rejects.toThrow('Invalid gateway IP format');
    });

    it('should throw error for invalid MTU', async () => {
      const config = {
        name: 'Test SDN Network',
        datacenter: 'NYC-01',
        mtu: 50 // Invalid MTU
      };

      await expect(
        service.createSDNNetwork('user-1', 'Test Network', 'NYC-01', config)
      ).rejects.toThrow('MTU must be between 68 and 9000');
    });
  });

  describe('updateSDNNetwork', () => {
    it('should update SDN network successfully', async () => {
      const existingNetwork = {
        id: 'sdn-1',
        name: 'Test Network',
        datacenter: 'NYC-01',
        userId: 'user-1',
        isActive: true
      };

      const updates = {
        name: 'Updated Network',
        config: {
          name: 'Updated Network',
          datacenter: 'NYC-01',
          vlan: 200,
          subnet: '10.0.1.0/24'
        }
      };

      mockPrisma.sDNNetwork.findFirst.mockResolvedValue(existingNetwork);
      mockPrisma.sDNNetwork.findFirst.mockResolvedValueOnce(existingNetwork).mockResolvedValueOnce(null); // No name conflict
      mockPrisma.sDNNetwork.update.mockResolvedValue({ id: 'sdn-1' });

      const result = await service.updateSDNNetwork('sdn-1', 'user-1', updates);

      expect(mockPrisma.sDNNetwork.update).toHaveBeenCalledWith({
        where: { id: 'sdn-1' },
        data: {
          name: 'Updated Network',
          networkConfig: JSON.stringify(updates.config)
        }
      });
    });

    it('should throw error when network not found', async () => {
      mockPrisma.sDNNetwork.findFirst.mockResolvedValue(null);

      await expect(
        service.updateSDNNetwork('invalid-sdn', 'user-1', { name: 'Updated' })
      ).rejects.toThrow('SDN network not found or access denied');
    });

    it('should throw error when name already exists', async () => {
      const existingNetwork = {
        id: 'sdn-1',
        name: 'Test Network',
        datacenter: 'NYC-01',
        userId: 'user-1',
        isActive: true
      };

      mockPrisma.sDNNetwork.findFirst.mockResolvedValue(existingNetwork);
      mockPrisma.sDNNetwork.findFirst.mockResolvedValueOnce(existingNetwork).mockResolvedValueOnce({ id: 'conflicting-sdn' });

      await expect(
        service.updateSDNNetwork('sdn-1', 'user-1', { name: 'Existing Name' })
      ).rejects.toThrow('SDN network name already exists in this datacenter');
    });
  });

  describe('deleteSDNNetwork', () => {
    it('should delete SDN network successfully', async () => {
      const existingNetwork = {
        id: 'sdn-1',
        userId: 'user-1',
        isActive: true
      };

      mockPrisma.sDNNetwork.findFirst.mockResolvedValue(existingNetwork);
      mockPrisma.sDNNetwork.update.mockResolvedValue({});

      const result = await service.deleteSDNNetwork('sdn-1', 'user-1');

      expect(result).toBe(true);
      expect(mockPrisma.sDNNetwork.update).toHaveBeenCalledWith({
        where: { id: 'sdn-1' },
        data: { isActive: false }
      });
    });

    it('should throw error when network not found', async () => {
      mockPrisma.sDNNetwork.findFirst.mockResolvedValue(null);

      await expect(
        service.deleteSDNNetwork('invalid-sdn', 'user-1')
      ).rejects.toThrow('SDN network not found or access denied');
    });
  });

  describe('getUserSDNNetworks', () => {
    it('should get SDN networks for user', async () => {
      const mockNetworks = [
        {
          id: 'sdn-1',
          name: 'Test Network',
          datacenter: 'NYC-01',
          networkConfig: '{"vlan": 100}',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      mockPrisma.sDNNetwork.findMany.mockResolvedValue(mockNetworks);

      const result = await service.getUserSDNNetworks('user-1');

      expect(result).toHaveLength(1);
      expect(result[0].networkConfig).toEqual({ vlan: 100 });
    });
  });

  describe('getSDNNetworksByDatacenter', () => {
    it('should get SDN networks by datacenter', async () => {
      const mockNetworks = [
        {
          id: 'sdn-1',
          name: 'Test Network',
          datacenter: 'NYC-01',
          networkConfig: '{"vlan": 100}',
          user: { username: 'user1' }
        }
      ];

      mockPrisma.sDNNetwork.findMany.mockResolvedValue(mockNetworks);

      const result = await service.getSDNNetworksByDatacenter('NYC-01');

      expect(result).toHaveLength(1);
      expect(result[0].networkConfig).toEqual({ vlan: 100 });
    });
  });

  describe('getSDNNetworkById', () => {
    it('should get SDN network by ID', async () => {
      const mockNetwork = {
        id: 'sdn-1',
        name: 'Test Network',
        datacenter: 'NYC-01',
        networkConfig: '{"vlan": 100}',
        user: { username: 'user1' }
      };

      mockPrisma.sDNNetwork.findUnique.mockResolvedValue(mockNetwork);

      const result = await service.getSDNNetworkById('sdn-1');

      expect(result).toEqual({
        ...mockNetwork,
        networkConfig: { vlan: 100 }
      });
    });

    it('should return null when network not found', async () => {
      mockPrisma.sDNNetwork.findUnique.mockResolvedValue(null);

      const result = await service.getSDNNetworkById('invalid-sdn');

      expect(result).toBeNull();
    });
  });

  describe('createSDNNetworkTemplate', () => {
    it('should create SDN network template', async () => {
      const config = {
        name: 'Test Template',
        datacenter: 'NYC-01',
        vlan: 100,
        subnet: '10.0.0.0/24',
        gateway: '10.0.0.1'
      };

      mockPrisma.sDNNetwork.create.mockResolvedValue({ id: 'template-1' });

      const result = await service.createSDNNetworkTemplate(
        'user-1',
        'Test Template',
        'Template description',
        config,
        true
      );

      expect(mockPrisma.sDNNetwork.create).toHaveBeenCalledWith({
        data: {
          name: 'template_Test Template',
          userId: 'user-1',
          datacenter: 'template',
          networkConfig: expect.stringContaining('"vlan":100'),
          isActive: true
        }
      });
    });
  });

  describe('getSDNNetworkTemplates', () => {
    it('should get SDN network templates', async () => {
      const mockTemplates = [
        {
          id: 'template-1',
          name: 'template_Test Template',
          networkConfig: '{"vlan": 100, "_template": true, "_description": "Test", "_isPublic": true}',
          user: { username: 'user1' },
          createdAt: new Date()
        }
      ];

      mockPrisma.sDNNetwork.findMany.mockResolvedValue(mockTemplates);

      const result = await service.getSDNNetworkTemplates('user-1');

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: 'template-1',
        name: 'Test Template',
        description: 'Test',
        config: { vlan: 100 },
        isPublic: true,
        createdBy: 'user1',
        createdAt: expect.any(Date)
      });
    });
  });

  describe('cloneSDNNetworkFromTemplate', () => {
    it('should clone SDN network from template', async () => {
      const mockTemplate = {
        id: 'template-1',
        networkConfig: '{"vlan": 100, "subnet": "10.0.0.0/24", "_template": true}'
      };

      mockPrisma.sDNNetwork.findUnique.mockResolvedValue(mockTemplate);
      mockPrisma.sDNNetwork.create.mockResolvedValue({ id: 'sdn-1' });

      const result = await service.cloneSDNNetworkFromTemplate(
        'user-1',
        'template-1',
        'Cloned Network',
        'NYC-01',
        { vlan: 200 }
      );

      expect(mockPrisma.sDNNetwork.create).toHaveBeenCalledWith({
        data: {
          name: 'Cloned Network',
          userId: 'user-1',
          datacenter: 'NYC-01',
          networkConfig: JSON.stringify({
            vlan: 200,
            subnet: '10.0.0.0/24'
          }),
          isActive: true
        }
      });
    });

    it('should throw error when template not found', async () => {
      mockPrisma.sDNNetwork.findUnique.mockResolvedValue(null);

      await expect(
        service.cloneSDNNetworkFromTemplate('user-1', 'invalid-template', 'Network', 'NYC-01')
      ).rejects.toThrow('Template not found');
    });
  });

  describe('generateDefaultConfig', () => {
    it('should generate default SDN network configuration', () => {
      const config = service.generateDefaultConfig('NYC-01');

      expect(config.datacenter).toBe('NYC-01');
      expect(config.vlan).toBe(100);
      expect(config.subnet).toBe('10.0.0.0/24');
      expect(config.gateway).toBe('10.0.0.1');
      expect(config.bridge).toBe('vmbr100');
      expect(config.mtu).toBe(1500);
      expect(config.dhcp?.enabled).toBe(true);
      expect(config.firewall?.enabled).toBe(true);
      expect(config.qos?.enabled).toBe(false);
    });
  });

  describe('getSDNNetworkStats', () => {
    it('should get SDN network statistics', async () => {
      const mockNetwork = {
        id: 'sdn-1',
        name: 'Test Network',
        datacenter: 'NYC-01',
        networkConfig: '{"vlan": 100}',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockPrisma.sDNNetwork.findUnique.mockResolvedValue(mockNetwork);
      mockPrisma.iPv4Assignment.count.mockResolvedValue(5);
      mockPrisma.vXLANConfig.count.mockResolvedValue(2);

      const result = await service.getSDNNetworkStats('sdn-1');

      expect(result).toEqual({
        networkId: 'sdn-1',
        name: 'Test Network',
        datacenter: 'NYC-01',
        assignments: 5,
        vxlanConfigs: 2,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date)
      });
    });

    it('should throw error when network not found', async () => {
      mockPrisma.sDNNetwork.findUnique.mockResolvedValue(null);

      await expect(
        service.getSDNNetworkStats('invalid-sdn')
      ).rejects.toThrow('SDN network not found');
    });
  });
});
