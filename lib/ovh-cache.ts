/**
 * OVH Caching Service
 * Intelligentes Caching-System für OVH-Daten mit DB-First-Strategie
 * 
 * Strategie:
 * - Vollständiger Sync: 1x täglich (Background Job)
 * - DB-First: Bei Requests prüfe DB, wenn < 15 Min alt → nutze DB
 * - Delta Sync: Wenn > 15 Min → hole nur Änderungen von OVH
 * - User-Aktionen: Direktes Update in DB und OVH
 */

import { prisma } from './prisma'
import { createOVHClient } from './ovh'

const CACHE_VALIDITY_MINUTES = 15
const FULL_SYNC_INTERVAL_HOURS = 24

/**
 * Erstellt einen Date-Objekt mit aktueller UTC-Zeit
 * JavaScript Date speichert intern immer UTC, daher ist new Date() korrekt
 */
function getCurrentDateTimeUTC(): Date {
  // new Date() gibt immer die aktuelle UTC-Zeit zurück
  return new Date()
}

/**
 * Fügt Minuten zu einem Date hinzu (beide sind UTC)
 */
function addMinutesUTC(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000)
}

interface IPBlockData {
  blockNetwork: string
  blockAddress: string
  cidr: string
  isBlock: boolean
  blockInfo: any
  ips: Array<{
    ipAddress: string
    macAddress: string | null
    virtualMachineName: string | null
    reverseDNS: string | null
    hasMAC: boolean
  }>
  totalIps: number
  ipsWithMac: number
}

interface VirtualMacData {
  macAddress: string
  ipAddress: string | null
  ipAddresses: string[] | null
  ipAddressesWithVM: Array<{
    ip: string
    virtualMachineName: string | null
  }>
  reverseDNS: string | null
  type: string | null
  virtualMachineName: string | null
}

export class OVHCacheService {
  /**
   * Prüft ob Daten aus der DB gültig sind (< 15 Minuten alt)
   */
  static async isCacheValid(serverName: string): Promise<boolean> {
    const block = await prisma.iPv4Block.findFirst({
      where: {
        ovhServerName: serverName
      },
      orderBy: {
        lastOvhSync: 'desc'
      }
    })

    if (!block || !block.lastOvhSync) {
      return false
    }

    const cacheAge = Date.now() - block.lastOvhSync.getTime()
    const cacheAgeMinutes = cacheAge / (1000 * 60)
    
    return cacheAgeMinutes < CACHE_VALIDITY_MINUTES
  }

