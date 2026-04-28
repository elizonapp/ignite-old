/**
 * OVH Synchronisierungs-Service
 * Synchronisiert IP-Informationen zwischen lokaler Datenbank und OVH
 */

import { prisma } from './prisma'
import { createOVHClient } from './ovh'

// Rate-Limiting für OVH API Calls (500 Requests/Minute = ~8.33 Requests/Sekunde)
// Sicherheitshalber: 20 Requests, dann 15 Sekunden Pause
const RATE_LIMIT_REQUESTS = 20 // Anzahl Requests pro Batch
const RATE_LIMIT_DELAY_MS = 15000 // 15 Sekunden Pause zwischen Batches

/**
 * Rate-Limiter für OVH API Calls
 * Zählt Requests und wartet zwischen Batches
 */
class OVHRateLimiter {
  private requestCount = 0
  private lastResetTime = Date.now()

  /**
   * Wartet wenn nötig (nach 20 Requests mindestens 15s Pause)
   */
  async waitIfNeeded(): Promise<void> {
    this.requestCount++
    
    if (this.requestCount >= RATE_LIMIT_REQUESTS) {
      const timeSinceLastReset = Date.now() - this.lastResetTime
      const waitTime = Math.max(0, RATE_LIMIT_DELAY_MS - timeSinceLastReset)
      
      if (waitTime > 0) {
        console.log(`[OVH Rate Limiter] Rate-Limit erreicht (${this.requestCount} Requests), warte ${waitTime}ms`)
        await new Promise(resolve => setTimeout(resolve, waitTime))
      }
      
      // Reset nach Wartezeit
      this.requestCount = 0
      this.lastResetTime = Date.now()
    }
  }

  /**
   * Setzt den Zähler zurück (für neue Batches)
   */
  reset(): void {
    this.requestCount = 0
    this.lastResetTime = Date.now()
  }
}

export class OVHSyncService {
  /**
   * Synchronisiert alle IP-Blöcke von einem OVH-Server mit der Datenbank
   */
  static async syncIPBlocksFromOVH(serverName: string) {
    try {
      const client = createOVHClient()
      const rateLimiter = new OVHRateLimiter()
      
      // Server-Info von OVH abrufen
      await rateLimiter.waitIfNeeded()
      const serverInfo = await client.get(`/dedicated/server/${serverName}`) as any
      
      // IPs vom Server abrufen
      await rateLimiter.waitIfNeeded()
      const serverIps = await client.get(`/dedicated/server/${serverName}/ips`) as string[]
      
      // IPv4-Blöcke filtern (nur IPv4, keine einzelnen IPs)
      const ipv4Blocks = serverIps.filter(ip => {
        if (ip.includes(':')) return false // IPv6 ausschließen
        const [ipAddr, cidr] = ip.split('/')
        const cidrNum = parseInt(cidr || '32')
        return cidr && cidrNum < 32 // Nur Blöcke, keine einzelnen IPs
      })
      
      const syncedBlocks = []
      
      for (const blockNetwork of ipv4Blocks) {
        const [networkAddr, cidr] = blockNetwork.split('/')
        
        // Prüfen ob Block bereits existiert
        let block = await prisma.iPv4Block.findFirst({
          where: {
            network: blockNetwork,
            ovhServerName: serverName
          }
        })
        
        // Gateway berechnen (normalerweise .1 in einem Block)
        const ipParts = networkAddr.split('.')
        const gateway = `${ipParts[0]}.${ipParts[1]}.${ipParts[2]}.1`
        
        const blockData = {
          name: `OVH Block ${blockNetwork}`,
          network: blockNetwork,
          gateway: gateway,
          subnetMask: `/${cidr}`,
          datacenter: serverInfo.datacenter || 'UNKNOWN',
          ovhServerName: serverName,
          ovhRouterName: serverInfo.commercialRange || null,
          ovhRegion: serverInfo.datacenter || null,
          lastOvhSync: new Date()
        }
        
        if (block) {
          // Block aktualisieren
          block = await prisma.iPv4Block.update({
            where: { id: block.id },
            data: blockData
          })
        } else {
          // Block erstellen
          block = await prisma.iPv4Block.create({
            data: blockData
          })
        }
        
        // IPs im Block synchronisieren
        await this.syncIPsFromBlock(block.id, serverName, blockNetwork)
        
        syncedBlocks.push(block)
      }
      
      return {
        success: true,
        syncedBlocks: syncedBlocks.length,
        blocks: syncedBlocks
      }
    } catch (error: any) {
      console.error('[OVH Sync] Fehler beim Synchronisieren der IP-Blöcke:', error)
      throw new Error(`Fehler beim Synchronisieren: ${error.message}`)
    }
  }
  
