import { ProxmoxService } from './proxmox';
import { prisma } from './prisma';

export interface IPv4CloudInitConfig {
  ipAddress: string;
  subnetMask: string;
  gateway: string;
  dnsServers?: string[];
  hostname?: string;
  macAddress?: string;
}

export interface VXLANProxmoxConfig {
  vni: number;
  name: string;
  multicast?: string;
  mtu?: number;
  bridge?: string;
  isDatacenterWide?: boolean;
  isForced?: boolean;
}

export interface SDNProxmoxConfig {
  name: string;
  datacenter: string;
  vlan?: number;
  subnet?: string;
  gateway?: string;
  bridge?: string;
  mtu?: number;
}

export class IPv4ProxmoxService {
  private proxmoxService: ProxmoxService;

  constructor() {
    this.proxmoxService = new ProxmoxService();
  }

  /**
   * Generate cloud-init network configuration for IPv4 assignment
   */
  generateCloudInitNetworkConfig(config: IPv4CloudInitConfig): string {
    const networkConfig: any = {
      version: 2,
      ethernets: {
        eth0: {
          dhcp4: false,
          addresses: [`${config.ipAddress}/${this.getCIDRFromSubnetMask(config.subnetMask)}`],
          gateway4: config.gateway,
          nameservers: {
            addresses: config.dnsServers || ['8.8.8.8', '8.8.4.4']
          }
        }
      }
    };

    if (config.macAddress) {
      networkConfig.ethernets.eth0.match = {
        macaddress: config.macAddress
      };
    }

    return JSON.stringify(networkConfig, null, 2);
  }

  /**
   * Generate cloud-init user data with network configuration
   */
  generateCloudInitUserData(config: IPv4CloudInitConfig): string {
    const userData: any = {
      package_update: true,
      packages: ['curl', 'wget', 'htop'],
      write_files: [
        {
          path: '/etc/netplan/50-cloud-init.yaml',
          content: this.generateCloudInitNetworkConfig(config),
          permissions: '0644'
        }
      ],
      runcmd: [
        'netplan apply',
        'systemctl restart networking'
      ]
    };

    if (config.hostname) {
      userData.hostname = config.hostname;
    }

    return JSON.stringify(userData, null, 2);
  }

  /**
   * Apply IPv4 configuration to a Proxmox VM/CT
   */
  async applyIPv4Configuration(
    datacenterId: string,
    vmid: number,
    assignmentId: string,
    isVM: boolean = true
  ): Promise<boolean> {
    try {
      // Get IPv4 assignment details
      const assignment = await prisma.iPv4Assignment.findUnique({
        where: { id: assignmentId },
        include: {
          ipv4Block: true,
          service: true
        }
      });

      if (!assignment) {
        throw new Error(`IPv4 assignment ${assignmentId} not found`);
      }

      // Generate cloud-init configuration
      const cloudInitConfig: IPv4CloudInitConfig = {
        ipAddress: assignment.ipAddress,
        subnetMask: assignment.subnetMask,
        gateway: assignment.gateway,
        macAddress: assignment.macAddress || undefined,
        hostname: assignment.service?.name || `vm-${vmid}`,
        dnsServers: ['8.8.8.8', '8.8.4.4']
      };

      const userData = this.generateCloudInitUserData(cloudInitConfig);
      const networkConfig = this.generateCloudInitNetworkConfig(cloudInitConfig);

      // Apply configuration to Proxmox
      const datacenter = this.proxmoxService.getDatacenter(datacenterId);
      if (!datacenter) {
        throw new Error(`Datacenter ${datacenterId} not found`);
      }

      // Get the first available node
      const nodes = await this.proxmoxService.makeProxmoxRequest(datacenter, '/nodes');
      const targetNode = nodes[0]?.node || 'pve';

      if (isVM) {
        // For VMs, update the cloud-init configuration
        await this.proxmoxService.makeProxmoxRequest(
          datacenter,
          `/nodes/${targetNode}/qemu/${vmid}/config`,
          'PUT',
          {
            'cicustom': `user=${userData}`,
            'ipconfig0': `ip=${assignment.ipAddress}/${this.getCIDRFromSubnetMask(assignment.subnetMask)},gw=${assignment.gateway}`,
            'nameserver': '8.8.8.8 8.8.4.4'
          }
        );
      } else {
        // For LXC containers, update network configuration
        await this.proxmoxService.makeProxmoxRequest(
          datacenter,
          `/nodes/${targetNode}/lxc/${vmid}/config`,
          'PUT',
          {
            'net0': `name=eth0,bridge=vmbr0,ip=${assignment.ipAddress}/${this.getCIDRFromSubnetMask(assignment.subnetMask)},gw=${assignment.gateway}`,
            'nameserver': '8.8.8.8 8.8.4.4'
          }
        );
      }

      console.log(`Applied IPv4 configuration to ${isVM ? 'VM' : 'LXC'} ${vmid} in datacenter ${datacenterId}`);
      return true;
    } catch (error) {
      console.error(`Failed to apply IPv4 configuration to ${isVM ? 'VM' : 'LXC'} ${vmid}:`, error);
      throw error;
    }
  }

