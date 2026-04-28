/**
 * IP-Assignment Service
 * Verwaltet automatische IP- und MAC-Zuweisungen bei Bestellungen
 */

import { prisma } from './prisma'
import { OVHSyncService } from './ovh-sync'
import { createOVHClient } from './ovh'

export class IPAssignmentService {
  /**
   * Weist automatisch eine IP und MAC für einen Proxmox-Service zu
   */
  static async assignIPForProxmoxService(serviceId: string, productId?: string): Promise<string | null> {
    try {
      // Service abrufen
      const service = await prisma.service.findUnique({
        where: { id: serviceId },
        include: {
          user: true,
          product: productId ? undefined : true
        }
      })
      
      if (!service) {
        throw new Error(`Service ${serviceId} nicht gefunden`)
      }
      
      // Produkt-Informationen abrufen
      const product = productId 
        ? await prisma.product.findUnique({ where: { id: productId } })
        : service.product
      
      if (!product) {
        throw new Error('Produkt nicht gefunden')
      }
      
      // Prüfen ob Produkt eine IP-Block-Konfiguration hat
      const config = JSON.parse(product.configuration || '{}')
      const ipBlockId = config.ipBlockId || config.ovhBlockId
      
      if (!ipBlockId) {
        console.log(`[IP Assignment] Produkt ${product.id} hat keine IP-Block-Konfiguration`)
        return null
      }
      
      // IP-Block abrufen
      const ipBlock = await prisma.iPv4Block.findUnique({
        where: { id: ipBlockId }
      })
      
      if (!ipBlock) {
        throw new Error(`IP-Block ${ipBlockId} nicht gefunden`)
      }
      
      // Freie IP im Block finden
      const freeIP = await OVHSyncService.findFreeIPInBlock(ipBlockId)
      
      if (!freeIP) {
        throw new Error(`Keine freie IP in Block ${ipBlock.network} verfügbar`)
      }
      
      // MAC-Adresse generieren
      const macAddress = OVHSyncService.generateMACAddress()
      
      // MAC bei OVH erstellen
      if (ipBlock.ovhServerName) {
        try {
          await OVHSyncService.createOVHMacForIP(ipBlock.ovhServerName, freeIP)
        } catch (error: any) {
          console.error(`[IP Assignment] Fehler beim Erstellen der OVH-MAC:`, error)
          // Weiter mit DB-Erstellung, auch wenn OVH fehlschlägt
        }
      }
      
      // IP-Zuweisung erstellen
      const assignment = await prisma.iPv4Assignment.create({
        data: {
          ipv4BlockId: ipBlockId,
          serviceId: serviceId,
          userId: service.userId,
          ipAddress: freeIP,
          subnetMask: ipBlock.subnetMask,
          gateway: ipBlock.gateway,
          macAddress: macAddress,
          isActive: true,
          ovhMacAddress: ipBlock.ovhServerName ? macAddress : null,
          lastOvhSync: ipBlock.ovhServerName ? new Date() : undefined,
          assignedAt: new Date()
        }
      })
      
      // Service-Konfiguration aktualisieren
      const serviceConfig = JSON.parse(service.configuration || '{}')
      await prisma.service.update({
        where: { id: serviceId },
        data: {
          configuration: JSON.stringify({
            ...serviceConfig,
            ipAssignmentId: assignment.id,
            ipAddress: freeIP,
            macAddress: macAddress,
            gateway: ipBlock.gateway,
            subnetMask: ipBlock.subnetMask
          })
        }
      })
      
      console.log(`[IP Assignment] IP ${freeIP} mit MAC ${macAddress} für Service ${serviceId} zugewiesen`)
      
      return assignment.id
    } catch (error: any) {
      console.error(`[IP Assignment] Fehler bei IP-Zuweisung für Service ${serviceId}:`, error)
      throw error
    }
  }
  
