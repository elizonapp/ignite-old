/**
 * OVH Action Synchronisierungs-Job
 * Läuft alle 10 Sekunden und verarbeitet Queue-Einträge für OVH-Synchronisierungen
 * 
 * Verarbeitet alle PENDING Queue-Einträge, deren scheduledAt Zeit erreicht ist
 * und führt einen Delta-Sync durch, um die DB mit OVH zu synchronisieren
 */

import { OVHCacheService } from '@/lib/ovh-cache'
import { prisma } from '@/lib/prisma'

/**
 * Erstellt einen Date-Objekt mit aktueller UTC-Zeit
 * JavaScript Date speichert intern immer UTC, daher ist new Date() korrekt
 */
function getCurrentDateTimeUTC(): Date {
  // new Date() gibt immer die aktuelle UTC-Zeit zurück
  return new Date()
}

async function main() {
  const startTime = getCurrentDateTimeUTC()
  const now = getCurrentDateTimeUTC()
  
  console.log(`[OVH Action Sync] ========================================`)
  console.log(`[OVH Action Sync] Job gestartet um ${now.toISOString()} (UTC)`)
  console.log(`[OVH Action Sync] ========================================`)
  
  try {
    // Finde alle PENDING Queue-Einträge, deren scheduledAt Zeit erreicht ist
    // WICHTIG: MySQL speichert DateTime als UTC, Prisma interpretiert es auch als UTC
    // Daher müssen wir sicherstellen, dass beide Seiten UTC sind
    
    // Zuerst: Hole ALLE PENDING-Einträge und filtere dann in JavaScript
    // Das hilft beim Debugging, falls die Prisma-Query nicht korrekt funktioniert
    const allPendingItems = await prisma.ovhSyncQueue.findMany({
      where: {
        status: 'PENDING'
      },
      orderBy: {
        scheduledAt: 'asc'
      },
      take: 20 // Hole mehr Items für Debugging
    })
    
    // Filtere in JavaScript: scheduledAt <= now
    console.log(`[OVH Action Sync] 📊 Gefunden ${allPendingItems.length} PENDING-Einträge in der DB (gesamt)`)
    
    const queueItems = allPendingItems.filter(item => {
      const isDue = item.scheduledAt <= now
      if (!isDue) {
        const timeDiff = item.scheduledAt.getTime() - now.getTime()
        const secondsUntil = Math.round(timeDiff / 1000)
        const minutesUntil = Math.round(timeDiff / 1000 / 60)
        console.log(`[OVH Action Sync] ⏳ Item ${item.id} (${item.ipAddress}) noch nicht fällig: ${secondsUntil} Sekunden (${minutesUntil} Minuten)`)
        console.log(`[OVH Action Sync]   scheduledAt: ${item.scheduledAt.toISOString()}, now: ${now.toISOString()}`)
      } else {
        console.log(`[OVH Action Sync] ✅ Item ${item.id} (${item.ipAddress}) ist fällig und wird verarbeitet`)
      }
      return isDue
    }).slice(0, 10) // Max. 10 Items pro Durchlauf
    
    console.log(`[OVH Action Sync] 📋 Gefiltert: ${queueItems.length} fällige Items zur Verarbeitung`)
    
    console.log(`[OVH Action Sync] Query-Parameter: status='PENDING', scheduledAt <= ${now.toISOString()} (UTC)`)
    console.log(`[OVH Action Sync] Gefundene Queue-Einträge: ${queueItems.length}`)
    if (queueItems.length > 0) {
      console.log(`[OVH Action Sync] ✅ Queue-Einträge gefunden:`)
      queueItems.forEach(item => {
        console.log(`  - ${item.ipAddress} (${item.id}):`)
        console.log(`    scheduledAt: ${item.scheduledAt.toISOString()} (UTC)`)
        console.log(`    actionType: ${item.actionType || 'AUTO_SYNC'}`)
        console.log(`    serverName: ${item.serverName}`)
      })
    }
    
    if (queueItems.length === 0) {
      // Debug: Prüfe alle PENDING-Einträge
      const allPending = await prisma.ovhSyncQueue.findMany({
        where: {
          status: 'PENDING'
        },
        orderBy: {
          scheduledAt: 'asc'
        },
        take: 10
      })
      
      if (allPending.length > 0) {
        console.log(`[OVH Action Sync] ⚠️ Gefunden ${allPending.length} PENDING-Einträge, aber Query findet sie nicht:`)
        allPending.forEach(item => {
          const timeDiff = item.scheduledAt.getTime() - now.getTime()
          const minutesUntil = Math.round(timeDiff / 1000 / 60)
          const secondsUntil = Math.round(timeDiff / 1000)
          const isDue = item.scheduledAt <= now
          console.log(`  - ${item.ipAddress} (${item.id}):`)
          console.log(`    scheduledAt: ${item.scheduledAt.toISOString()} (UTC)`)
          console.log(`    now: ${now.toISOString()} (UTC)`)
          console.log(`    Differenz: ${secondsUntil} Sekunden (${minutesUntil} Minuten)`)
          console.log(`    ist fällig: ${isDue ? '✅ JA' : '❌ NEIN'}`)
          console.log(`    scheduledAt.getTime(): ${item.scheduledAt.getTime()}`)
          console.log(`    now.getTime(): ${now.getTime()}`)
          console.log(`    Vergleich (scheduledAt <= now): ${item.scheduledAt <= now}`)
        })
      } else {
        console.log(`[OVH Action Sync] Keine PENDING-Einträge in der Datenbank`)
      }
      
      return {
        success: true,
        message: 'Keine Queue-Einträge zur Verarbeitung',
        stats: {
          processed: 0,
          errors: 0,
          duration: Date.now() - startTime.getTime()
        }
      }
    }
    
    const stats = {
      processed: 0,
      errors: 0,
      failed: 0
    }
    
    // Verarbeite jeden Queue-Eintrag
    for (const item of queueItems) {
      try {
        // Markiere als PROCESSING
        await prisma.ovhSyncQueue.update({
          where: { id: item.id },
          data: {
            status: 'PROCESSING',
            retryCount: { increment: 1 }
          }
        })
        
        console.log(`[OVH Action Sync] Verarbeite Queue-Eintrag ${item.id} für IP ${item.ipAddress} auf Server ${item.serverName} (Aktion: ${item.actionType || 'AUTO_SYNC'})`)
        
        // Führe Single-IP-Sync durch (nur diese eine IP, nicht der ganze Server)
        await OVHCacheService.syncSingleIP(item.serverName, item.ipAddress, item.blockNetwork || undefined)
        
        // Markiere als COMPLETED
        await prisma.ovhSyncQueue.update({
          where: { id: item.id },
          data: {
            status: 'COMPLETED',
            processedAt: new Date()
          }
        })
        
        stats.processed++
        console.log(`[OVH Action Sync] Queue-Eintrag ${item.id} erfolgreich verarbeitet`)
        
      } catch (error: any) {
        const errorMessage = error.message || 'Unbekannter Fehler'
        console.error(`[OVH Action Sync] Fehler beim Verarbeiten von Queue-Eintrag ${item.id}:`, errorMessage)
        
        // Prüfe ob max Retries erreicht
        if (item.retryCount + 1 >= item.maxRetries) {
          // Markiere als FAILED
          await prisma.ovhSyncQueue.update({
            where: { id: item.id },
            data: {
              status: 'FAILED',
              lastError: errorMessage,
              processedAt: new Date()
            }
          })
          stats.failed++
        } else {
          // Setze zurück auf PENDING für Retry
          // Erhöhe scheduledAt um 2 Minuten für Retry
          const retryScheduledAt = new Date(now.getTime() + 2 * 60 * 1000)
          await prisma.ovhSyncQueue.update({
            where: { id: item.id },
            data: {
              status: 'PENDING',
              lastError: errorMessage,
              scheduledAt: retryScheduledAt
            }
          })
          stats.errors++
          console.log(`[OVH Action Sync] Queue-Eintrag ${item.id} für Retry geplant für ${retryScheduledAt.toISOString()}`)
        }
      }
    }
    
    const duration = Date.now() - startTime.getTime()
    
    if (stats.processed > 0 || stats.errors > 0 || stats.failed > 0) {
      console.log(`[OVH Action Sync] Verarbeitung abgeschlossen in ${duration}ms`)
      console.log(`[OVH Action Sync] Stats: ${stats.processed} verarbeitet, ${stats.errors} Fehler (Retry), ${stats.failed} fehlgeschlagen`)
    }
    
    const result = {
      success: stats.failed === 0,
      message: `Verarbeitet: ${stats.processed} erfolgreich, ${stats.errors} Fehler (Retry), ${stats.failed} fehlgeschlagen`,
      stats: {
        ...stats,
        duration
      }
    }
    
    return result
  } catch (error: any) {
    console.error('[OVH Action Sync] Kritischer Fehler:', error)
    const errorResult = {
      success: false,
      error: error.message || 'Unbekannter Fehler',
      stats: {
        processed: 0,
        errors: 0,
        failed: 0,
        duration: Date.now() - startTime.getTime()
      }
    }
    
    throw error // Fehler werfen für Exit-Code
  } finally {
    // Prisma-Verbindung schließen
    await prisma.$disconnect()
  }
}

// Direkt ausführen wenn als Script aufgerufen
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('ovh-action-sync.ts')) {
  main()
    .then(() => {
      console.log('[OVH Action Sync] Job erfolgreich abgeschlossen')
      process.exit(0)
    })
    .catch((error) => {
      console.error('[OVH Action Sync] Kritischer Fehler:', error)
      process.exit(1)
    })
}