  /**
   * Synchronisiert alle IPs eines Blocks mit OVH
   */
  static async syncIPsFromBlock(blockId: string, serverName: string, blockNetwork: string) {
    try {
      const client = createOVHClient()
      const rateLimiter = new OVHRateLimiter()
      
      // Alle virtuellen MACs vom Server abrufen
      await rateLimiter.waitIfNeeded()
      const virtualMacs = await client.get(`/dedicated/server/${serverName}/virtualMac`) as string[]
      
      // MAC-zu-IP-Mapping erstellen
      const macIpMap = new Map<string, string[]>()
      
      for (const mac of virtualMacs) {
        try {
          await rateLimiter.waitIfNeeded()
          const virtualAddresses = await client.get(`/dedicated/server/${serverName}/virtualMac/${encodeURIComponent(mac)}/virtualAddress`) as any[]
          const ips = virtualAddresses.map((v: any) => v.ipAddress || v.ip || v).filter(Boolean)
          macIpMap.set(mac, ips)
        } catch (error: any) {
          console.warn(`[OVH Sync] Fehler beim Abrufen der IPs für MAC ${mac}:`, error.message)
        }
      }
      
      // Block-Daten abrufen
      const block = await prisma.iPv4Block.findUnique({
        where: { id: blockId }
      })
      
      if (!block) {
        throw new Error(`Block ${blockId} nicht gefunden`)
      }
      
      // Alle IPs im Block berechnen (ohne .0, .1, .255, .256)
      const allIPs = this.calculateIPsFromBlock(blockNetwork)
      
      const syncedIPs = []
      
      // Jede IP synchronisieren
      for (const ipAddress of allIPs) {
        // Prüfen ob IP bereits zugewiesen ist
        let assignment = await prisma.iPv4Assignment.findUnique({
          where: { ipAddress }
        })
        
        // MAC-Adresse finden
        let macAddress: string | null = null
        let virtualMachineName: string | null = null
        let reverseDNS: string | null = null
        
        for (const [mac, ips] of macIpMap.entries()) {
          if (ips.includes(ipAddress)) {
            macAddress = mac
            
            // Virtual Machine Name abrufen
            try {
              await rateLimiter.waitIfNeeded()
              const vmDetails = await client.getVirtualMachineName(serverName, mac, ipAddress)
              virtualMachineName = vmDetails?.virtualMachineName || null
            } catch (error: any) {
              // 404 ist OK - bedeutet kein VM-Name gesetzt
            }
            
            // Reverse DNS abrufen
            try {
              await rateLimiter.waitIfNeeded()
              const rdnsRecords = await client.getReverseDNS(blockNetwork, ipAddress)
              if (Array.isArray(rdnsRecords) && rdnsRecords.length > 0) {
                const record = rdnsRecords.find((r: any) => (r.ipReverse || r.ip) === ipAddress)
                reverseDNS = record?.reverse || null
              } else if (rdnsRecords && typeof rdnsRecords === 'object') {
                reverseDNS = rdnsRecords.reverse || null
              }
            } catch (error: any) {
              // 404 ist OK - bedeutet kein Reverse DNS gesetzt
            }
            
            break
          }
        }
        
        const assignmentData = {
          ipAddress,
          subnetMask: block.subnetMask,
          gateway: block.gateway,
          macAddress: macAddress || null,
          ovhMacAddress: macAddress || null,
          ovhVirtualMachineName: virtualMachineName,
          reverseDNS: reverseDNS,
          lastOvhSync: new Date(),
          ipv4BlockId: blockId
        }
        
        if (assignment) {
          // IP-Zuweisung aktualisieren
          assignment = await prisma.iPv4Assignment.update({
            where: { id: assignment.id },
            data: assignmentData
          })
        } else if (macAddress) {
          // Neue IP-Zuweisung erstellen (nur wenn MAC vorhanden ist)
          assignment = await prisma.iPv4Assignment.create({
            data: assignmentData
          })
        }
        
        if (assignment) {
          syncedIPs.push(assignment)
        }
      }
      
      return {
        success: true,
        syncedIPs: syncedIPs.length,
        ips: syncedIPs
      }
    } catch (error: any) {
      console.error('[OVH Sync] Fehler beim Synchronisieren der IPs:', error)
      throw new Error(`Fehler beim Synchronisieren der IPs: ${error.message}`)
    }
  }
  