  /**
   * Weist automatisch eine IP und MAC für einen dedizierten Server zu
   */
  static async assignIPForDedicatedServer(orderId: string): Promise<string | null> {
    try {
      // Order abrufen
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          user: true,
          product: true
        }
      })
      
      if (!order) {
        throw new Error(`Order ${orderId} nicht gefunden`)
      }
      
      // Prüfen ob Produkt eine IP-Block-Konfiguration hat
      const config = JSON.parse(order.product.configuration || '{}')
      const ipBlockId = config.ipBlockId || config.ovhBlockId
      
      if (!ipBlockId) {
        console.log(`[IP Assignment] Produkt ${order.product.id} hat keine IP-Block-Konfiguration`)
        return null
      }
      
      // IP-Block abrufen
      const ipBlock = await prisma.iPv4Block.findUnique({
        where: { id: ipBlockId }
      })
      
      if (!ipBlock) {
        throw new Error(`IP-Block ${ipBlockId} nicht gefunden`)
      }
      
      // Freie IP im Block finden
      const freeIP = await OVHSyncService.findFreeIPInBlock(ipBlockId)
      
      if (!freeIP) {
        throw new Error(`Keine freie IP in Block ${ipBlock.network} verfügbar`)
      }
      
      // MAC-Adresse generieren
      const macAddress = OVHSyncService.generateMACAddress()
      
      // MAC bei OVH erstellen
      if (ipBlock.ovhServerName) {
        try {
          await OVHSyncService.createOVHMacForIP(ipBlock.ovhServerName, freeIP)
        } catch (error: any) {
          console.error(`[IP Assignment] Fehler beim Erstellen der OVH-MAC:`, error)
          // Weiter mit DB-Erstellung, auch wenn OVH fehlschlägt
        }
      }
      
      // IP-Zuweisung erstellen (ohne Service, da Order noch nicht erfüllt)
      const assignment = await prisma.iPv4Assignment.create({
        data: {
          ipv4BlockId: ipBlockId,
          userId: order.userId,
          ipAddress: freeIP,
          subnetMask: ipBlock.subnetMask,
          gateway: ipBlock.gateway,
          macAddress: macAddress,
          isActive: true,
          ovhMacAddress: ipBlock.ovhServerName ? macAddress : null,
          lastOvhSync: ipBlock.ovhServerName ? new Date() : undefined,
          notes: `Dedizierter Server - Order ${orderId}`,
          assignedAt: new Date()
        }
      })
      
      // Order aktualisieren mit IP-Informationen
      await prisma.order.update({
        where: { id: orderId },
        data: {
          ipAddress: freeIP,
          notes: `IP: ${freeIP}, MAC: ${macAddress} - ${order.notes || ''}`.trim()
        }
      })
      
      console.log(`[IP Assignment] IP ${freeIP} mit MAC ${macAddress} für Order ${orderId} zugewiesen`)
      
      return assignment.id
    } catch (error: any) {
      console.error(`[IP Assignment] Fehler bei IP-Zuweisung für Order ${orderId}:`, error)
      throw error
    }
  }
  
  /**
   * Löscht MAC-Adresse bei Service-Kündigung
   */
  static async releaseIPForService(serviceId: string): Promise<void> {
    try {
      // Service abrufen
      const service = await prisma.service.findUnique({
        where: { id: serviceId },
        include: {
          user: true
        }
      })
      
      if (!service) {
        console.warn(`[IP Assignment] Service ${serviceId} nicht gefunden`)
        return
      }
      
      // IP-Zuweisungen des Services abrufen
      const assignments = await prisma.iPv4Assignment.findMany({
        where: {
          serviceId: serviceId,
          isActive: true
        },
        include: {
          ipv4Block: true
        }
      })
      
      // Jede IP-Zuweisung freigeben
      for (const assignment of assignments) {
        // MAC bei OVH löschen
        if (assignment.ipv4Block.ovhServerName && assignment.macAddress) {
          try {
            await OVHSyncService.deleteOVHMac(
              assignment.ipv4Block.ovhServerName,
              assignment.macAddress,
              assignment.ipAddress
            )
          } catch (error: any) {
            console.error(`[IP Assignment] Fehler beim Löschen der OVH-MAC:`, error)
            // Weiter mit DB-Update, auch wenn OVH fehlschlägt
          }
        }
        
        // IP-Zuweisung als inaktiv markieren
        await prisma.iPv4Assignment.update({
          where: { id: assignment.id },
          data: {
            isActive: false,
            releasedAt: new Date(),
            serviceId: null // Service-Verbindung trennen
          }
        })
      }
      
      console.log(`[IP Assignment] ${assignments.length} IP(s) für Service ${serviceId} freigegeben`)
    } catch (error: any) {
      console.error(`[IP Assignment] Fehler beim Freigeben der IPs für Service ${serviceId}:`, error)
      throw error
    }
  }
}

