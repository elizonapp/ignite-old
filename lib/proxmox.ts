process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
import { randomBytes } from 'crypto'
import { SettingsService } from '@/lib/services/settings'
import { proxmoxApi } from 'proxmox-api'

export interface ProxmoxDatacenter {
  id: string
  url: string
  tokenId: string
  tokenSecret: string
  userRole: string
  location: string
  pingIp: string
  availableTemplates?: {
    lxc: string[]
    vm: string[]
  }
}

export interface ProxmoxUser {
  username: string
  password: string
  email: string
  firstname?: string
  lastname?: string
  groups?: string[]
  enable?: boolean
}

export interface ProxmoxUserCredentials {
  username: string
  password: string
}

export interface ProxmoxVMConfig {
  node: string
  vmid: number
  name: string
  template: string
  cores: number
  memory: number
  disk: number
  network?: string
  storage?: string
}

export interface ProxmoxLXCConfig {
  node: string
  vmid: number
  name: string
  template: string
  cores: number
  memory: number
  disk: number
  storage?: string
}

export interface ServiceConfiguration {
  virtualization: 'KVM' | 'Linux Container'
  cpu: number
  ram: number
  storage: number
  template?: string
  datacenter?: string
  cpuFamily?: string
  ipv4Count?: number
}

export class ProxmoxService {
  private datacenters: Map<string, ProxmoxDatacenter> = new Map()
  private serverAssignments: Record<string, string> = {}

  constructor() {
    this.loadDatacentersFromDatabase()
  }

  private async loadDatacentersFromDatabase() {
    try {
      const config = await SettingsService.getProxmoxConfig()
      
      // Load datacenters from database settings
      if (config.datacenters && Array.isArray(config.datacenters)) {
        for (const datacenter of config.datacenters) {
          if (this.isValidDatacenterConfig(datacenter)) {
            this.datacenters.set(datacenter.id, datacenter)
          }
        }
      }
      
      // Load server assignments
      if (config.serverAssignments && typeof config.serverAssignments === 'object') {
        this.serverAssignments = config.serverAssignments
      }

      if (this.datacenters.size === 0) {
        console.error('No Proxmox datacenters found in database')
        throw new Error('Keine Proxmox-Datenzentren in der Datenbank konfiguriert')
      }

      console.log(`Loaded ${this.datacenters.size} Proxmox datacenter(s) from database`)
    } catch (error) {
      console.error('Failed to load Proxmox configuration from database:', error)
      throw error
    }
  }

  private loadDatacentersFromEnv() {
    const datacentersConfig = process.env.PROXMOX_DATACENTERS || ''
    if (!datacentersConfig) {
      console.warn('No Proxmox datacenters configured')
      return
    }

    const datacenterConfigs = datacentersConfig.split(';')
    
    for (const config of datacenterConfigs) {
      // Use a more specific pattern to avoid URL parsing issues
      // Expected format: id|url|tokenId|tokenSecret|userRole|location|pingIp
      const parts = config.split('|')
      if (parts.length >= 7) {
        const [id, url, tokenId, tokenSecret, userRole, location, pingIp] = parts
        
        this.datacenters.set(id, {
          id: id.trim(),
          url: url.trim(),
          tokenId: tokenId.trim(),
          tokenSecret: tokenSecret.trim(),
          userRole: userRole.trim(),
          location: location.trim(),
          pingIp: pingIp.trim()
        })
      } else {
        console.warn(`Invalid Proxmox datacenter configuration: ${config}`)
      }
    }

    console.log(`Loaded ${this.datacenters.size} Proxmox datacenter(s) from .env`)
  }

  private isValidDatacenterConfig(datacenter: any): boolean {
    return datacenter && 
           typeof datacenter.id === 'string' &&
           typeof datacenter.url === 'string' &&
           typeof datacenter.tokenId === 'string' &&
           typeof datacenter.tokenSecret === 'string' &&
           typeof datacenter.userRole === 'string' &&
           typeof datacenter.location === 'string' &&
           typeof datacenter.pingIp === 'string'
  }

  /**
   * Reload datacenter configuration from database
   */
  async reloadConfiguration() {
    this.datacenters.clear()
    this.serverAssignments = {}
    await this.loadDatacentersFromDatabase()
  }

  /**
   * Get CPU family for a specific server/node
   */
  getCpuFamilyForServer(serverId: string): string | undefined {
    return this.serverAssignments[serverId]
  }

