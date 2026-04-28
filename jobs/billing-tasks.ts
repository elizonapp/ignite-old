/**
 * Billing Tasks Job: Abrechnungsaufgaben
 * 
 * Führt folgende Aufgaben aus:
 * - Verarbeitung der Rechnungswarteschlange
 * - Überprüfung überfälliger Rechnungen
 * - Generierung wiederkehrender Rechnungen
 * 
 * Läuft: Stündlich (via Crontab)
 */

import { prisma } from '@/lib/prisma';

interface BillingStats {
  queueProcessed: number;
  queueFailed: number;
  overdueChecked: number;
  recurringGenerated: number;
}

function log(message: string) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [Billing Tasks] ${message}`);
}

// ============================================================================
// Invoice Queue Service (aus lib/invoiceQueue.ts)
// ============================================================================

async function processQueue() {
  log('Starte Verarbeitung der Rechnungswarteschlange');
  
  const pendingJobs = await prisma.invoiceQueue.findMany({
    where: {
      status: 'PENDING'
    },
    orderBy: {
      createdAt: 'asc'
    },
    take: 10
  });

  let processed = 0;
  let failed = 0;

  for (const job of pendingJobs) {
    try {
      await prisma.invoiceQueue.update({
        where: { id: job.id },
        data: { 
          status: 'PROCESSING',
          retryCount: { increment: 1 }
        }
      });

      // Parse items from JSON string
      const items = JSON.parse(job.items || '[]');
      
      await createInvoiceFromQueue({
        userId: job.userId,
        items: items,
        dueDate: job.dueDate,
        description: job.description,
        amount: job.amount
      });

      await prisma.invoiceQueue.update({
        where: { id: job.id },
        data: { 
          status: 'COMPLETED',
          processedAt: new Date()
        }
      });

      processed++;
      log(`✅ Job ${job.id} erfolgreich verarbeitet`);

    } catch (error) {
      failed++;
      const errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler';
      
      log(`❌ Job ${job.id} fehlgeschlagen: ${errorMessage}`);

      const maxRetries = job.maxRetries || 5;
      const shouldRetry = job.retryCount < maxRetries;

      if (shouldRetry) {
        await prisma.invoiceQueue.update({
          where: { id: job.id },
          data: {
            status: 'PENDING',
            lastError: errorMessage
          }
        });
        log(`🔄 Job ${job.id} wird erneut versucht`);
      } else {
        await prisma.invoiceQueue.update({
          where: { id: job.id },
          data: {
            status: 'FAILED',
            lastError: errorMessage
          }
        });
        log(`⚠️  Job ${job.id} endgültig fehlgeschlagen nach ${job.retryCount} Versuchen`);
      }
    }
  }

  log(`Warteschlange verarbeitet: ${processed} erfolgreich, ${failed} fehlgeschlagen`);
  return { processed, failed };
}

async function createInvoiceFromQueue(payload: any) {
  // Implementierung aus invoiceQueue.ts
  const { userId, items, dueDate, serviceId } = payload;

  const totalAmount = items.reduce((sum: number, item: any) => sum + item.amount, 0);
  const itemsJson = JSON.stringify(items);

  // Generate invoice number
  const timestamp = Date.now();
  const invoiceNumber = `INV-${timestamp}`;

  const invoice = await prisma.invoice.create({
    data: {
      userId,
      number: invoiceNumber,
      amount: totalAmount,
      status: 'UNPAID',
      dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      description: `Invoice for ${items.length} item(s)`,
      items: itemsJson
    }
  });

  return invoice;
}

async function sendInvoiceEmail(payload: any) {
  // Email-Versand wird hier übersprungen oder delegiert
  log(`E-Mail-Versand für Rechnung ${payload.invoiceId} übersprungen (nicht implementiert)`);
}

// ============================================================================
// Billing Service (aus lib/billing.ts)
// ============================================================================

const defaultBillingConfig = {
  invoiceDueDays: 3,
  paymentGracePeriodDays: 3,
  suspensionDays: 1,
  expirationDays: 2,
  reminderDaysBefore: 5,
  cancellationDaysRequired: 7
};

async function checkOverdueInvoices() {
  log('Überprüfe überfällige Rechnungen');
  
  const now = new Date();
  
  const overdueInvoices = await prisma.invoice.findMany({
    where: {
      status: 'UNPAID',
      dueDate: {
        lt: now
      }
    },
    include: {
      user: true
    }
  });

  let checked = 0;

  for (const invoice of overdueInvoices) {
    checked++;
    
    await prisma.invoice.update({
      where: { id: invoice.id },
      data: { status: 'OVERDUE' }
    });

    log(`Rechnung ${invoice.id} als OVERDUE markiert`);

    // Parse items from JSON string
    const items = JSON.parse(invoice.items || '[]');
    
    if (items && items.length > 0) {
      for (const item of items) {
        if (item.serviceId) {
          const service = await prisma.service.findUnique({
            where: { id: item.serviceId },
            include: { product: true }
          });
          
          if (service) {
            const daysPastDue = Math.floor((now.getTime() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24));

            if (service.product.type === 'VPS') {
              if (daysPastDue >= defaultBillingConfig.suspensionDays && service.status === 'ACTIVE') {
                await prisma.service.update({
                  where: { id: service.id },
                  data: { status: 'SUSPENDED' }
                });
                log(`Service ${service.id} (VPS) SUSPENDED wegen überfälliger Zahlung`);
              }

              if (daysPastDue >= defaultBillingConfig.expirationDays && service.status === 'SUSPENDED') {
                await prisma.service.update({
                  where: { id: service.id },
                  data: { status: 'EXPIRED' }
                });
                
                log(`Service ${service.id} (VPS) EXPIRED wegen Nichtzahlung`);
              }
            }

            if (service.product.type === 'DEDICATED') {
              if (daysPastDue >= 7) {
                log(`⚠️  Dedicated Server ${service.id} ist 7+ Tage überfällig - Inkasso-Warnung erforderlich`);
              }
            }
          }
        }
      }
    } else {
      const daysPastDue = Math.floor((now.getTime() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysPastDue >= defaultBillingConfig.expirationDays) {
        await prisma.invoice.update({
          where: { id: invoice.id },
          data: { status: 'CANCELLED' }
        });
        log(`Rechnung ${invoice.id} nach ${daysPastDue} Tagen storniert`);
      }
    }
  }

  log(`${checked} überfällige Rechnungen überprüft`);
  return checked;
}

async function generateRecurringInvoices() {
  log('Generiere wiederkehrende Rechnungen');
  
  const now = new Date();
  const reminderDate = new Date();
  reminderDate.setDate(reminderDate.getDate() + defaultBillingConfig.reminderDaysBefore);

  const servicesToBill = await prisma.service.findMany({
    where: {
      status: 'ACTIVE',
      autoRenew: true,
      expiresAt: {
        lte: reminderDate
      }
    },
    include: {
      user: true,
      product: true
    }
  });

  let generated = 0;

  for (const service of servicesToBill) {
    // Get invoices for this user in the last 35 days
    const recentInvoices = await prisma.invoice.findMany({
      where: {
        userId: service.userId,
        createdAt: {
          gte: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000)
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Check if any recent invoice contains this service in items
    const hasRecentInvoice = recentInvoices.some(inv => {
      try {
        const items = JSON.parse(inv.items || '[]');
        return items.some((item: any) => item.serviceId === service.id);
      } catch {
        return false;
      }
    });

    if (!hasRecentInvoice) {
      const productConfig = JSON.parse(service.product.configuration || '{}');
      const amount = productConfig.monthlyPrice || service.product.basePrice;

      const dueDate = new Date(service.expiresAt);
      dueDate.setDate(dueDate.getDate() - defaultBillingConfig.invoiceDueDays);

      const timestamp = Date.now();
      const invoiceNumber = `INV-${timestamp}`;

      const invoiceItems = [{
        description: `Monatliche Abrechnung für ${service.name}`,
        amount: amount,
        serviceId: service.id
      }];

      const invoice = await prisma.invoice.create({
        data: {
          userId: service.userId,
          number: invoiceNumber,
          amount: amount,
          status: 'UNPAID',
          dueDate: dueDate,
          description: `Monatliche Abrechnung für ${service.name}`,
          items: JSON.stringify(invoiceItems)
        }
      });

      const newExpiresAt = new Date(service.expiresAt);
      newExpiresAt.setMonth(newExpiresAt.getMonth() + 1);

      await prisma.service.update({
        where: { id: service.id },
        data: { expiresAt: newExpiresAt }
      });

      generated++;
      log(`✅ Wiederkehrende Rechnung ${invoice.id} für Service ${service.id} erstellt`);
    }
  }

  log(`${generated} wiederkehrende Rechnungen generiert`);
  return generated;
}

// ============================================================================
// Job Hauptfunktion
// ============================================================================

async function runBillingTasks(): Promise<BillingStats> {
  const stats: BillingStats = {
    queueProcessed: 0,
    queueFailed: 0,
    overdueChecked: 0,
    recurringGenerated: 0
  };

  try {
    log('Starte Abrechnungsaufgaben');

    // 1. Warteschlange verarbeiten
    const queueResult = await processQueue();
    stats.queueProcessed = queueResult.processed;
    stats.queueFailed = queueResult.failed;

    // 2. Überfällige Rechnungen prüfen
    stats.overdueChecked = await checkOverdueInvoices();

    // 3. Wiederkehrende Rechnungen generieren
    stats.recurringGenerated = await generateRecurringInvoices();

    log('\n📊 Abrechnungs-Zusammenfassung:');
    log(`   Warteschlange verarbeitet: ${stats.queueProcessed}`);
    log(`   Warteschlange fehlgeschlagen: ${stats.queueFailed}`);
    log(`   Überfällige Rechnungen: ${stats.overdueChecked}`);
    log(`   Wiederkehrende Rechnungen: ${stats.recurringGenerated}`);

  } catch (error) {
    log(`💥 Kritischer Fehler bei Abrechnungsaufgaben: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`);
    throw error;
  }

  return stats;
}

// Hauptfunktion
async function main() {
  const startTime = new Date();
  console.log(`[Billing Tasks] ========================================`);
  console.log(`[Billing Tasks] Job gestartet um ${startTime.toISOString()}`);
  console.log(`[Billing Tasks] ========================================`);
  
  try {
    const stats = await runBillingTasks();
    
    const duration = Date.now() - startTime.getTime();
    console.log(`[Billing Tasks] Job erfolgreich abgeschlossen in ${duration}ms`);
    
    return {
      success: true,
      stats,
      duration,
      timestamp: startTime.toISOString()
    };
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler';
    console.error(`[Billing Tasks] Kritischer Fehler:`, errorMessage);
    
    return {
      success: false,
      error: errorMessage,
      timestamp: startTime.toISOString()
    };
  } finally {
    await prisma.$disconnect();
  }
}

// Direkt ausführen wenn als Script aufgerufen
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('billing-tasks.ts')) {
  main()
    .then((result) => {
      if (result.success) {
        console.log('[Billing Tasks] Job erfolgreich abgeschlossen');
        process.exit(0);
      } else {
        console.error('[Billing Tasks] Job fehlgeschlagen:', result.error);
        process.exit(1);
      }
    })
    .catch((error) => {
      console.error('[Billing Tasks] Unerwarteter Fehler:', error);
      process.exit(1);
    });
}

