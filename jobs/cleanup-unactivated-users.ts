/**
 * Cleanup inaktivierter Benutzer
 * Läuft täglich um 2 Uhr nachts und entfernt Benutzer, die:
 * - E-Mail nicht verifiziert haben (isEmailVerified = false)
 * - Vor mehr als 90 Tagen erstellt wurden
 * - Keine kritischen Daten haben
 */

import { prisma } from '@/lib/prisma';

// Konfiguration
const DAYS_THRESHOLD = 90;

interface CleanupStats {
  processed: number;
  deleted: number;
  skipped: number;
  errors: number;
}

async function log(message: string) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [cleanup-unactivated-users] ${message}`);
}

async function findUnactivatedUsers() {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - DAYS_THRESHOLD);
  
  await log(`Suche nach inaktivierten Benutzern vor ${cutoffDate.toISOString()}`);
  
  const users = await prisma.user.findMany({
    where: {
      isEmailVerified: false,
      createdAt: {
        lt: cutoffDate
      }
    },
    include: {
      services: true,
      invoices: true,
      tickets: true,
      transactions: true,
      files: true,
      _count: {
        select: {
          sessions: true,
          emailVerificationTokens: true,
          passwordResetTokens: true
        }
      }
    }
  });
  
  await log(`${users.length} inaktivierte Benutzer gefunden (älter als ${DAYS_THRESHOLD} Tage)`);
  return users;
}

async function checkUserSafetyForDeletion(user: any) {
  const hasServices = user.services && user.services.length > 0;
  const hasInvoices = user.invoices && user.invoices.length > 0;
  const hasTickets = user.tickets && user.tickets.length > 0;
  const hasTransactions = user.transactions && user.transactions.length > 0;
  const hasFiles = user.files && user.files.length > 0;
  
  const issues: string[] = [];
  
  if (hasServices) issues.push(`${user.services.length} Services`);
  if (hasInvoices) issues.push(`${user.invoices.length} Rechnungen`);
  if (hasTickets) issues.push(`${user.tickets.length} Tickets`);
  if (hasTransactions) issues.push(`${user.transactions.length} Transaktionen`);
  if (hasFiles) issues.push(`${user.files.length} Dateien`);
  
  const isSafeToDelete = issues.length === 0;
  
  return {
    safe: isSafeToDelete,
    issues: issues,
    relatedData: {
      sessions: user._count.sessions,
      emailVerificationTokens: user._count.emailVerificationTokens,
      passwordResetTokens: user._count.passwordResetTokens
    }
  };
}

async function deleteUser(user: any): Promise<boolean> {
  try {
    await prisma.user.delete({
      where: { id: user.id }
    });
    
    await log(`✅ Gelöscht: ${user.email} (${user.id}) - Erstellt: ${user.createdAt.toISOString()}`);
    return true;
  } catch (error) {
    await log(`❌ Fehler beim Löschen von ${user.email} (${user.id}): ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`);
    return false;
  }
}

async function cleanupUnactivatedUsers(): Promise<CleanupStats> {
  const stats: CleanupStats = {
    processed: 0,
    deleted: 0,
    skipped: 0,
    errors: 0
  };

  try {
    await log('Starte Cleanup von inaktivierten Benutzern');
    await log(`Schwellenwert: ${DAYS_THRESHOLD} Tage`);
    
    const users = await findUnactivatedUsers();
    
    if (users.length === 0) {
      await log('Keine inaktivierten Benutzer zum Bereinigen gefunden');
      return stats;
    }
    
    stats.processed = users.length;
    
    for (const user of users) {
      const safety = await checkUserSafetyForDeletion(user);
      
      if (!safety.safe) {
        await log(`⚠️  Überspringe ${user.email} (${user.id}) - hat kritische Daten: ${safety.issues.join(', ')}`);
        stats.skipped++;
        continue;
      }
      
      const success = await deleteUser(user);
      if (success) {
        stats.deleted++;
      } else {
        stats.errors++;
      }
    }
    
    await log('\n📊 Cleanup-Zusammenfassung:');
    await log(`   Verarbeitet: ${stats.processed}`);
    await log(`   Gelöscht: ${stats.deleted}`);
    await log(`   Übersprungen: ${stats.skipped}`);
    await log(`   Fehler: ${stats.errors}`);
    
  } catch (error) {
    await log(`💥 Kritischer Fehler beim Cleanup: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`);
    throw error;
  }

  return stats;
}

// Hauptfunktion
async function main() {
  try {
    const stats = await cleanupUnactivatedUsers();
    
    return {
      success: true,
      stats,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('[Cleanup Job] Job fehlgeschlagen:', error);
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unbekannter Fehler',
      timestamp: new Date().toISOString()
    };
  } finally {
    await prisma.$disconnect();
  }
}

// Direkt ausführen wenn als Script aufgerufen
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('cleanup-unactivated-users.ts')) {
  main()
    .then((result) => {
      if (result.success) {
        console.log('[Cleanup Job] Job erfolgreich abgeschlossen')
        process.exit(0)
      } else {
        console.error('[Cleanup Job] Job fehlgeschlagen:', result.error)
        process.exit(1)
      }
    })
    .catch((error) => {
      console.error('[Cleanup Job] Kritischer Fehler:', error)
      process.exit(1)
    })
}