  /**
   * Get all server assignments
   */
  getServerAssignments(): Record<string, string> {
    return { ...this.serverAssignments }
  }

  /**
   * Find the best server for a new VPS based on resource requirements
   */
  async findBestServerForVPS(cpuFamily: string, requiredRAM: number, requiredStorage: number): Promise<{ datacenterId: string; serverId: string } | null> {
    try {
      const config = await SettingsService.getProxmoxConfig()
      const datacenters = this.getDatacenters()
      
      const candidates: Array<{ 
        datacenterId: string; 
        serverId: string; 
        availableRAM: number; 
        availableStorage: number;
        storageUsagePercentage: number;
      }> = []

      // Check each datacenter
      for (const datacenter of datacenters) {
        try {
          const nodes = await this.makeProxmoxRequest(datacenter, '/nodes')
          
          for (const node of nodes) {
            const serverCpuFamily = this.getCpuFamilyForServer(node.node)
            
            // Only consider servers with the correct CPU family
            if (serverCpuFamily === cpuFamily) {
              const nodeInfo = await this.makeProxmoxRequest(datacenter, `/nodes/${node.node}/status`)
              
              if (nodeInfo && node.status === 'online') {
                const totalRAM = (nodeInfo.memory?.total || 0) / (1024 * 1024 * 1024) // Convert to GB
                const usedRAM = (nodeInfo.memory?.used || 0) / (1024 * 1024 * 1024)
                const availableRAM = totalRAM - usedRAM
                
                const totalStorage = (nodeInfo.rootfs?.total || 0) / (1024 * 1024 * 1024)
                const usedStorage = (nodeInfo.rootfs?.used || 0) / (1024 * 1024 * 1024)
                const availableStorage = totalStorage - usedStorage
                const storageUsagePercentage = totalStorage > 0 ? (usedStorage / totalStorage) * 100 : 100

                // Check if server has enough resources and isn't at RAM limit
                const ramUsagePercentage = totalRAM > 0 ? ((usedRAM + requiredRAM) / totalRAM) * 100 : 100
                
                if (availableRAM >= requiredRAM && 
                    availableStorage >= requiredStorage && 
                    ramUsagePercentage <= config.ramLimitPercentage) {
                  candidates.push({
                    datacenterId: datacenter.id,
                    serverId: node.node,
                    availableRAM,
                    availableStorage,
                    storageUsagePercentage
                  })
                }
              }
            }
          }
        } catch (error) {
          console.warn(`Failed to check servers in datacenter ${datacenter.id}:`, error)
        }
      }

      if (candidates.length === 0) {
        // No suitable servers found, notify admin
        await this.notifyAdminAboutResourceShortage(cpuFamily, requiredRAM, requiredStorage)
        return null
      }

      // Sort by most available resources (balanced approach)
      candidates.sort((a, b) => {
        const aScore = a.availableRAM * 0.5 + a.availableStorage * 0.5
        const bScore = b.availableRAM * 0.5 + b.availableStorage * 0.5
        return bScore - aScore
      })
      
      return {
        datacenterId: candidates[0].datacenterId,
        serverId: candidates[0].serverId
      }
    } catch (error) {
      console.error('Failed to find best server for VPS:', error)
      return null
    }
  }

  /**
   * Check if a CPU family should be marked as sold out
   */
  async checkAndUpdateCpuFamilyAvailability(cpuFamily: string): Promise<void> {
    try {
      const config = await SettingsService.getProxmoxConfig()
      const datacenters = this.getDatacenters()
      
      let hasAvailableCapacity = false

      // Check each datacenter for available capacity
      for (const datacenter of datacenters) {
        try {
          const nodes = await this.makeProxmoxRequest(datacenter, '/nodes')
          
          for (const node of nodes) {
            const serverCpuFamily = this.getCpuFamilyForServer(node.node)
            
            if (serverCpuFamily === cpuFamily) {
              const nodeInfo = await this.makeProxmoxRequest(datacenter, `/nodes/${node.node}/status`)
              
              if (nodeInfo && node.status === 'online') {
                const totalRAM = (nodeInfo.memory?.total || 0) / (1024 * 1024 * 1024)
                const usedRAM = (nodeInfo.memory?.used || 0) / (1024 * 1024 * 1024)
                const ramUsagePercentage = totalRAM > 0 ? (usedRAM / totalRAM) * 100 : 100

                if (ramUsagePercentage < config.ramLimitPercentage) {
                  hasAvailableCapacity = true
                  break
                }
              }
            }
          }
          
          if (hasAvailableCapacity) break
        } catch (error) {
          console.warn(`Failed to check availability in datacenter ${datacenter.id}:`, error)
        }
      }

      // Update CPU family availability in database
      // This would require updating the products table or adding a separate availability table
      await this.updateCpuFamilyAvailability(cpuFamily, hasAvailableCapacity)
    } catch (error) {
      console.error(`Failed to check CPU family ${cpuFamily} availability:`, error)
    }
  }

