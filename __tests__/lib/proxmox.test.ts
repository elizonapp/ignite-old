import { ProxmoxService } from '@/lib/proxmox'

// Mock environment variables for testing
const originalEnv = process.env

// Mock Prisma client
jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      update: jest.fn()
    }
  }
}))

beforeEach(() => {
  jest.resetModules()
  jest.clearAllMocks()
  process.env = {
    ...originalEnv,
    PROXMOX_DATACENTERS: 'dc1|https://test-pve.example.com:8006|PVEAPIToken=test@realm!tokenid=test-token|PVEVMUser|9001|9002|Germany,Frankfurt|test-pve.example.com'
  }
})

afterEach(() => {
  process.env = originalEnv
})

describe('ProxmoxService', () => {
  describe('getDatacenters', () => {
    it('should parse datacenter configuration correctly', () => {
      const service = new ProxmoxService()
      const datacenters = service.getDatacenters()
      
      expect(datacenters).toHaveLength(1)
      expect(datacenters[0]).toEqual({
        id: 'dc1',
        url: 'https://test-pve.example.com:8006',
        apiToken: 'PVEAPIToken=test@realm!tokenid=test-token',
        userRole: 'PVEVMUser',
        vmTemplate: '9001',
        lxcTemplate: '9002',
        location: 'Germany,Frankfurt',
        pingIp: 'test-pve.example.com'
      })
    })

    it('should return empty array when no datacenters configured', () => {
      process.env.PROXMOX_DATACENTERS = ''
      
      const service = new ProxmoxService()
      const datacenters = service.getDatacenters()
      
      expect(datacenters).toHaveLength(0)
    })
  })

  describe('getDatacenter', () => {
    it('should return datacenter by ID', () => {
      const service = new ProxmoxService()
      const datacenter = service.getDatacenter('dc1')
      
      expect(datacenter).toBeDefined()
      expect(datacenter?.id).toBe('dc1')
      expect(datacenter?.location).toBe('Germany,Frankfurt')
    })

    it('should return undefined for non-existent datacenter', () => {
      const service = new ProxmoxService()
      const datacenter = service.getDatacenter('non-existent')
      
      expect(datacenter).toBeUndefined()
    })
  })

  describe('getNextVMID', () => {
    it('should return a number in customer range on API failure', async () => {
      // Mock fetch to simulate API failure
      global.fetch = jest.fn().mockRejectedValue(new Error('API Error'))
      
      const service = new ProxmoxService()
      const vmid = await service.getNextVMID('dc1')
      
      expect(vmid).toBeGreaterThanOrEqual(10000)
      expect(vmid).toBeLessThanOrEqual(19999)
      expect(typeof vmid).toBe('number')
    })
  })

  describe('Configuration parsing', () => {
    it('should handle multiple datacenters', () => {
      process.env.PROXMOX_DATACENTERS = 'dc1|https://pve1.example.com:8006|token1|role1|9001|9002|Location1|ip1;dc2|https://pve2.example.com:8006|token2|role2|9003|9004|Location2|ip2'
      
      const service = new ProxmoxService()
      const datacenters = service.getDatacenters()
      
      expect(datacenters).toHaveLength(2)
      expect(datacenters[0].id).toBe('dc1')
      expect(datacenters[1].id).toBe('dc2')
    })

    it('should skip invalid datacenter configurations', () => {
      process.env.PROXMOX_DATACENTERS = 'invalid|config;dc1|https://pve.example.com:8006|token|role|9001|9002|Location|ip'
      
      const service = new ProxmoxService()
      const datacenters = service.getDatacenters()
      
      expect(datacenters).toHaveLength(1)
      expect(datacenters[0].id).toBe('dc1')
    })
  })

  describe('getOrCreateDedicatedProxmoxUser', () => {
    it('should create new Proxmox user when none exists', async () => {
      // Mock Prisma responses
      const { prisma } = await import('@/lib/prisma')
      jest.mocked(prisma.user.findUnique).mockResolvedValue({
        proxmoxUsername: null
      } as any)
      jest.mocked(prisma.user.update).mockResolvedValue({
        id: 'test-user-id',
        proxmoxUsername: 'user_test-use'
      } as any)

      // Mock successful API responses
      global.fetch = jest.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ data: [] }) // No existing users
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ data: 'user created' }) // Create user
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ data: 'acl updated' }) // Update ACL
        })

      const service = new ProxmoxService()
      const credentials = await service.getOrCreateDedicatedProxmoxUser(
        'test-user-id', 
        'test@example.com',
        'Test',
        'User'
      )

      expect(credentials.username).toBe('user_test-use')
      expect(credentials.password).toBeDefined()
      expect(credentials.password.length).toBeGreaterThan(0)
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'test-user-id' },
        data: { proxmoxUsername: 'user_test-use' }
      })
    })

    it('should return existing Proxmox user when one exists', async () => {
      // Mock Prisma responses
      const { prisma } = await import('@/lib/prisma')
      jest.mocked(prisma.user.findUnique).mockResolvedValue({
        proxmoxUsername: 'existing_user'
      } as any)

      // Mock successful API response for password update
      global.fetch = jest.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ data: 'password updated' })
        })

      const service = new ProxmoxService()
      const credentials = await service.getOrCreateDedicatedProxmoxUser(
        'test-user-id', 
        'test@example.com'
      )

      expect(credentials.username).toBe('existing_user')
      expect(credentials.password).toBeDefined()
      expect(prisma.user.update).not.toHaveBeenCalled() // Should not create new user
    })

    it('should throw error when user not found', async () => {
      // Mock Prisma responses
      const { prisma } = await import('@/lib/prisma')
      jest.mocked(prisma.user.findUnique).mockResolvedValue(null)

      const service = new ProxmoxService()
      
      await expect(
        service.getOrCreateDedicatedProxmoxUser('non-existent-id', 'test@example.com')
      ).rejects.toThrow('Panel user non-existent-id not found')
    })
  })
})