  /**
   * Holt Daten aus der DB (wenn Cache gültig)
   */
  static async getDataFromCache(serverName: string): Promise<{
    ipBlocks: IPBlockData[]
    virtualMacs: VirtualMacData[]
  } | null> {
    const isValid = await this.isCacheValid(serverName)
    if (!isValid) {
      return null
    }

    // Lade Blöcke aus DB
    const blocks = await prisma.iPv4Block.findMany({
      where: {
        ovhServerName: serverName,
        isActive: true
      },
      include: {
        assignments: {
          where: {
            isActive: true
          }
        }
      },
      orderBy: {
        network: 'asc'
      }
    })

    const ipBlocks: IPBlockData[] = []
    const macAddressSet = new Set<string>()

    for (const block of blocks) {
      // Erstelle Map der DB-Einträge für schnellen Zugriff
      const assignmentMap = new Map<string, typeof block.assignments[0]>()
      block.assignments.forEach(assignment => {
        assignmentMap.set(assignment.ipAddress, assignment)
        const hasMAC = !!(assignment.macAddress || assignment.ovhMacAddress)
        if (hasMAC && assignment.macAddress) {
          macAddressSet.add(assignment.macAddress)
        }
        if (hasMAC && assignment.ovhMacAddress) {
          macAddressSet.add(assignment.ovhMacAddress)
        }
      })

      // Berechne alle IPs im Block (wie in der normalen API-Logik)
      const isBlock = block.network.includes('/') && parseInt(block.network.split('/')[1] || '32') < 32
      let allIPs: string[] = []
      
      if (isBlock) {
        // Für Blöcke: Berechne alle IPs im Block
        allIPs = this.calculateIPsFromBlock(block.network)
      } else {
        // Für einzelne IPs: Verwende nur die IPs aus der DB
        allIPs = block.assignments.map(a => a.ipAddress)
      }

      // Kombiniere berechnete IPs mit DB-Einträgen
      const ips = allIPs.map(ipAddress => {
        const assignment = assignmentMap.get(ipAddress)
        if (assignment) {
          const hasMAC = !!(assignment.macAddress || assignment.ovhMacAddress)
          return {
            ipAddress: assignment.ipAddress,
            macAddress: assignment.macAddress || assignment.ovhMacAddress || null,
            virtualMachineName: assignment.ovhVirtualMachineName || null,
            reverseDNS: assignment.reverseDNS || null,
            hasMAC
          }
        } else {
          // IP ohne DB-Eintrag (keine MAC)
          return {
            ipAddress,
            macAddress: null,
            virtualMachineName: null,
            reverseDNS: null,
            hasMAC: false
          }
        }
      })

      ipBlocks.push({
        blockNetwork: block.network,
        blockAddress: block.network.split('/')[0],
        cidr: block.network.split('/')[1] || '32',
        isBlock,
        blockInfo: {
          network: block.network,
          gateway: block.gateway,
          netmask: block.subnetMask,
          type: 'block',
          blockNetwork: block.network
        },
        ips,
        totalIps: ips.length,
        ipsWithMac: ips.filter(ip => ip.hasMAC).length
      })
    }

    // Lade MAC-Details aus DB
    const assignmentsWithMac = await prisma.iPv4Assignment.findMany({
      where: {
        ipv4Block: {
          ovhServerName: serverName,
          isActive: true
        },
        macAddress: {
          not: null
        },
        isActive: true
      },
      include: {
        ipv4Block: true
      }
    })

    // Gruppiere MACs nach MAC-Adresse
    const macMap = new Map<string, VirtualMacData>()
    
    for (const assignment of assignmentsWithMac) {
      const mac = assignment.macAddress || assignment.ovhMacAddress
      if (!mac) continue

      const existingMac = macMap.get(mac)
      if (existingMac) {
        // Füge IP zur bestehenden MAC hinzu
        if (!existingMac.ipAddresses) {
          existingMac.ipAddresses = []
        }
        if (!existingMac.ipAddress && existingMac.ipAddresses.length === 0) {
          existingMac.ipAddress = assignment.ipAddress
        }
        if (!existingMac.ipAddresses.includes(assignment.ipAddress)) {
          existingMac.ipAddresses.push(assignment.ipAddress)
        }
        existingMac.ipAddressesWithVM.push({
          ip: assignment.ipAddress,
          virtualMachineName: assignment.ovhVirtualMachineName || null
        })
      } else {
        // Neue MAC erstellen
        macMap.set(mac, {
          macAddress: mac,
          ipAddress: assignment.ipAddress,
          ipAddresses: [assignment.ipAddress],
          ipAddressesWithVM: [{
            ip: assignment.ipAddress,
            virtualMachineName: assignment.ovhVirtualMachineName || null
          }],
          reverseDNS: assignment.reverseDNS || null,
          type: 'ovh',
          virtualMachineName: assignment.ovhVirtualMachineName || null
        })
      }
    }

    const virtualMacs = Array.from(macMap.values())

    return {
      ipBlocks,
      virtualMacs
    }
  }

