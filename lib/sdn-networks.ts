import { prisma } from './prisma';

export interface SDNNetworkConfig {
  name: string;
  datacenter: string;
  vlan?: number;
  subnet?: string;
  gateway?: string;
  bridge?: string;
  mtu?: number;
  dhcp?: {
    enabled: boolean;
    range?: string;
    dns?: string[];
  };
  firewall?: {
    enabled: boolean;
    rules?: any[];
  };
  qos?: {
    enabled: boolean;
    bandwidth?: {
      download: number;
      upload: number;
    };
  };
}

export interface SDNNetworkTemplate {
  id: string;
  name: string;
  description: string;
  config: SDNNetworkConfig;
  isPublic: boolean;
  createdBy: string;
}

export class SDNNetworkService {
  /**
   * Create a new SDN network
   */
  async createSDNNetwork(
    userId: string,
    name: string,
    datacenter: string,
    config: SDNNetworkConfig
  ): Promise<any> {
    try {
      // Validate configuration
      this.validateSDNConfig(config);

      // Check if network name already exists in datacenter
      const existingNetwork = await prisma.sDNNetwork.findFirst({
        where: {
          name,
          datacenter,
          isActive: true
        }
      });

      if (existingNetwork) {
        throw new Error('SDN network name already exists in this datacenter');
      }

      // Create the SDN network
      const sdnNetwork = await prisma.sDNNetwork.create({
        data: {
          name,
          userId,
          datacenter,
          networkConfig: JSON.stringify(config),
          isActive: true
        }
      });

      console.log(`Created SDN network ${name} in datacenter ${datacenter}`);
      return sdnNetwork;
    } catch (error) {
      console.error('Error creating SDN network:', error);
      throw error;
    }
  }

  /**
   * Update an existing SDN network
   */
  async updateSDNNetwork(
    networkId: string,
    userId: string,
    updates: Partial<{
      name: string;
      config: SDNNetworkConfig;
      isActive: boolean;
    }>
  ): Promise<any> {
    try {
      // Verify ownership
      const existingNetwork = await prisma.sDNNetwork.findFirst({
        where: {
          id: networkId,
          userId,
          isActive: true
        }
      });

      if (!existingNetwork) {
        throw new Error('SDN network not found or access denied');
      }

      // Validate configuration if provided
      if (updates.config) {
        this.validateSDNConfig(updates.config);
      }

      // Check name uniqueness if updating name
      if (updates.name && updates.name !== existingNetwork.name) {
        const nameConflict = await prisma.sDNNetwork.findFirst({
          where: {
            name: updates.name,
            datacenter: existingNetwork.datacenter,
            isActive: true,
            id: { not: networkId }
          }
        });

        if (nameConflict) {
          throw new Error('SDN network name already exists in this datacenter');
        }
      }

      // Update the network
      const updatedNetwork = await prisma.sDNNetwork.update({
        where: { id: networkId },
        data: {
          name: updates.name,
          networkConfig: updates.config ? JSON.stringify(updates.config) : undefined,
          isActive: updates.isActive
        }
      });

      console.log(`Updated SDN network ${networkId}`);
      return updatedNetwork;
    } catch (error) {
      console.error('Error updating SDN network:', error);
      throw error;
    }
  }

  /**
   * Delete an SDN network
   */
  async deleteSDNNetwork(networkId: string, userId: string): Promise<boolean> {
    try {
      // Verify ownership
      const existingNetwork = await prisma.sDNNetwork.findFirst({
        where: {
          id: networkId,
          userId,
          isActive: true
        }
      });

      if (!existingNetwork) {
        throw new Error('SDN network not found or access denied');
      }

      // Soft delete by setting isActive to false
      await prisma.sDNNetwork.update({
        where: { id: networkId },
        data: { isActive: false }
      });

      console.log(`Deleted SDN network ${networkId}`);
      return true;
    } catch (error) {
      console.error('Error deleting SDN network:', error);
      throw error;
    }
  }

