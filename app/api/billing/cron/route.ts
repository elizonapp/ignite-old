import { NextRequest, NextResponse } from 'next/server'
import { BillingService } from '@/lib/billing'
import { InvoiceQueueService } from '@/lib/invoiceQueue'

// This API endpoint should be called by a cron job (e.g., every hour)
// It handles billing cycles, overdue invoices, and service lifecycle management
export async function POST(request: NextRequest) {
  try {
    // Verify the request is from a trusted source (cron job)
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET || 'dev-secret'
    
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Nicht autorisiert' },
        { status: 401 }
      )
    }

    console.log('Starting billing cron job...')

    // Process pending invoice queue
    const queueResult = await InvoiceQueueService.processQueue()
    console.log(`✓ Processed invoice queue: ${queueResult.processed} processed, ${queueResult.failed} failed`)

    // Check for overdue invoices and handle service lifecycle
    await BillingService.checkOverdueInvoices()
    console.log('✓ Processed overdue invoices')

    // Generate recurring invoices for services
    await BillingService.generateRecurringInvoices()
    console.log('✓ Generated recurring invoices')

    return NextResponse.json({
      success: true,
      message: 'Abrechnungs-Cron-Job erfolgreich abgeschlossen',
      queueResult,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Billing cron job error:', error)
    return NextResponse.json(
      { 
        error: 'Abrechnungs-Cron-Job fehlgeschlagen',
        details: error instanceof Error ? error.message : 'Unbekannter Fehler'
      },
      { status: 500 }
    )
  }
}