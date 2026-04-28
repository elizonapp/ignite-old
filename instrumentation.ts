/**
 * Next.js Instrumentation Hook
 * 
 * Diese Datei wird automatisch beim Server-Start geladen.
 * 
 * Dokumentation: https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */

export async function register() {
  // Scheduler wurde durch Crontab ersetzt
  // Jobs werden jetzt direkt als Scripts ausgeführt
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    console.log('[Instrumentation] Server-Start erkannt');
    console.log('[Instrumentation] Jobs werden über Crontab/Task Scheduler ausgeführt');
  }
}