  /**
   * Get SDN networks for a user
   */
  async getUserSDNNetworks(userId: string): Promise<any[]> {
    try {
      const networks = await prisma.sDNNetwork.findMany({
        where: {
          userId,
          isActive: true
        },
        orderBy: { createdAt: 'desc' }
      });

      return networks.map(network => ({
        ...network,
        networkConfig: JSON.parse(network.networkConfig)
      }));
    } catch (error) {
      console.error('Error getting user SDN networks:', error);
      throw error;
    }
  }

  /**
   * Get SDN networks by datacenter
   */
  async getSDNNetworksByDatacenter(datacenter: string): Promise<any[]> {
    try {
      const networks = await prisma.sDNNetwork.findMany({
        where: {
          datacenter,
          isActive: true
        },
        include: {
          user: {
            select: { id: true, username: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return networks.map(network => ({
        ...network,
        networkConfig: JSON.parse(network.networkConfig)
      }));
    } catch (error) {
      console.error('Error getting SDN networks by datacenter:', error);
      throw error;
    }
  }

  /**
   * Get SDN network by ID
   */
  async getSDNNetworkById(networkId: string): Promise<any> {
    try {
      const network = await prisma.sDNNetwork.findUnique({
        where: { id: networkId },
        include: {
          user: {
            select: { id: true, username: true, email: true }
          }
        }
      });

      if (!network) {
        return null;
      }

      return {
        ...network,
        networkConfig: JSON.parse(network.networkConfig)
      };
    } catch (error) {
      console.error('Error getting SDN network by ID:', error);
      throw error;
    }
  }

  /**
   * Create SDN network template
   */
  async createSDNNetworkTemplate(
    userId: string,
    name: string,
    description: string,
    config: SDNNetworkConfig,
    isPublic: boolean = false
  ): Promise<any> {
    try {
      // This would typically be stored in a separate templates table
      // For now, we'll create a special SDN network with template metadata
      const templateConfig = {
        ...config,
        _template: true,
        _description: description,
        _isPublic: isPublic
      };

      const template = await prisma.sDNNetwork.create({
        data: {
          name: `template_${name}`,
          userId,
          datacenter: 'template', // Special datacenter for templates
          networkConfig: JSON.stringify(templateConfig),
          isActive: true
        }
      });

      console.log(`Created SDN network template ${name}`);
      return template;
    } catch (error) {
      console.error('Error creating SDN network template:', error);
      throw error;
    }
  }

  /**
   * Get available SDN network templates
   */
  async getSDNNetworkTemplates(userId?: string): Promise<any[]> {
    try {
      const where: any = {
        datacenter: 'template',
        isActive: true
      };

      // If userId provided, include user's private templates
      if (userId) {
        where.OR = [
          { userId },
          { networkConfig: { contains: '"isPublic":true' } }
        ];
      } else {
        where.networkConfig = { contains: '"isPublic":true' };
      }

      const templates = await prisma.sDNNetwork.findMany({
        where,
        include: {
          user: {
            select: { id: true, username: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return templates.map(template => {
        const config = JSON.parse(template.networkConfig);
        return {
          id: template.id,
          name: template.name.replace('template_', ''),
          description: config._description,
          config: {
            vlan: config.vlan,
            subnet: config.subnet,
            gateway: config.gateway,
            bridge: config.bridge,
            mtu: config.mtu,
            dhcp: config.dhcp,
            firewall: config.firewall,
            qos: config.qos
          },
          isPublic: config._isPublic,
          createdBy: template.user.username,
          createdAt: template.createdAt
        };
      });
    } catch (error) {
      console.error('Error getting SDN network templates:', error);
      throw error;
    }
  }

  /**
   * Clone SDN network from template
   */
  async cloneSDNNetworkFromTemplate(
    userId: string,
    templateId: string,
    name: string,
    datacenter: string,
    overrides?: Partial<SDNNetworkConfig>
  ): Promise<any> {
    try {
      const template = await this.getSDNNetworkById(templateId);
      if (!template) {
        throw new Error('Template not found');
      }

      const templateConfig = template.networkConfig;
      const clonedConfig = {
        ...templateConfig,
        ...overrides
      };

      // Remove template metadata
      delete clonedConfig._template;
      delete clonedConfig._description;
      delete clonedConfig._isPublic;

      return await this.createSDNNetwork(userId, name, datacenter, clonedConfig);
    } catch (error) {
      console.error('Error cloning SDN network from template:', error);
      throw error;
    }
  }

  /**
   * Validate SDN network configuration
   */
  private validateSDNConfig(config: SDNNetworkConfig): void {
    // Validate VLAN if provided
    if (config.vlan !== undefined) {
      if (config.vlan < 1 || config.vlan > 4094) {
        throw new Error('VLAN ID must be between 1 and 4094');
      }
    }

    // Validate subnet if provided
    if (config.subnet) {
      const subnetRegex = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/;
      if (!subnetRegex.test(config.subnet)) {
        throw new Error('Invalid subnet format (use CIDR notation)');
      }
    }

    // Validate gateway if provided
    if (config.gateway) {
      const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
      if (!ipRegex.test(config.gateway)) {
        throw new Error('Invalid gateway IP format');
      }
    }

    // Validate MTU if provided
    if (config.mtu !== undefined) {
      if (config.mtu < 68 || config.mtu > 9000) {
        throw new Error('MTU must be between 68 and 9000');
      }
    }

    // Validate DHCP configuration if provided
    if (config.dhcp) {
      if (config.dhcp.enabled && config.dhcp.range) {
        const rangeRegex = /^(\d{1,3}\.){3}\d{1,3}-(\d{1,3}\.){3}\d{1,3}$/;
        if (!rangeRegex.test(config.dhcp.range)) {
          throw new Error('Invalid DHCP range format');
        }
      }
    }

    // Validate QoS configuration if provided
    if (config.qos) {
      if (config.qos.enabled && config.qos.bandwidth) {
        if (config.qos.bandwidth.download < 0 || config.qos.bandwidth.upload < 0) {
          throw new Error('QoS bandwidth values must be positive');
        }
      }
    }
  }

  /**
   * Generate default SDN network configuration
   */
  generateDefaultConfig(datacenter: string): SDNNetworkConfig {
    return {
      name: `SDN Network ${datacenter}`,
      datacenter,
      vlan: 100,
      subnet: '10.0.0.0/24',
      gateway: '10.0.0.1',
      bridge: 'vmbr100',
      mtu: 1500,
      dhcp: {
        enabled: true,
        range: '10.0.0.100-10.0.0.200',
        dns: ['8.8.8.8', '8.8.4.4']
      },
      firewall: {
        enabled: true,
        rules: []
      },
      qos: {
        enabled: false,
        bandwidth: {
          download: 1000, // 1 Gbps
          upload: 1000    // 1 Gbps
        }
      }
    };
  }

  /**
   * Get SDN network statistics
   */
  async getSDNNetworkStats(networkId: string): Promise<any> {
    try {
      const network = await this.getSDNNetworkById(networkId);
      if (!network) {
        throw new Error('SDN network not found');
      }

      // Count active assignments using this network
      const assignments = await prisma.iPv4Assignment.count({
        where: {
          ipv4Block: {
            datacenter: network.datacenter
          },
          isActive: true
        }
      });

      // Count VXLAN configurations for this datacenter
      const vxlanConfigs = await prisma.vXLANConfig.count({
        where: {
          ipv4Block: {
            datacenter: network.datacenter
          },
          isActive: true
        }
      });

      return {
        networkId,
        name: network.name,
        datacenter: network.datacenter,
        assignments,
        vxlanConfigs,
        createdAt: network.createdAt,
        updatedAt: network.updatedAt
      };
    } catch (error) {
      console.error('Error getting SDN network statistics:', error);
      throw error;
    }
  }
}
