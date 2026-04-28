import { prisma } from './prisma';

export interface MACBindingConfig {
  macAddress: string;
  ipAddress: string;
  assignmentId: string;
  isActive: boolean;
  notes?: string;
}

export class MACBindingService {
  /**
   * Create a MAC-IP binding
   */
  async createMACBinding(config: MACBindingConfig): Promise<any> {
    try {
      // Validate MAC address format
      const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
      if (!macRegex.test(config.macAddress)) {
        throw new Error('Invalid MAC address format');
      }

      // Check if MAC address is already bound
      const existingBinding = await prisma.mACBinding.findFirst({
        where: {
          macAddress: config.macAddress,
          isActive: true
        }
      });

      if (existingBinding) {
        throw new Error('MAC address is already bound to another IP');
      }

      // Verify the assignment exists and is active
      const assignment = await prisma.iPv4Assignment.findUnique({
        where: { id: config.assignmentId },
        include: {
          ipv4Block: true,
          service: true,
          user: true
        }
      });

      if (!assignment || !assignment.isActive) {
        throw new Error('Invalid or inactive IPv4 assignment');
      }

      // Verify IP address matches
      if (assignment.ipAddress !== config.ipAddress) {
        throw new Error('IP address does not match the assignment');
      }

      // Create the MAC binding
      const macBinding = await prisma.mACBinding.create({
        data: {
          macAddress: config.macAddress,
          ipv4AssignmentId: config.assignmentId,
          isActive: config.isActive
        },
        include: {
          ipv4Assignment: {
            include: {
              ipv4Block: {
                select: { id: true, name: true, network: true, datacenter: true }
              },
              service: {
                select: { id: true, name: true, type: true, status: true }
              },
              user: {
                select: { id: true, username: true, email: true }
              }
            }
          }
        }
      });

      // Update the assignment with the MAC address
      await prisma.iPv4Assignment.update({
        where: { id: config.assignmentId },
        data: { macAddress: config.macAddress }
      });

      console.log(`Created MAC binding: ${config.macAddress} -> ${config.ipAddress}`);
      return macBinding;
    } catch (error) {
      console.error('Error creating MAC binding:', error);
      throw error;
    }
  }

  /**
   * Update a MAC-IP binding
   */
  async updateMACBinding(
    bindingId: string,
    updates: Partial<MACBindingConfig>
  ): Promise<any> {
    try {
      const existingBinding = await prisma.mACBinding.findUnique({
        where: { id: bindingId },
        include: {
          ipv4Assignment: true
        }
      });

      if (!existingBinding) {
        throw new Error('MAC binding not found');
      }

      // If updating MAC address, check for conflicts
      if (updates.macAddress && updates.macAddress !== existingBinding.macAddress) {
        const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
        if (!macRegex.test(updates.macAddress)) {
          throw new Error('Invalid MAC address format');
        }

        const conflictingBinding = await prisma.mACBinding.findFirst({
          where: {
            macAddress: updates.macAddress,
            isActive: true,
            id: { not: bindingId }
          }
        });

        if (conflictingBinding) {
          throw new Error('MAC address is already bound to another IP');
        }
      }

      // Update the MAC binding
      const updatedBinding = await prisma.mACBinding.update({
        where: { id: bindingId },
        data: {
          macAddress: updates.macAddress,
          isActive: updates.isActive
        },
        include: {
          ipv4Assignment: {
            include: {
              ipv4Block: {
                select: { id: true, name: true, network: true, datacenter: true }
              },
              service: {
                select: { id: true, name: true, type: true, status: true }
              },
              user: {
                select: { id: true, username: true, email: true }
              }
            }
          }
        }
      });

      // Update the assignment if MAC address changed
      if (updates.macAddress) {
        await prisma.iPv4Assignment.update({
          where: { id: existingBinding.ipv4AssignmentId },
          data: { macAddress: updates.macAddress }
        });
      }

      console.log(`Updated MAC binding ${bindingId}`);
      return updatedBinding;
    } catch (error) {
      console.error('Error updating MAC binding:', error);
      throw error;
    }
  }