  /**
   * Führt einen Delta-Sync durch (nur geänderte Daten)
   * Wird aufgerufen wenn Cache > 15 Min alt ist
   */
  static async performDeltaSync(serverName: string): Promise<{
    ipBlocks: IPBlockData[]
    virtualMacs: VirtualMacData[]
  }> {
    const client = createOVHClient()

    // Hole nur die aktuellen IPs und MACs von OVH (keine vollständige Synchronisierung)
    const serverIps = await client.get(`/dedicated/server/${serverName}/ips`) as string[]
    const virtualMacs = await client.get(`/dedicated/server/${serverName}/virtualMac`) as string[]

    // Filtere IPv4-Blöcke
    const ipv4Blocks = serverIps.filter(ip => {
      if (ip.includes(':')) return false
      const [ipAddr, cidr] = ip.split('/')
      const cidrNum = parseInt(cidr || '32')
      return cidr && cidrNum < 32
    })

    // Aktualisiere nur geänderte Blöcke in DB
    const updatedBlocks: IPBlockData[] = []

    for (const blockNetwork of ipv4Blocks) {
      // Prüfe ob Block in DB existiert
      let dbBlock = await prisma.iPv4Block.findFirst({
        where: {
          network: blockNetwork,
          ovhServerName: serverName
        },
        include: {
          assignments: true
        }
      })
      
      // Hole aktuelle MAC-zu-IP-Mappings von OVH
      const macIpMap = new Map<string, string[]>()
      for (const mac of virtualMacs) {
        try {
          const virtualAddresses = await client.get(`/dedicated/server/${serverName}/virtualMac/${encodeURIComponent(mac)}/virtualAddress`) as any[]
          const ips = virtualAddresses.map((v: any) => v.ipAddress || v.ip || v).filter(Boolean)
          macIpMap.set(mac, ips)
        } catch (error) {
          // Ignore errors for individual MACs
        }
      }

      // Berechne IPs im Block
      const calculatedIPs = this.calculateIPsFromBlock(blockNetwork)
      
      // Erstelle Block in DB, falls nicht vorhanden
      if (!dbBlock) {
        const [networkAddr, cidr] = blockNetwork.split('/')
        const ipParts = networkAddr.split('.')
        const gateway = `${ipParts[0]}.${ipParts[1]}.${ipParts[2]}.1`
        
        // Hole Server-Info für Block-Daten
        let serverInfo: any = null
        try {
          serverInfo = await client.get(`/dedicated/server/${serverName}`)
        } catch (error) {
          // Ignore errors
        }
        
        dbBlock = await prisma.iPv4Block.create({
          data: {
            name: `OVH Block ${blockNetwork}`,
            network: blockNetwork,
            gateway: gateway,
            subnetMask: `/${cidr}`,
            datacenter: serverInfo?.datacenter || 'UNKNOWN',
            ovhServerName: serverName,
            ovhRouterName: serverInfo?.commercialRange || null,
            ovhRegion: serverInfo?.datacenter || null,
            lastOvhSync: new Date(),
            isActive: true
          },
          include: {
            assignments: true
          }
        })
      }

      // Aktualisiere IP-Zuweisungen in DB
      for (const ipAddress of calculatedIPs) {
        // Finde MAC für diese IP
        let macAddress: string | null = null
        let virtualMachineName: string | null = null
        let reverseDNS: string | null = null

        for (const [mac, ips] of macIpMap.entries()) {
          if (ips.includes(ipAddress)) {
            macAddress = mac
            try {
              const vmDetails = await client.getVirtualMachineName(serverName, mac, ipAddress)
              virtualMachineName = vmDetails?.virtualMachineName || null
            } catch (error) {
              // 404 is OK
            }
            try {
              const rdnsRecords = await client.getReverseDNS(blockNetwork, ipAddress)
              if (Array.isArray(rdnsRecords) && rdnsRecords.length > 0) {
                const record = rdnsRecords.find((r: any) => (r.ipReverse || r.ip) === ipAddress)
                reverseDNS = record?.reverse || null
              } else if (rdnsRecords && typeof rdnsRecords === 'object') {
                reverseDNS = rdnsRecords.reverse || null
              }
            } catch (error) {
              // 404 is OK
            }
            break
          }
        }

        // Aktualisiere oder erstelle Assignment in DB
        if (dbBlock) {
          const assignment = dbBlock.assignments.find(a => a.ipAddress === ipAddress)
          
          if (assignment) {
            // Update existing assignment
            await prisma.iPv4Assignment.update({
              where: { id: assignment.id },
              data: {
                macAddress: macAddress || null,
                ovhMacAddress: macAddress || null,
                ovhVirtualMachineName: virtualMachineName,
                reverseDNS: reverseDNS,
                lastOvhSync: new Date()
              }
            })
          } else if (macAddress) {
            // Create new assignment only if MAC exists
            await prisma.iPv4Assignment.create({
              data: {
                ipAddress,
                subnetMask: dbBlock.subnetMask,
                gateway: dbBlock.gateway,
                macAddress: macAddress,
                ovhMacAddress: macAddress,
                ovhVirtualMachineName: virtualMachineName,
                reverseDNS: reverseDNS,
                lastOvhSync: new Date(),
                ipv4BlockId: dbBlock.id
              }
            })
          }
        }
      }

      // Aktualisiere lastOvhSync für Block
      if (dbBlock) {
        await prisma.iPv4Block.update({
          where: { id: dbBlock.id },
          data: {
            lastOvhSync: new Date()
          }
        })
      }
    }

    // Lade aktualisierte Daten aus DB
    return await this.getDataFromCache(serverName) || {
      ipBlocks: [],
      virtualMacs: []
    }
  }