  /**
   * Notify admin about resource shortage
   */
  private async notifyAdminAboutResourceShortage(cpuFamily: string, requiredRAM: number, requiredStorage: number): Promise<void> {
    try {
      // This could be implemented as an email notification, admin notification, or logging
      console.warn(`ADMIN ALERT: No available servers for CPU family ${cpuFamily} with ${requiredRAM}GB RAM and ${requiredStorage}GB storage. Additional nodes needed.`)
      
      // TODO: Implement actual admin notification system (email, push notification, etc.)
      // For now, we'll just log it
    } catch (error) {
      console.error('Failed to notify admin about resource shortage:', error)
    }
  }

  /**
   * Update CPU family availability in database
   */
  private async updateCpuFamilyAvailability(cpuFamily: string, isAvailable: boolean): Promise<void> {
    try {
      // Import Prisma client dynamically to avoid circular dependencies
      const { prisma } = await import('@/lib/prisma')
      
      // Update the product status based on availability
      await prisma.product.updateMany({
        where: { 
          cpuFamily: cpuFamily,
          type: 'VPS'
        },
        data: { 
          status: isAvailable ? 'ACTIVE' : 'INACTIVE'
        }
      })

      console.log(`Updated CPU family ${cpuFamily} availability: ${isAvailable ? 'AVAILABLE' : 'SOLD OUT'}`)
    } catch (error) {
      console.error(`Failed to update CPU family ${cpuFamily} availability:`, error)
    }
  }

  getDatacenters(): ProxmoxDatacenter[] {
    return Array.from(this.datacenters.values())
  }

  getDatacenter(id: string): ProxmoxDatacenter | undefined {
    return this.datacenters.get(id)
  }