  /**
   * Remove a MAC-IP binding
   */
  async removeMACBinding(bindingId: string): Promise<boolean> {
    try {
      const binding = await prisma.mACBinding.findUnique({
        where: { id: bindingId },
        include: {
          ipv4Assignment: true
        }
      });

      if (!binding) {
        throw new Error('MAC binding not found');
      }

      // Soft delete by setting isActive to false
      await prisma.mACBinding.update({
        where: { id: bindingId },
        data: { isActive: false }
      });

      // Remove MAC address from assignment
      await prisma.iPv4Assignment.update({
        where: { id: binding.ipv4AssignmentId },
        data: { macAddress: null }
      });

      console.log(`Removed MAC binding ${bindingId}`);
      return true;
    } catch (error) {
      console.error('Error removing MAC binding:', error);
      throw error;
    }
  }

  /**
   * Get MAC binding by MAC address
   */
  async getMACBindingByMAC(macAddress: string): Promise<any> {
    try {
      const binding = await prisma.mACBinding.findFirst({
        where: {
          macAddress,
          isActive: true
        },
        include: {
          ipv4Assignment: {
            include: {
              ipv4Block: {
                select: { id: true, name: true, network: true, datacenter: true }
              },
              service: {
                select: { id: true, name: true, type: true, status: true }
              },
              user: {
                select: { id: true, username: true, email: true }
              }
            }
          }
        }
      });

      return binding;
    } catch (error) {
      console.error('Error getting MAC binding by MAC address:', error);
      throw error;
    }
  }

  /**
   * Get MAC binding by IP address
   */
  async getMACBindingByIP(ipAddress: string): Promise<any> {
    try {
      const binding = await prisma.mACBinding.findFirst({
        where: {
          ipv4Assignment: {
            ipAddress,
            isActive: true
          },
          isActive: true
        },
        include: {
          ipv4Assignment: {
            include: {
              ipv4Block: {
                select: { id: true, name: true, network: true, datacenter: true }
              },
              service: {
                select: { id: true, name: true, type: true, status: true }
              },
              user: {
                select: { id: true, username: true, email: true }
              }
            }
          }
        }
      });

      return binding;
    } catch (error) {
      console.error('Error getting MAC binding by IP address:', error);
      throw error;
    }
  }

  /**
   * Get all MAC bindings for a user
   */
  async getUserMACBindings(userId: string): Promise<any[]> {
    try {
      const bindings = await prisma.mACBinding.findMany({
        where: {
          ipv4Assignment: {
            userId,
            isActive: true
          },
          isActive: true
        },
        include: {
          ipv4Assignment: {
            include: {
              ipv4Block: {
                select: { id: true, name: true, network: true, datacenter: true }
              },
              service: {
                select: { id: true, name: true, type: true, status: true }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return bindings;
    } catch (error) {
      console.error('Error getting user MAC bindings:', error);
      throw error;
    }
  }

  /**
   * Validate MAC address format
   */
  validateMACAddress(macAddress: string): boolean {
    const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
    return macRegex.test(macAddress);
  }

  /**
   * Normalize MAC address format (convert to lowercase with colons)
   */
  normalizeMACAddress(macAddress: string): string {
    return macAddress.toLowerCase().replace(/[-:]/g, ':');
  }

  /**
   * Generate a random MAC address for testing purposes
   */
  generateRandomMACAddress(): string {
    const hexChars = '0123456789abcdef';
    let mac = '';
    
    for (let i = 0; i < 6; i++) {
      if (i > 0) mac += ':';
      mac += hexChars[Math.floor(Math.random() * hexChars.length)];
      mac += hexChars[Math.floor(Math.random() * hexChars.length)];
    }
    
    return mac;
  }

  /**
   * Check if MAC address is in a valid range (not multicast, not broadcast)
   */
  isValidMACRange(macAddress: string): boolean {
    const normalized = this.normalizeMACAddress(macAddress);
    const bytes = normalized.split(':').map(byte => parseInt(byte, 16));
    
    // Check if it's a multicast address (first byte has bit 0 set)
    if (bytes[0] & 0x01) {
      return false;
    }
    
    // Check if it's a broadcast address (all bytes are 0xFF)
    if (bytes.every(byte => byte === 0xFF)) {
      return false;
    }
    
    return true;
  }
}
