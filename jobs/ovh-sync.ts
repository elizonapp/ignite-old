/**
 * OVH Synchronisierungs-Job
 * Läuft täglich um 3 Uhr nachts und synchronisiert alle OVH-verwalteten IP-Blöcke
 * 
 * Verwendet den neuen OVHCacheService für vollständige Synchronisierung
 */

import { OVHCacheService } from '@/lib/ovh-cache'
import { prisma } from '@/lib/prisma'

async function main() {
  const startTime = new Date()
  console.log(`[OVH Sync Job] Starte Synchronisierung um ${startTime.toISOString()}`)
  
  try {
    // Alle Blöcke mit OVH-Server abrufen
    const ovhBlocks = await prisma.iPv4Block.findMany({
      where: {
        ovhServerName: { not: null },
        isActive: true
      },
      select: {
        id: true,
        network: true,
        ovhServerName: true
      }
    })
    
    if (ovhBlocks.length === 0) {
      console.log('[OVH Sync Job] Keine OVH-verwalteten Blöcke gefunden')
      return {
        success: true,
        message: 'Keine OVH-verwalteten Blöcke gefunden',
        stats: {
          blocksProcessed: 0,
          ipsProcessed: 0,
          duration: Date.now() - startTime.getTime()
        }
      }
    }
    
    const stats = {
      blocksProcessed: 0,
      ipsProcessed: 0,
      errors: 0
    }
    
    // Gruppiere Blöcke nach Server
    const blocksByServer = new Map<string, typeof ovhBlocks>()
    for (const block of ovhBlocks) {
      if (!block.ovhServerName) {
        console.warn(`[OVH Sync Job] Block ${block.id} hat keinen OVH-Server-Namen, überspringe`)
        continue
      }
      
      if (!blocksByServer.has(block.ovhServerName)) {
        blocksByServer.set(block.ovhServerName, [])
      }
      blocksByServer.get(block.ovhServerName)!.push(block)
    }
    
    // Synchronisiere jeden Server vollständig
    // Rate-Limiting wird im OVHSyncService gehandhabt (20 Requests, dann 15s Pause)
    for (const [serverName, blocks] of blocksByServer.entries()) {
      try {
        console.log(`[OVH Sync Job] Synchronisiere Server ${serverName} (${blocks.length} Blöcke)`)
        console.log(`[OVH Sync Job] Rate-Limiting: 20 Requests pro Batch, dann 15s Pause`)
        
        // Führe vollständigen Sync für diesen Server durch
        // Der Sync erfolgt in Etappen mit Rate-Limiting
        await OVHCacheService.performFullSync(serverName)
        
        stats.blocksProcessed += blocks.length
        console.log(`[OVH Sync Job] Server ${serverName} synchronisiert`)
      } catch (error: any) {
        console.error(`[OVH Sync Job] Fehler beim Synchronisieren von Server ${serverName}:`, error)
        stats.errors++
      }
    }
    
    const duration = Date.now() - startTime.getTime()
    
    console.log(`[OVH Sync Job] Synchronisierung abgeschlossen in ${duration}ms`)
    console.log(`[OVH Sync Job] Stats:`, stats)
    
    return {
      success: stats.errors === 0,
      message: `Synchronisiert: ${stats.blocksProcessed} Blöcke, ${stats.ipsProcessed} IPs`,
      stats: {
        ...stats,
        duration
      }
    }
  } catch (error: any) {
    console.error('[OVH Sync Job] Kritischer Fehler:', error)
    return {
      success: false,
      error: error.message || 'Unbekannter Fehler',
      stats: {
        blocksProcessed: 0,
        ipsProcessed: 0,
        errors: 1,
        duration: Date.now() - startTime.getTime()
      }
    }
  } finally {
    await prisma.$disconnect()
  }
}

// Direkt ausführen wenn als Script aufgerufen
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('ovh-sync.ts')) {
  main()
    .then(() => {
      console.log('[OVH Sync Job] Job erfolgreich abgeschlossen')
      process.exit(0)
    })
    .catch((error) => {
      console.error('[OVH Sync Job] Kritischer Fehler:', error)
      process.exit(1)
    })
}