  /**
   * Create VXLAN configuration in Proxmox
   */
  async createVXLANConfiguration(
    datacenterId: string,
    vxlanConfigId: string
  ): Promise<boolean> {
    try {
      // Get VXLAN configuration details
      const vxlanConfig = await prisma.vXLANConfig.findUnique({
        where: { id: vxlanConfigId },
        include: {
          ipv4Block: true,
          ipv4Assignment: true
        }
      });

      if (!vxlanConfig) {
        throw new Error(`VXLAN configuration ${vxlanConfigId} not found`);
      }

      const datacenter = this.proxmoxService.getDatacenter(datacenterId);
      if (!datacenter) {
        throw new Error(`Datacenter ${datacenterId} not found`);
      }

      // Get the first available node
      const nodes = await this.proxmoxService.makeProxmoxRequest(datacenter, '/nodes');
      const targetNode = nodes[0]?.node || 'pve';

      // Parse VXLAN configuration
      let config: Partial<VXLANProxmoxConfig>;
      try {
        config = JSON.parse(vxlanConfig.config);
      } catch {
        config = {};
      }

      // Create VXLAN bridge if it doesn't exist
      const bridgeName = config.bridge || `vmbr${vxlanConfig.vni}`;
      
      // Check if bridge already exists
      const existingBridges = await this.proxmoxService.makeProxmoxRequest(
        datacenter,
        `/nodes/${targetNode}/network`
      );

      const bridgeExists = existingBridges.some((bridge: any) => bridge.iface === bridgeName);

      if (!bridgeExists) {
        // Create VXLAN bridge
        const bridgeConfig = {
          iface: bridgeName,
          type: 'bridge',
          bridge_ports: 'none',
          bridge_stp: 'off',
          bridge_fd: '0',
          bridge_vlan_aware: '1'
        };

        await this.proxmoxService.makeProxmoxRequest(
          datacenter,
          `/nodes/${targetNode}/network`,
          'POST',
          bridgeConfig
        );

        console.log(`Created VXLAN bridge ${bridgeName} in datacenter ${datacenterId}`);
      }

      // Create VXLAN interface
      const vxlanInterfaceName = `vxlan${vxlanConfig.vni}`;
      const vxlanConfig_proxmox = {
        iface: vxlanInterfaceName,
        type: 'vxlan',
        vxlan_id: vxlanConfig.vni,
        vxlan_local: targetNode,
        vxlan_remote: config.multicast || '239.1.1.1',
        bridge: bridgeName,
        mtu: config.mtu || 1500
      };

      await this.proxmoxService.makeProxmoxRequest(
        datacenter,
        `/nodes/${targetNode}/network`,
        'POST',
        vxlanConfig_proxmox
      );

      console.log(`Created VXLAN interface ${vxlanInterfaceName} with VNI ${vxlanConfig.vni} in datacenter ${datacenterId}`);
      return true;
    } catch (error) {
      console.error(`Failed to create VXLAN configuration ${vxlanConfigId}:`, error);
      throw error;
    }
  }

