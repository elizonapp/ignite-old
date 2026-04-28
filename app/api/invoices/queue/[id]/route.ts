import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { InvoiceQueueService } from '@/lib/invoiceQueue'

// DELETE /api/invoices/queue/[id] - Cancel a queued invoice
export const DELETE = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Extract ID from URL
    const url = new URL(request.url)
    const pathParts = url.pathname.split('/')
    const id = pathParts[pathParts.length - 1]

    if (!id) {
      return NextResponse.json(
        { error: 'Queue ID is required' },
        { status: 400 }
      )
    }

    await InvoiceQueueService.cancelQueuedInvoice(id, user.id)

    return NextResponse.json({
      message: 'Queued invoice cancelled successfully'
    })
  } catch (error) {
    console.error('Cancel queued invoice error:', error)
    
    if (error instanceof Error) {
      if (error.message === 'Queue item not found') {
        return NextResponse.json(
          { error: 'Queue item not found' },
          { status: 404 }
        )
      }
      if (error.message === 'Zugriff verweigert') {
        return NextResponse.json(
          { error: 'Zugriff verweigert' },
          { status: 403 }
        )
      }
      if (error.message === 'Cannot cancel completed invoice') {
        return NextResponse.json(
          { error: 'Cannot cancel completed invoice' },
          { status: 400 }
        )
      }
    }

    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/invoices/queue/[id] - Retry a failed queue item (admin only)
export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Only admin users can retry queue items
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Access denied. Admin role required.' },
        { status: 403 }
      )
    }

    // Extract ID from URL
    const url = new URL(request.url)
    const pathParts = url.pathname.split('/')
    const id = pathParts[pathParts.length - 1]

    if (!id) {
      return NextResponse.json(
        { error: 'Queue ID is required' },
        { status: 400 }
      )
    }

    await InvoiceQueueService.retryQueueItem(id)

    return NextResponse.json({
      message: 'Queue item reset for retry'
    })
  } catch (error) {
    console.error('Retry queue item error:', error)
    
    if (error instanceof Error) {
      if (error.message === 'Queue item not found') {
        return NextResponse.json(
          { error: 'Queue item not found' },
          { status: 404 }
        )
      }
      if (error.message === 'Only failed items can be retried') {
        return NextResponse.json(
          { error: 'Only failed items can be retried' },
          { status: 400 }
        )
      }
    }

    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})