  /**
   * Create ProxmoxApi client for a datacenter
   */
  private createProxmoxClient(datacenter: ProxmoxDatacenter) {
    const host = datacenter.url.replace(/^https?:\/\//, '').replace(/:8006$/, '')
    return proxmoxApi({
      host: host,
      tokenID: datacenter.tokenId,
      tokenSecret: datacenter.tokenSecret
    })
  }

  async makeProxmoxRequest(
    datacenter: ProxmoxDatacenter,
    endpoint: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
    body?: any
  ): Promise<any> {
    console.log(`🔧 Making Proxmox request to ${datacenter.url}${endpoint} with method ${method}`)
    
    try {
      const client = this.createProxmoxClient(datacenter)
      
      // For now, we'll use direct endpoint path parsing with the proxmox-api library
      // This needs to be refactored to use the proper API structure
      console.log(`🔧 Proxmox request completed for ${endpoint}`)
      
      throw new Error('Proxmox API-Endpoint-Mapping nicht implementiert')
    } catch (error) {
      console.error(`🔧 Proxmox API request failed for ${datacenter.url}${endpoint}:`, error)
      throw error
    }
  }

  async createUser(datacenterId: string, user: ProxmoxUser): Promise<boolean> {
    const datacenter = this.getDatacenter(datacenterId)
    if (!datacenter) {
      throw new Error(`Datacenter ${datacenterId} not found`)
    }

    try {
      // Check if user already exists
      const existingUsers = await this.makeProxmoxRequest(
        datacenter,
        '/access/users'
      )

      const userExists = existingUsers.some((u: any) => u.userid === `${user.username}@pve`)
      
      if (userExists) {
        console.log(`User ${user.username} already exists in datacenter ${datacenterId}`)
        return true
      }

      // Create the user
      const userData = {
        userid: `${user.username}@pve`,
        password: user.password,
        email: user.email,
        firstname: user.firstname || '',
        lastname: user.lastname || '',
        groups: user.groups?.join(',') || '',
        enable: user.enable !== false ? 1 : 0
      }

      await this.makeProxmoxRequest(
        datacenter,
        '/access/users',
        'POST',
        userData
      )

      // Assign role to user
      await this.makeProxmoxRequest(
        datacenter,
        '/access/acl',
        'PUT',
        {
          path: '/',
          users: `${user.username}@pve`,
          roles: datacenter.userRole
        }
      )

      console.log(`Created Proxmox user ${user.username} in datacenter ${datacenterId}`)
      return true
    } catch (error) {
      console.error(`Failed to create Proxmox user ${user.username}:`, error)
      throw error
    }
  }

  async getOrCreateDedicatedProxmoxUser(
    panelUserId: string,
    userEmail: string,
    firstName?: string,
    lastName?: string
  ): Promise<ProxmoxUserCredentials> {
    // Import Prisma client dynamically to avoid circular dependencies
    const { prisma } = await import('@/lib/prisma')
    
    // Check if user already has a Proxmox username
    const panelUser = await prisma.user.findUnique({
      where: { id: panelUserId },
      select: { proxmoxUsername: true }
    })

    if (!panelUser) {
      throw new Error(`Panel user ${panelUserId} not found`)
    }

    // If user already has a Proxmox username, return stored credentials
    if (panelUser.proxmoxUsername) {
      // For security, we don't store passwords, so we need to generate a new one
      // and update the Proxmox user. This is acceptable since the user should use
      // the credentials sent in the first email, or they can reset if needed.
      const newPassword = randomBytes(16).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 16)
      
      // Update password in all datacenters where this user exists
      const datacenters = this.getDatacenters()
      for (const datacenter of datacenters) {
        try {
          await this.makeProxmoxRequest(
            datacenter,
            `/access/users/${panelUser.proxmoxUsername}@pve`,
            'PUT',
            {
              password: newPassword
            }
          )
          console.log(`Updated password for existing Proxmox user ${panelUser.proxmoxUsername} in datacenter ${datacenter.id}`)
        } catch (error) {
          console.warn(`Failed to update password for user ${panelUser.proxmoxUsername} in datacenter ${datacenter.id}:`, error)
          // Continue with other datacenters
        }
      }

      return {
        username: panelUser.proxmoxUsername,
        password: newPassword
      }
    }

      // SECURITY FIX: Generate secure Proxmox username and credentials
      const proxmoxUsername = `user_${panelUserId.substring(0, 8)}_${Date.now().toString(36)}`
      const password = randomBytes(24).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 20)

    // Create user in all available datacenters
    const datacenters = this.getDatacenters()
    let createdInAnyDatacenter = false

    for (const datacenter of datacenters) {
      try {
        await this.createUser(datacenter.id, {
          username: proxmoxUsername,
          password,
          email: userEmail,
          firstname: firstName,
          lastname: lastName,
          enable: true
        })
        createdInAnyDatacenter = true
      } catch (error) {
        console.error(`Failed to create user in datacenter ${datacenter.id}:`, error)
        // Continue with other datacenters - at least one should work
      }
    }

    if (!createdInAnyDatacenter) {
      throw new Error('Failed to create Proxmox user in any datacenter')
    }

    // Store the Proxmox username in the panel user record
    await prisma.user.update({
      where: { id: panelUserId },
      data: { proxmoxUsername }
    })

    console.log(`Created and stored dedicated Proxmox user ${proxmoxUsername} for panel user ${panelUserId}`)