  /**
   * Create SDN network configuration in Proxmox
   */
  async createSDNNetworkConfiguration(
    datacenterId: string,
    sdnNetworkId: string
  ): Promise<boolean> {
    try {
      // Get SDN network details
      const sdnNetwork = await prisma.sDNNetwork.findUnique({
        where: { id: sdnNetworkId }
      });

      if (!sdnNetwork) {
        throw new Error(`SDN network ${sdnNetworkId} not found`);
      }

      const datacenter = this.proxmoxService.getDatacenter(datacenterId);
      if (!datacenter) {
        throw new Error(`Datacenter ${datacenterId} not found`);
      }

      // Get the first available node
      const nodes = await this.proxmoxService.makeProxmoxRequest(datacenter, '/nodes');
      const targetNode = nodes[0]?.node || 'pve';

      // Parse SDN network configuration
      let config: SDNProxmoxConfig;
      try {
        config = JSON.parse(sdnNetwork.networkConfig);
      } catch {
        throw new Error('Invalid SDN network configuration JSON');
      }

      // Create VLAN bridge if VLAN is specified
      if (config.vlan) {
        const bridgeName = `vmbr${config.vlan}`;
        
        // Check if VLAN bridge already exists
        const existingBridges = await this.proxmoxService.makeProxmoxRequest(
          datacenter,
          `/nodes/${targetNode}/network`
        );

        const bridgeExists = existingBridges.some((bridge: any) => bridge.iface === bridgeName);

        if (!bridgeExists) {
          // Create VLAN bridge
          const bridgeConfig = {
            iface: bridgeName,
            type: 'bridge',
            bridge_ports: `vmbr0.${config.vlan}`,
            bridge_stp: 'off',
            bridge_fd: '0',
            bridge_vlan_aware: '1'
          };

          await this.proxmoxService.makeProxmoxRequest(
            datacenter,
            `/nodes/${targetNode}/network`,
            'POST',
            bridgeConfig
          );

          console.log(`Created VLAN bridge ${bridgeName} for VLAN ${config.vlan} in datacenter ${datacenterId}`);
        }
      }

      // Apply network configuration to existing VMs/CTs if specified
      if (config.subnet && config.gateway) {
        // This would typically involve updating existing VMs/CTs to use the new network
        // Implementation depends on specific requirements
        console.log(`SDN network ${sdnNetwork.name} configured with subnet ${config.subnet} and gateway ${config.gateway}`);
      }

      console.log(`Created SDN network ${sdnNetwork.name} in datacenter ${datacenterId}`);
      return true;
    } catch (error) {
      console.error(`Failed to create SDN network configuration ${sdnNetworkId}:`, error);
      throw error;
    }
  }

  /**
   * Remove VXLAN configuration from Proxmox
   */
  async removeVXLANConfiguration(
    datacenterId: string,
    vxlanConfigId: string
  ): Promise<boolean> {
    try {
      const vxlanConfig = await prisma.vXLANConfig.findUnique({
        where: { id: vxlanConfigId }
      });

      if (!vxlanConfig) {
        throw new Error(`VXLAN configuration ${vxlanConfigId} not found`);
      }

      const datacenter = this.proxmoxService.getDatacenter(datacenterId);
      if (!datacenter) {
        throw new Error(`Datacenter ${datacenterId} not found`);
      }

      // Get the first available node
      const nodes = await this.proxmoxService.makeProxmoxRequest(datacenter, '/nodes');
      const targetNode = nodes[0]?.node || 'pve';

      // Remove VXLAN interface
      const vxlanInterfaceName = `vxlan${vxlanConfig.vni}`;
      
      await this.proxmoxService.makeProxmoxRequest(
        datacenter,
        `/nodes/${targetNode}/network/${vxlanInterfaceName}`,
        'DELETE'
      );

      console.log(`Removed VXLAN interface ${vxlanInterfaceName} from datacenter ${datacenterId}`);
      return true;
    } catch (error) {
      console.error(`Failed to remove VXLAN configuration ${vxlanConfigId}:`, error);
      throw error;
    }
  }

  /**
   * Get CIDR notation from subnet mask
   */
  private getCIDRFromSubnetMask(subnetMask: string): number {
    const parts = subnetMask.split('.').map(Number);
    let cidr = 0;
    
    for (const part of parts) {
      cidr += part.toString(2).split('1').length - 1;
    }
    
    return cidr;
  }

  /**
   * Validate IPv4 configuration before applying
   */
  async validateIPv4Configuration(assignmentId: string): Promise<boolean> {
    try {
      const assignment = await prisma.iPv4Assignment.findUnique({
        where: { id: assignmentId },
        include: {
          ipv4Block: true,
          service: true
        }
      });

      if (!assignment) {
        return false;
      }

      // Validate IP address format
      const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
      if (!ipRegex.test(assignment.ipAddress)) {
        return false;
      }

      // Validate subnet mask format
      if (!ipRegex.test(assignment.subnetMask)) {
        return false;
      }

      // Validate gateway format
      if (!ipRegex.test(assignment.gateway)) {
        return false;
      }

      // Validate MAC address format if provided
      if (assignment.macAddress) {
        const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
        if (!macRegex.test(assignment.macAddress)) {
          return false;
        }
      }

      return true;
    } catch (error) {
      console.error('Error validating IPv4 configuration:', error);
      return false;
    }
  }
}
