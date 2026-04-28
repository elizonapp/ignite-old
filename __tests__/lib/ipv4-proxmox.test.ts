import { IPv4ProxmoxService } from '@/lib/ipv4-proxmox';
import { prisma } from '@/lib/prisma';

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  prisma: {
    iPv4Assignment: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn()
    },
    iPv4Block: {
      findUnique: jest.fn()
    },
    vXLANConfig: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    },
    sDNNetwork: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    }
  }
}));

// Mock ProxmoxService
jest.mock('@/lib/proxmox', () => ({
  ProxmoxService: jest.fn().mockImplementation(() => ({
    makeProxmoxRequest: jest.fn(),
    getDatacenter: jest.fn(),
    getDatacenters: jest.fn()
  }))
}));

describe('IPv4ProxmoxService', () => {
  let service: IPv4ProxmoxService;
  let mockPrisma: any;

  beforeEach(() => {
    service = new IPv4ProxmoxService();
    mockPrisma = prisma as any;
    jest.clearAllMocks();
  });

  describe('generateCloudInitNetworkConfig', () => {
    it('should generate valid cloud-init network configuration', () => {
      const config = {
        ipAddress: '192.168.1.10',
        subnetMask: '255.255.255.0',
        gateway: '192.168.1.1',
        dnsServers: ['8.8.8.8', '1.1.1.1'],
        hostname: 'test-vm',
        macAddress: '00:11:22:33:44:55'
      };

      const result = service.generateCloudInitNetworkConfig(config);
      const parsed = JSON.parse(result);

      expect(parsed.version).toBe(2);
      expect(parsed.ethernets.eth0.addresses).toContain('192.168.1.10/24');
      expect(parsed.ethernets.eth0.gateway4).toBe('192.168.1.1');
      expect(parsed.ethernets.eth0.nameservers.addresses).toEqual(['8.8.8.8', '1.1.1.1']);
      expect(parsed.ethernets.eth0.match.macaddress).toBe('00:11:22:33:44:55');
    });

    it('should generate configuration without MAC address when not provided', () => {
      const config = {
        ipAddress: '192.168.1.10',
        subnetMask: '255.255.255.0',
        gateway: '192.168.1.1'
      };

      const result = service.generateCloudInitNetworkConfig(config);
      const parsed = JSON.parse(result);

      expect(parsed.ethernets.eth0.addresses).toContain('192.168.1.10/24');
      expect(parsed.ethernets.eth0.match).toBeUndefined();
    });
  });

  describe('generateCloudInitUserData', () => {
    it('should generate valid cloud-init user data', () => {
      const config = {
        ipAddress: '192.168.1.10',
        subnetMask: '255.255.255.0',
        gateway: '192.168.1.1',
        hostname: 'test-vm'
      };

      const result = service.generateCloudInitUserData(config);
      const parsed = JSON.parse(result);

      expect(parsed.package_update).toBe(true);
      expect(parsed.packages).toContain('curl');
      expect(parsed.hostname).toBe('test-vm');
      expect(parsed.runcmd).toContain('netplan apply');
    });
  });

  describe('applyIPv4Configuration', () => {
    it('should apply IPv4 configuration to VM successfully', async () => {
      const mockAssignment = {
        id: 'assignment-1',
        ipAddress: '192.168.1.10',
        subnetMask: '255.255.255.0',
        gateway: '192.168.1.1',
        macAddress: '00:11:22:33:44:55',
        service: { name: 'test-vm' },
        ipv4Block: { id: 'block-1' }
      };

      mockPrisma.iPv4Assignment.findUnique.mockResolvedValue(mockAssignment);

      const mockDatacenter = {
        id: 'dc-1',
        node: 'node-1'
      };
      
      // Mock the proxmoxService instance
      const proxmoxService = service as any;
      proxmoxService.proxmoxService.getDatacenter = jest.fn().mockReturnValue(mockDatacenter);
      proxmoxService.proxmoxService.makeProxmoxRequest = jest.fn()
        .mockResolvedValueOnce([{ node: 'pve', status: 'online' }]) // nodes response
        .mockResolvedValueOnce({}); // config update

      const result = await service.applyIPv4Configuration('dc-1', 100, 'assignment-1', true);

      expect(result).toBe(true);
      expect(proxmoxService.proxmoxService.makeProxmoxRequest).toHaveBeenCalled();
    });

    it('should throw error when assignment not found', async () => {
      mockPrisma.iPv4Assignment.findUnique.mockResolvedValue(null);

      await expect(
        service.applyIPv4Configuration('dc-1', 100, 'invalid-assignment', true)
      ).rejects.toThrow('IPv4 assignment invalid-assignment not found');
    });
  });

  describe('createVXLANConfiguration', () => {
    it('should create VXLAN configuration successfully', async () => {
      const mockVXLANConfig = {
        id: 'vxlan-1',
        vni: 1000,
        config: '{"mtu": 1500}',
        ipv4Block: { id: 'block-1' }
      };

      mockPrisma.vXLANConfig.findUnique.mockResolvedValue(mockVXLANConfig);

      const mockDatacenter = {
        id: 'dc-1',
        node: 'node-1'
      };

      // Mock the proxmoxService instance
      const proxmoxService = service as any;
      proxmoxService.proxmoxService.getDatacenter = jest.fn().mockReturnValue(mockDatacenter);
      proxmoxService.proxmoxService.makeProxmoxRequest = jest.fn()
        .mockResolvedValueOnce([{ node: 'pve', status: 'online' }]) // nodes response
        .mockResolvedValueOnce([]) // existing bridges
        .mockResolvedValueOnce({}) // bridge creation
        .mockResolvedValueOnce({}); // vxlan interface creation

      const result = await service.createVXLANConfiguration('dc-1', 'vxlan-1');

      expect(result).toBe(true);
      expect(proxmoxService.proxmoxService.makeProxmoxRequest).toHaveBeenCalledTimes(4); // nodes + 3 other calls
    });

    it('should throw error when VXLAN config not found', async () => {
      mockPrisma.vXLANConfig.findUnique.mockResolvedValue(null);

      await expect(
        service.createVXLANConfiguration('dc-1', 'invalid-vxlan')
      ).rejects.toThrow('VXLAN configuration invalid-vxlan not found');
    });
  });

  describe('validateIPv4Configuration', () => {
    it('should validate correct IPv4 configuration', async () => {
      const mockAssignment = {
        id: 'assignment-1',
        ipAddress: '192.168.1.10',
        subnetMask: '255.255.255.0',
        gateway: '192.168.1.1',
        macAddress: '00:11:22:33:44:55',
        service: { name: 'test-vm' },
        ipv4Block: { id: 'block-1' }
      };

      mockPrisma.iPv4Assignment.findUnique.mockResolvedValue(mockAssignment);

      const result = await service.validateIPv4Configuration('assignment-1');

      expect(result).toBe(true);
    });

    it('should return false for invalid IP address', async () => {
      const mockAssignment = {
        id: 'assignment-1',
        ipAddress: 'invalid-ip',
        subnetMask: '255.255.255.0',
        gateway: '192.168.1.1',
        service: { name: 'test-vm' },
        ipv4Block: { id: 'block-1' }
      };

      mockPrisma.iPv4Assignment.findUnique.mockResolvedValue(mockAssignment);

      const result = await service.validateIPv4Configuration('assignment-1');

      expect(result).toBe(false);
    });

    it('should return false for invalid MAC address', async () => {
      const mockAssignment = {
        id: 'assignment-1',
        ipAddress: '192.168.1.10',
        subnetMask: '255.255.255.0',
        gateway: '192.168.1.1',
        macAddress: 'invalid-mac',
        service: { name: 'test-vm' },
        ipv4Block: { id: 'block-1' }
      };

      mockPrisma.iPv4Assignment.findUnique.mockResolvedValue(mockAssignment);

      const result = await service.validateIPv4Configuration('assignment-1');

      expect(result).toBe(false);
    });
  });
});
