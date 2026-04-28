import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { sevdeskService } from '@/lib/sevdesk'

// POST /api/invoices/[id]/sevdesk - Sync invoice with SevDesk
export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Extract ID from URL
    const url = new URL(request.url)
    const pathParts = url.pathname.split('/')
    const id = pathParts[pathParts.indexOf('invoices') + 1]

    if (!id) {
      return NextResponse.json(
        { error: 'Invoice ID is required' },
        { status: 400 }
      )
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id }
    })

    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      )
    }

    // Only allow access to own invoices unless admin
    if (user.role !== 'ADMIN' && invoice.userId !== user.id) {
      return NextResponse.json(
        { error: 'Zugriff verweigert' },
        { status: 403 }
      )
    }

    if (!sevdeskService.isConfigured()) {
      return NextResponse.json(
        { error: 'SevDesk integration not configured' },
        { status: 503 }
      )
    }

    try {
      // Create invoice in SevDesk
      const sevdeskInvoice = await sevdeskService.createInvoice(invoice, user)
      
      // Add items if they exist
      if (invoice.items) {
        const items = typeof invoice.items === 'string' 
          ? JSON.parse(invoice.items) 
          : invoice.items;
        
        if (Array.isArray(items) && items.length > 0) {
          await sevdeskService.addInvoiceItems(sevdeskInvoice.id, items)
        }
      }

      // Update local invoice with SevDesk ID
      try {
        await (prisma.invoice as any).update({
          where: { id },
          data: { sevdeskId: sevdeskInvoice.id }
        });
      } catch (updateError) {
        console.warn('Failed to update invoice with SevDesk ID:', updateError);
      }

      return NextResponse.json({
        success: true,
        message: 'Invoice synced with SevDesk successfully',
        sevdeskInvoiceId: sevdeskInvoice.id
      })

    } catch (sevdeskError) {
      console.error('SevDesk sync error:', sevdeskError)
      return NextResponse.json(
        { error: 'Failed to sync invoice with SevDesk' },
        { status: 500 }
      )
    }

  } catch (error) {
    console.error('SevDesk integration error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// GET /api/invoices/[id]/sevdesk - Check SevDesk sync status
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    return NextResponse.json({
      success: true,
      configured: sevdeskService.isConfigured(),
      message: sevdeskService.isConfigured() 
        ? 'SevDesk integration is configured' 
        : 'SevDesk integration is not configured'
    })
  } catch (error) {
    console.error('SevDesk status check error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})