  /**
   * Führt einen vollständigen Sync durch (wird täglich ausgeführt)
   */
  static async performFullSync(serverName: string): Promise<void> {
    // Verwende den bestehenden OVHSyncService für vollständige Synchronisierung
    const { OVHSyncService } = await import('./ovh-sync')
    await OVHSyncService.syncIPBlocksFromOVH(serverName)
  }

  /**
   * Holt Daten (DB-First mit Fallback zu Delta-Sync)
   */
  static async getData(serverName: string, forceRefresh: boolean = false): Promise<{
    ipBlocks: IPBlockData[]
    virtualMacs: VirtualMacData[]
  }> {
    // Wenn Force Refresh, überspringe Cache
    if (forceRefresh) {
      return await this.performDeltaSync(serverName)
    }

    // Prüfe Cache
    const cachedData = await this.getDataFromCache(serverName)
    if (cachedData) {
      return cachedData
    }

    // Cache abgelaufen, führe Delta-Sync durch
    return await this.performDeltaSync(serverName)
  }

  /**
   * Berechnet IPs aus einem Block (Helper-Funktion)
   * Gleiche Logik wie in der API-Route für Konsistenz
   */
  private static calculateIPsFromBlock(blockNetwork: string): string[] {
    const [network, cidr] = blockNetwork.split('/')
    const cidrNum = parseInt(cidr)
    
    if (!network || isNaN(cidrNum) || cidrNum < 16 || cidrNum > 32) {
      // Limit to reasonable CIDR ranges (only /16 to /32)
      return []
    }
    
    // Calculate number of IPs in the block (2^(32-cidr))
    const numIPs = Math.pow(2, 32 - cidrNum)
    
    // Limit to maximum 1000 IPs to avoid performance issues and rate limiting
    const maxIPs = 1000
    if (numIPs - 2 > maxIPs) {
      console.warn(`[OVH Cache] Block ${blockNetwork} has ${numIPs - 2} IPs, limiting to ${maxIPs}`)
    }
    
    // For /32, return only the IP itself (if not .0)
    if (cidrNum === 32) {
      if (network.endsWith('.0')) {
        return [] // Don't allow .0 IPs
      }
      return [network]
    }
    
    // For blocks, exclude network (.0) and broadcast (.256 for networks larger than /24)
    const ipParts = network.split('.').map(Number)
    
    // Validate IPv4 format
    if (ipParts.length !== 4 || ipParts.some(p => p < 0 || p > 255)) {
      return []
    }
    
    const ips: string[] = []
    
    // Convert network IP to integer
    const networkNum = (ipParts[0] << 24) + (ipParts[1] << 16) + (ipParts[2] << 8) + ipParts[3]
    
    // Calculate last IP in the block (broadcast address)
    const lastIPNum = networkNum + numIPs - 1
    const lastIP = [
      (lastIPNum >>> 24) & 0xFF,
      (lastIPNum >>> 16) & 0xFF,
      (lastIPNum >>> 8) & 0xFF,
      lastIPNum & 0xFF
    ].join('.')
    
    // Determine if we need to exclude broadcast address (only for networks larger than /24)
    const excludeBroadcast = cidrNum < 24
    
    // Calculate all IPs in the block
    // Always exclude .0 (network address)
    // For networks larger than /24, also exclude the last IP (broadcast address)
    for (let i = 1; i < numIPs; i++) {
      const ipNum = networkNum + i
      const ip = [
        (ipNum >>> 24) & 0xFF,
        (ipNum >>> 16) & 0xFF,
        (ipNum >>> 8) & 0xFF,
        ipNum & 0xFF
      ].join('.')
      
      // Always exclude .0 IPs (network address)
      if (ip.endsWith('.0')) {
        continue
      }
      
      // For networks larger than /24, exclude the last IP (broadcast address)
      // The last IP ends with .256 in some cases, but we check for the actual broadcast IP
      if (excludeBroadcast && ip === lastIP) {
        continue
      }
      
      // Also check if IP ends with .256 (for networks larger than /24)
      if (excludeBroadcast && ip.endsWith('.256')) {
        continue
      }
      
      // Stop if we've reached the limit
      if (ips.length >= maxIPs) {
        break
      }
      
      ips.push(ip)
    }
    
    return ips
  }