  /**
   * Berechnet alle IPs in einem Block (ohne .0, .1, .255, .256)
   */
  static calculateIPsFromBlock(blockNetwork: string): string[] {
    const [network, cidr] = blockNetwork.split('/')
    const cidrNum = parseInt(cidr)
    
    if (!network || isNaN(cidrNum) || cidrNum < 16 || cidrNum > 32) {
      return []
    }
    
    const numIPs = Math.pow(2, 32 - cidrNum)
    const ipParts = network.split('.').map(Number)
    
    if (ipParts.length !== 4 || ipParts.some(p => p < 0 || p > 255)) {
      return []
    }
    
    const ips: string[] = []
    const networkNum = (ipParts[0] << 24) + (ipParts[1] << 16) + (ipParts[2] << 8) + ipParts[3]
    
    for (let i = 1; i < numIPs; i++) {
      const ipNum = networkNum + i
      const ip = [
        (ipNum >>> 24) & 0xFF,
        (ipNum >>> 16) & 0xFF,
        (ipNum >>> 8) & 0xFF,
        ipNum & 0xFF
      ].join('.')
      
      // .0 ausschließen (Netzwerk-Adresse)
      if (ip.endsWith('.0')) continue
      // .1 ausschließen (normalerweise Gateway)
      if (ip.endsWith('.1')) continue
      // .255 ausschließen (Broadcast bei /24)
      if (ip.endsWith('.255')) continue
      // .256 ist unmöglich, aber sicherheitshalber prüfen
      if (ip.includes('.256')) continue
      
      ips.push(ip)
    }
    
    return ips
  }
  
  /**
   * Aktualisiert Gateway und Netzadresse eines Blocks
   */
  static async updateBlockNetworkConfig(
    blockId: string,
    gateway?: string,
    network?: string
  ) {
    try {
      const block = await prisma.iPv4Block.findUnique({
        where: { id: blockId }
      })
      
      if (!block || !block.ovhServerName) {
        throw new Error('Block nicht gefunden oder kein OVH-Server zugewiesen')
      }
      
      const updateData: any = {}
      if (gateway) updateData.gateway = gateway
      if (network) updateData.network = network
      
      const updatedBlock = await prisma.iPv4Block.update({
        where: { id: blockId },
        data: updateData
      })
      
      // Falls Gateway geändert wurde, alle IP-Zuweisungen aktualisieren
      if (gateway) {
        await prisma.iPv4Assignment.updateMany({
          where: { ipv4BlockId: blockId },
          data: { gateway }
        })
      }
      
      return updatedBlock
    } catch (error: any) {
      console.error('[OVH Sync] Fehler beim Aktualisieren der Block-Konfiguration:', error)
      throw new Error(`Fehler beim Aktualisieren: ${error.message}`)
    }
  }
  
  /**
   * Erstellt eine MAC-Adresse bei OVH für eine IP
   */
  static async createOVHMacForIP(serverName: string, ipAddress: string) {
    try {
      const client = createOVHClient()
      
      const result = await client.createVirtualMac({
        serviceName: serverName,
        ipAddress: ipAddress
      })
      
      return result
    } catch (error: any) {
      console.error('[OVH Sync] Fehler beim Erstellen der MAC-Adresse:', error)
      throw new Error(`Fehler beim Erstellen der MAC: ${error.message}`)
    }
  }
  
  /**
   * Löscht eine MAC-Adresse bei OVH
   */
  static async deleteOVHMac(serverName: string, macAddress: string, ipAddress?: string) {
    try {
      const client = createOVHClient()
      
      if (ipAddress) {
        // Spezifische IP aus MAC löschen
        await client.delete(`/dedicated/server/${encodeURIComponent(serverName)}/virtualMac/${encodeURIComponent(macAddress)}/virtualAddress/${encodeURIComponent(ipAddress)}`)
      } else {
        // Gesamte MAC löschen
        await client.delete(`/dedicated/server/${encodeURIComponent(serverName)}/virtualMac/${encodeURIComponent(macAddress)}`)
      }
      
      return { success: true }
    } catch (error: any) {
      console.error('[OVH Sync] Fehler beim Löschen der MAC-Adresse:', error)
      throw new Error(`Fehler beim Löschen der MAC: ${error.message}`)
    }
  }
  
  /**
   * Findet eine freie IP in einem Block
   */
  static async findFreeIPInBlock(blockId: string): Promise<string | null> {
    try {
      const block = await prisma.iPv4Block.findUnique({
        where: { id: blockId },
        include: {
          assignments: {
            where: {
              isActive: true
            }
          }
        }
      })
      
      if (!block) {
        return null
      }
      
      // Alle möglichen IPs im Block berechnen
      const allIPs = this.calculateIPsFromBlock(block.network)
      
      // Belegte IPs
      const assignedIPs = new Set(block.assignments.map(a => a.ipAddress))
      
      // Erste freie IP finden
      for (const ip of allIPs) {
        if (!assignedIPs.has(ip)) {
          return ip
        }
      }
      
      return null
    } catch (error: any) {
      console.error('[OVH Sync] Fehler beim Finden einer freien IP:', error)
      return null
    }
  }
  
  /**
   * Generiert eine MAC-Adresse
   */
  static generateMACAddress(): string {
    // OVH-konformes Format: 00:00:00:00:00:00
    const parts = []
    for (let i = 0; i < 6; i++) {
      parts.push(Math.floor(Math.random() * 256).toString(16).padStart(2, '0'))
    }
    return parts.join(':')
  }
}