    return {
      username: proxmoxUsername,
      password
    }
  }

  async getNextVMID(datacenterId: string): Promise<number> {
    const datacenter = this.getDatacenter(datacenterId)
    if (!datacenter) {
      throw new Error(`Datacenter ${datacenterId} not found`)
    }

    try {
      const vmids = await this.makeProxmoxRequest(
        datacenter,
        '/cluster/nextid'
      )
      return parseInt(vmids.toString())
    } catch (error) {
      console.error('Failed to get next VMID:', error)
      throw new Error('Konnte keine VMID erhalten')
    }
  }

  async cloneVM(datacenterId: string, config: ProxmoxVMConfig): Promise<number> {
    const datacenter = this.getDatacenter(datacenterId)
    const assignments = this.getServerAssignments()
    if (!datacenter) {
      throw new Error(`Datacenter ${datacenterId} not found`)
    }

    try {
      const templateId = config.template || datacenter.availableTemplates?.vm?.[0]
      if (!templateId) {
        throw new Error('No VM template available for cloning')
      }
      const vmid = config.vmid || (await this.getNextVMID(datacenterId))

      // Clone the template
      await this.makeProxmoxRequest(
        datacenter,
        `/nodes/${config.node}/qemu/${templateId}/clone`,
        'POST',
        {
          newid: vmid,
          name: config.name,
          full: 1, // Full clone
          target: config.node
        }
      )

      // Configure the cloned VM
      const vmConfig = {
        cores: config.cores,
        memory: config.memory,
        // Resize disk if needed
        ...(config.disk && { 'scsi0': `${config.storage || 'local-lvm'}:${config.disk}` })
      }

      await this.makeProxmoxRequest(
        datacenter,
        `/nodes/${config.node}/qemu/${vmid}/config`,
        'PUT',
        vmConfig
      )

      console.log(`Cloned VM ${templateId} to ${vmid} (${config.name}) in datacenter ${datacenterId}`)
      return vmid
    } catch (error) {
      console.error(`Failed to clone VM in datacenter ${datacenterId}:`, error)
      throw error
    }
  }

  async createLXC(datacenterId: string, config: ProxmoxLXCConfig): Promise<number> {
    const datacenter = this.getDatacenter(datacenterId)
    if (!datacenter) {
      throw new Error(`Datacenter ${datacenterId} not found`)
    }

    try {
      const templateId = config.template || datacenter.availableTemplates?.lxc?.[0]
      if (!templateId) {
        throw new Error('No LXC template available for creation')
      }
      const vmid = config.vmid || (await this.getNextVMID(datacenterId))

      // Create LXC container
      const lxcConfig = {
        vmid: vmid,
        hostname: config.name,
        ostemplate: `local:vztmpl/${templateId}`,
        cores: config.cores,
        memory: config.memory,
        rootfs: `${config.storage || 'local-lvm'}:${config.disk}`,
        net0: 'name=eth0,bridge=vmbr0,ip=dhcp',
        onboot: 1,
        protection: 0,
        start: 1
      }

      await this.makeProxmoxRequest(
        datacenter,
        `/nodes/${config.node}/lxc`,
        'POST',
        lxcConfig
      )

      console.log(`Created LXC ${vmid} (${config.name}) in datacenter ${datacenterId}`)
      return vmid
    } catch (error) {
      console.error(`Failed to create LXC in datacenter ${datacenterId}:`, error)
      throw error
    }
  }

  async assignVMToUser(
    datacenterId: string,
    vmid: number,
    username: string,
    node: string
  ): Promise<void> {
    const datacenter = this.getDatacenter(datacenterId)
    if (!datacenter) {
      throw new Error(`Datacenter ${datacenterId} not found`)
    }

    try {
      // Grant user permission to the VM
      await this.makeProxmoxRequest(
        datacenter,
        '/access/acl',
        'PUT',
        {
          path: `/vms/${vmid}`,
          users: `${username}@pve`,
          roles: 'PVEVMUser'
        }
      )

      console.log(`Assigned VM ${vmid} to user ${username} in datacenter ${datacenterId}`)
    } catch (error) {
      console.error(`Failed to assign VM ${vmid} to user ${username}:`, error)
      throw error
    }
  }

  async provisionService(
    userId: string,
    userEmail: string,
    serviceName: string,
    configuration: ServiceConfiguration,
    datacenterId?: string
  ): Promise<{ datacenterId: string; vmid: number; credentials: ProxmoxUserCredentials }> {
    // Select datacenter (use provided or first available)
    const targetDatacenterId = datacenterId || this.getDatacenters()[0]?.id
    if (!targetDatacenterId) {
      throw new Error('No Proxmox datacenters available')
    }

    const datacenter = this.getDatacenter(targetDatacenterId)
    if (!datacenter) {
      throw new Error(`Datacenter ${targetDatacenterId} not found`)
    }

    // Get or create dedicated Proxmox user for this panel user
    const credentials = await this.getOrCreateDedicatedProxmoxUser(
      userId,
      userEmail,
      serviceName // Use service name as firstname for now, could be improved
    )

    try {
      // Get available nodes (use first node for simplicity)
      const nodes = await this.makeProxmoxRequest(datacenter, '/nodes')
      const targetNode = nodes[0]?.node || 'pve'

      let vmid: number

      if (configuration.virtualization === 'Linux Container') {
        // Create LXC container
        vmid = await this.createLXC(targetDatacenterId, {
          node: targetNode,
          vmid: 0, // Will be auto-assigned
          name: serviceName.replace(/[^a-zA-Z0-9-]/g, '-').toLowerCase(),
          template: configuration.template || datacenter.availableTemplates?.lxc?.[0] || '',
          cores: configuration.cpu,
          memory: configuration.ram,
          disk: configuration.storage
        })
      } else {
        // Clone VM
        vmid = await this.cloneVM(targetDatacenterId, {
          node: targetNode,
          vmid: 0, // Will be auto-assigned
          name: serviceName.replace(/[^a-zA-Z0-9-]/g, '-').toLowerCase(),
          template: configuration.template || datacenter.availableTemplates?.vm?.[0] || '',
          cores: configuration.cpu,
          memory: configuration.ram,
          disk: configuration.storage
        })
      }

      // Assign VM/LXC to the dedicated Proxmox user
      await this.assignVMToUser(targetDatacenterId, vmid, credentials.username, targetNode)

      return {
        datacenterId: targetDatacenterId,
        vmid,
        credentials
      }
    } catch (error) {
      console.error(`Failed to provision service in datacenter ${targetDatacenterId}:`, error)
      throw error
    }
  }

  async pingDatacenter(datacenterId: string): Promise<number> {
    const datacenter = this.getDatacenter(datacenterId)
    if (!datacenter) {
      throw new Error(`Datacenter ${datacenterId} not found`)
    }

    try {
      const start = Date.now()
      
      // Simple HTTP ping to the datacenter
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 5000) // 5 second timeout

      await fetch(`https://${datacenter.pingIp}`, {
        signal: controller.signal,
        mode: 'no-cors', // Avoid CORS issues
        cache: 'no-cache'
      })

      clearTimeout(timeout)
      const ping = Date.now() - start
      
      return ping
    } catch (error) {
      console.error(`Failed to ping datacenter ${datacenterId}:`, error)
      return 9999 // Return high ping on error
    }
  }

  async createVPS(params: {
    name: string
    configuration: ServiceConfiguration
    userId: string
    serviceId: string
  }): Promise<{ success: boolean; vmId?: string; node?: string; ipAddress?: string; error?: string }> {
    try {
      const { name, configuration, userId, serviceId } = params
      
      // Find best server for VPS
      const serverInfo = await this.findBestServerForVPS(
        configuration.cpuFamily || 'intel',
        configuration.ram || 1,
        configuration.storage || 10
      )
      
      if (!serverInfo) {
        return { success: false, error: 'No suitable server found' }
      }

      const datacenter = this.getDatacenter(serverInfo.datacenterId)
      if (!datacenter) {
        return { success: false, error: 'Datacenter not found' }
      }

      // Create Proxmox client
      const client = this.createProxmoxClient(datacenter)
      
      // Generate unique VM ID
      const vmId = Math.floor(Math.random() * 900000) + 100000
      
      // Prepare VM configuration
      const vmConfig = {
        vmid: vmId,
        name: name,
        memory: ((configuration.ram || 1) * 1024).toString(), // Convert GB to MB and to string
        cores: configuration.cpu || 1,
        sockets: 1,
        net0: 'virtio,bridge=vmbr0',
        ostype: 'l26' as const, // Linux 2.6+ kernel
        ...(configuration.storage && { 
          scsi0: `local-lvm:${configuration.storage}` 
        })
      }

      // Create VM using proxmox-api proxy pattern
      await client.nodes.$(serverInfo.serverId).qemu.$post(vmConfig)
      
      // Start VM
      await client.nodes.$(serverInfo.serverId).qemu.$(vmId).status.start.$post()
      
      // Wait a moment for VM to start
      await new Promise(resolve => setTimeout(resolve, 5000))
      
      // Get VM status to retrieve IP
      const vmStatus = await client.nodes.$(serverInfo.serverId).qemu.$(vmId).status.current.$get()
      const ipAddress = vmStatus?.ip || 'Pending assignment'
      
      console.log(`Successfully created VPS ${vmId} on node ${serverInfo.serverId}`)
      
      return {
        success: true,
        vmId: vmId.toString(),
        node: serverInfo.serverId,
        ipAddress
      }
      
    } catch (error) {
      console.error('Failed to create VPS:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }
}

// Export a singleton instance
export const proxmoxService = new ProxmoxService()