  /**
   * Aktualisiert eine IP-Zuweisung nach User-Aktion (z.B. MAC erstellen, RDNS setzen)
   * Invalidiert auch den Block-Cache und erstellt einen Queue-Eintrag für späteren Sync
   */
  static async updateAssignmentAfterAction(
    serverName: string,
    ipAddress: string,
    updates: {
      macAddress?: string | null
      virtualMachineName?: string | null
      reverseDNS?: string | null
    },
    actionType?: string
  ): Promise<void> {
    console.log(`[OVH Cache] updateAssignmentAfterAction aufgerufen: serverName=${serverName}, ipAddress=${ipAddress}, actionType=${actionType}`)
    
    // Konvertiere virtualMachineName zu ovhVirtualMachineName für Prisma
    const prismaUpdates: any = {
      ...updates
    }
    if ('virtualMachineName' in prismaUpdates) {
      prismaUpdates.ovhVirtualMachineName = prismaUpdates.virtualMachineName
      delete prismaUpdates.virtualMachineName
    }
    console.log(`[OVH Cache] Prisma-Updates konvertiert:`, prismaUpdates)
    
    // Finde Block für diese IP
    const block = await prisma.iPv4Block.findFirst({
      where: {
        ovhServerName: serverName,
        isActive: true
      },
      include: {
        assignments: {
          where: {
            ipAddress: ipAddress
          }
        }
      }
    })

    if (!block) {
      console.error(`[OVH Cache] Block nicht gefunden für Server ${serverName} - erstelle Queue-Eintrag trotzdem`)
      // Erstelle trotzdem einen Queue-Eintrag, auch ohne Block
      try {
        await this.createQueueEntry(serverName, ipAddress, null, actionType)
      } catch (queueError: any) {
        // Fehler wird bereits in createQueueEntry geloggt
        console.error(`[OVH Cache] Queue-Erstellung fehlgeschlagen (ohne Block) für IP ${ipAddress}`)
      }
      return
    }
    
    console.log(`[OVH Cache] Block gefunden: ${block.id} (${block.network})`)

    const assignment = block.assignments[0]

    if (assignment) {
      // Aktualisiere bestehende Assignment
      await prisma.iPv4Assignment.update({
        where: { id: assignment.id },
        data: {
          ...prismaUpdates,
          lastOvhSync: new Date()
        }
      })
    } else {
      // Erstelle neue Assignment
      await prisma.iPv4Assignment.create({
        data: {
          ipAddress,
          subnetMask: block.subnetMask,
          gateway: block.gateway,
          ...prismaUpdates,
          lastOvhSync: new Date(),
          ipv4BlockId: block.id
        }
      })
    }

    // WICHTIG: Invalidiere Block-Cache, damit Änderungen sofort sichtbar sind
    // Setze lastOvhSync auf einen Zeitpunkt in der Vergangenheit, damit Cache als abgelaufen gilt
    const pastDate = new Date(Date.now() - (CACHE_VALIDITY_MINUTES + 1) * 60 * 1000)
    await prisma.iPv4Block.update({
      where: { id: block.id },
      data: {
        lastOvhSync: pastDate
      }
    })
    
    // Erstelle Queue-Eintrag für späteren IP-spezifischen Sync (nach 2-3 Minuten)
    // WICHTIG: Queue-Eintrag IMMER erstellen, auch wenn Block-Suche fehlschlägt
    try {
      await this.createQueueEntry(serverName, ipAddress, block?.network || null, actionType)
    } catch (queueError: any) {
      // Fehler wird bereits in createQueueEntry geloggt
      console.error(`[OVH Cache] Queue-Erstellung fehlgeschlagen für IP ${ipAddress}, aber DB-Update wurde durchgeführt`)
    }
    
    console.log(`[OVH Cache] Assignment für ${ipAddress} aktualisiert`)
  }

