import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { emailService } from '@/lib/email'
import { sevdeskService } from '@/lib/sevdesk'
import { InvoiceQueueService } from '@/lib/invoiceQueue'

export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const invoices = await prisma.invoice.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    })

    // Get queued invoices for the user
    const queuedInvoices = await prisma.invoiceQueue.findMany({
      where: { 
        userId: user.id,
        status: { in: ['PENDING', 'PROCESSING', 'FAILED'] }
      },
      orderBy: { createdAt: 'desc' }
    })

    // Add SevDesk sync status to each invoice
    const invoicesWithSyncStatus = invoices.map((invoice: any) => ({
      ...invoice,
      sevdeskSynced: !!(invoice as any).sevdeskId,
      sevdeskConfigured: sevdeskService.isConfigured()
    }))

    return NextResponse.json({ 
      invoices: invoicesWithSyncStatus,
      queuedInvoices,
      sevdeskConfigured: sevdeskService.isConfigured() 
    })
  } catch (error) {
    console.error('Get invoices error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { amount, description, items, dueDate } = await request.json()

    if (!amount || !description) {
      return NextResponse.json(
        { error: 'Amount and description are required' },
        { status: 400 }
      )
    }

    const invoiceData = {
      userId: user.id,
      amount,
      description,
      items: items || [],
      dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
    }

    // Check if SevDesk is configured and available
    if (!sevdeskService.isConfigured()) {
      // Queue the invoice for later processing when SevDesk becomes available
      console.log('SevDesk not configured, queuing invoice for later processing')
      
      const queueItem = await InvoiceQueueService.queueInvoice(invoiceData)
      
      return NextResponse.json({
        message: 'Invoice queued for processing when SevDesk connection is available',
        queued: true,
        queueId: queueItem.id,
        estimatedProcessingTime: 'When SevDesk connection is restored'
      })
    }

    // Test SevDesk connection before proceeding
    const connectionTest = await sevdeskService.testConnection()
    if (!connectionTest.success) {
      console.log('SevDesk connection failed, queuing invoice:', connectionTest.error)
      
      const queueItem = await InvoiceQueueService.queueInvoice(invoiceData)
      
      return NextResponse.json({
        message: 'SevDesk connection unavailable, invoice queued for processing',
        queued: true,
        queueId: queueItem.id,
        sevdeskError: connectionTest.error,
        estimatedProcessingTime: 'When SevDesk connection is restored'
      })
    }

    // SevDesk is available, proceed with direct creation
    // Generate invoice number
    const invoiceCount = await prisma.invoice.findMany({}).then((invoices: any[]) => invoices.length)
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(invoiceCount + 1).padStart(3, '0')}`

    const dbInvoiceData = {
      userId: user.id,
      number: invoiceNumber,
      amount,
      description,
      items: JSON.stringify(items || []),
      dueDate: invoiceData.dueDate,
      status: 'UNPAID' as const
    }

    let sevdeskInvoiceId: number | null = null;

    try {
      console.log('Creating invoice in SevDesk...');
      const sevdeskInvoice = await sevdeskService.createInvoice(dbInvoiceData, user);
      sevdeskInvoiceId = sevdeskInvoice.id;
      
      // Add items if they exist
      if (sevdeskInvoiceId && items && Array.isArray(items) && items.length > 0) {
        await sevdeskService.addInvoiceItems(sevdeskInvoiceId, items);
      }

      console.log(`Invoice created in SevDesk with ID: ${sevdeskInvoiceId}`);
    } catch (sevdeskError) {
      console.error('Failed to create invoice in SevDesk:', sevdeskError);
      
      // Queue the invoice instead of creating it locally without SevDesk
      const queueItem = await InvoiceQueueService.queueInvoice(invoiceData)
      
      return NextResponse.json({
        message: 'SevDesk operation failed, invoice queued for retry',
        queued: true,
        queueId: queueItem.id,
        sevdeskError: sevdeskError instanceof Error ? sevdeskError.message : 'Unknown SevDesk error',
        estimatedProcessingTime: 'Next queue processing cycle'
      })
    }

    // Create invoice in local database with SevDesk ID
    const invoiceCreateData: any = {
      ...dbInvoiceData,
      sevdeskId: sevdeskInvoiceId
    };

    const invoice = await prisma.invoice.create({
      data: invoiceCreateData
    })

    // Send invoice email notification
    try {
      await emailService.sendInvoiceEmail({
        email: user.email,
        invoiceNumber: invoice.number,
        amount: invoice.amount,
        dueDate: invoice.dueDate.toLocaleDateString(),
        userName: user.firstName || user.username || undefined
      })
    } catch (emailError) {
      console.error('Failed to send invoice email:', emailError)
      // Continue with success response as invoice was created successfully
    }

    return NextResponse.json({
      message: 'Invoice created successfully',
      invoice: {
        ...invoice,
        sevdeskSynced: true
      }
    })
  } catch (error) {
    console.error('Create invoice error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})