  /**
   * Erstellt oder aktualisiert einen Queue-Eintrag für IP-Sync
   * Wird separat aufgerufen, damit Fehler nicht die Hauptfunktion beeinflussen
   */
  private static async createQueueEntry(
    serverName: string,
    ipAddress: string,
    blockNetwork: string | null,
    actionType?: string
  ): Promise<void> {
    try {
      console.log(`[OVH Cache] Erstelle Queue-Eintrag: serverName=${serverName}, ipAddress=${ipAddress}, blockNetwork=${blockNetwork}`)
      
      // Prüfe ob bereits ein PENDING-Eintrag für diese IP existiert
      const existingQueue = await prisma.ovhSyncQueue.findFirst({
        where: {
          serverName: serverName,
          ipAddress: ipAddress,
          status: 'PENDING'
        }
      })

      if (!existingQueue) {
        // Erstelle neuen Queue-Eintrag für diese spezifische IP
        const delayMinutes = 2 // Standard: 2 Minuten Verzögerung
        const now = getCurrentDateTimeUTC()
        const scheduledAt = addMinutesUTC(now, delayMinutes)
        
        const queueEntry = await prisma.ovhSyncQueue.create({
          data: {
            serverName: serverName,
            ipAddress: ipAddress,
            blockNetwork: blockNetwork,
            actionType: actionType || 'AUTO_SYNC',
            delayMinutes: delayMinutes,
            scheduledAt: scheduledAt,
            status: 'PENDING'
          }
        })
        
        console.log(`[OVH Cache] ✅ Queue-Eintrag ERSTELLT: ID=${queueEntry.id}, IP=${ipAddress}, Server=${serverName}, ScheduledAt=${scheduledAt.toISOString()}`)
      } else {
        // Aktualisiere bestehenden Eintrag, falls scheduledAt noch in der Zukunft liegt
        const delayMinutes = 2
        const now = getCurrentDateTimeUTC()
        const scheduledAt = addMinutesUTC(now, delayMinutes)
        
        if (existingQueue.scheduledAt < scheduledAt) {
          await prisma.ovhSyncQueue.update({
            where: { id: existingQueue.id },
            data: {
              scheduledAt: scheduledAt,
              updatedAt: new Date()
            }
          })
          
          console.log(`[OVH Cache] ✅ Queue-Eintrag AKTUALISIERT: ID=${existingQueue.id}, IP=${ipAddress}, Neuer Zeitpunkt=${scheduledAt.toISOString()}`)
        } else {
          console.log(`[OVH Cache] Queue-Eintrag bereits vorhanden: ID=${existingQueue.id}, IP=${ipAddress}`)
        }
      }
    } catch (queueError: any) {
      // Queue-Fehler nicht kritisch - DB-Updates wurden bereits durchgeführt
      console.error(`[OVH Cache] ❌ FEHLER beim Erstellen des Queue-Eintrags für IP ${ipAddress}:`, queueError.message)
      console.error(`[OVH Cache] Queue-Fehler Stack:`, queueError.stack)
      console.error(`[OVH Cache] Queue-Fehler Details:`, {
        name: queueError.name,
        code: queueError.code,
        meta: queueError.meta,
        cause: queueError.cause
      })
      // Weiter machen, DB-Updates wurden bereits durchgeführt
      // Fehler wird geloggt, aber nicht geworfen, damit die Hauptfunktion nicht abbricht
    }
  }

  /**
   * Synchronisiert eine einzelne IP-Adresse von OVH (ohne den ganzen Server zu synchronisieren)
   * Ruft nur die Daten für diese spezifische IP ab (MAC-Adresse, Reverse DNS, VM-Name)
   */
  static async syncSingleIP(
    serverName: string,
    ipAddress: string,
    blockNetwork?: string
  ): Promise<void> {
    console.log(`[OVH Cache] Starte Single-IP-Sync für ${ipAddress} auf Server ${serverName}`)
    
    const client = createOVHClient()
    
    // Finde Block in DB
    const block = await prisma.iPv4Block.findFirst({
      where: {
        ovhServerName: serverName,
        isActive: true
      }
    })

    if (!block) {
      console.warn(`[OVH Cache] Block nicht gefunden für Server ${serverName}`)
      return
    }

    // 1. Suche nach MAC-Adresse für diese IP
    // Hole alle Virtual MACs und durchsuche nach der IP
    let macAddress: string | null = null
    let virtualMachineName: string | null = null
    
    try {
      const virtualMacs = await client.get(`/dedicated/server/${encodeURIComponent(serverName)}/virtualMac`) as string[]
      
      // Durchsuche alle MACs nach dieser IP
      for (const mac of virtualMacs) {
        try {
          const virtualAddresses = await client.get(`/dedicated/server/${encodeURIComponent(serverName)}/virtualMac/${encodeURIComponent(mac)}/virtualAddress`)
          const ips = Array.isArray(virtualAddresses) 
            ? virtualAddresses.map((v: any) => v.ipAddress || v.ip || v).filter(Boolean)
            : []
          
          if (ips.includes(ipAddress)) {
            macAddress = mac
            
            // Hole VM-Name für diese IP
            try {
              const vmDetails = await client.getVirtualMachineName(serverName, mac, ipAddress)
              virtualMachineName = vmDetails?.virtualMachineName || null
            } catch (error: any) {
              // 404 ist OK - bedeutet kein VM-Name gesetzt
              virtualMachineName = null
            }
            break
          }
        } catch (error: any) {
          // MAC existiert möglicherweise nicht mehr, überspringe
          continue
        }
      }
    } catch (error: any) {
      console.warn(`[OVH Cache] Fehler beim Abrufen der Virtual MACs: ${error.message}`)
    }

    // 2. Hole Reverse DNS für diese IP
    let reverseDNS: string | null = null
    try {
      // Wenn blockNetwork vorhanden, verwende es für RDNS-Abfrage
      const ipToQuery = blockNetwork || ipAddress
      const rdnsRecords = await client.getReverseDNS(ipToQuery, ipAddress)
      
      if (Array.isArray(rdnsRecords) && rdnsRecords.length > 0) {
        const record = rdnsRecords.find((r: any) => 
          (r.ipReverse || r.ip) === ipAddress
        )
        reverseDNS = record?.reverse || null
      } else if (rdnsRecords && typeof rdnsRecords === 'object' && !Array.isArray(rdnsRecords)) {
        // Single record
        if ((rdnsRecords.ipReverse || rdnsRecords.ip) === ipAddress) {
          reverseDNS = rdnsRecords.reverse || null
        }
      }
    } catch (error: any) {
      // 404 ist OK - bedeutet kein Reverse DNS gesetzt
      const errorStatus = error.statusCode || error.error || error.code
      if (errorStatus !== 404 && errorStatus !== '404') {
        console.warn(`[OVH Cache] Fehler beim Abrufen des Reverse DNS für ${ipAddress}: ${error.message}`)
      }
    }

    // 3. Aktualisiere DB für diese spezifische IP
    const assignment = await prisma.iPv4Assignment.findUnique({
      where: { ipAddress }
    })

    if (assignment) {
      // Aktualisiere bestehende Assignment
      await prisma.iPv4Assignment.update({
        where: { id: assignment.id },
        data: {
          macAddress: macAddress || assignment.macAddress,
          ovhMacAddress: macAddress || assignment.ovhMacAddress,
          ovhVirtualMachineName: virtualMachineName || assignment.ovhVirtualMachineName,
          reverseDNS: reverseDNS !== undefined ? reverseDNS : assignment.reverseDNS,
          lastOvhSync: new Date()
        }
      })
    } else {
      // Erstelle neue Assignment
      await prisma.iPv4Assignment.create({
        data: {
          ipAddress,
          subnetMask: block.subnetMask,
          gateway: block.gateway,
          macAddress: macAddress || null,
          ovhMacAddress: macAddress || null,
          ovhVirtualMachineName: virtualMachineName || null,
          reverseDNS: reverseDNS || null,
          lastOvhSync: new Date(),
          ipv4BlockId: block.id
        }
      })
    }

    // 4. Aktualisiere Block lastOvhSync (für Cache-Zwecke)
    await prisma.iPv4Block.update({
      where: { id: block.id },
      data: {
        lastOvhSync: new Date()
      }
    })

    console.log(`[OVH Cache] Single-IP-Sync abgeschlossen für ${ipAddress}: MAC=${macAddress || 'null'}, RDNS=${reverseDNS || 'null'}, VM=${virtualMachineName || 'null'}`)
  }
}

