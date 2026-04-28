import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { InvoiceQueueService } from '@/lib/invoiceQueue'
import { prisma } from '@/lib/prisma'

// GET /api/invoices/queue - Get user's queued invoices
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const queueItems = await prisma.invoiceQueue.findMany({
      where: { 
        userId: user.id 
      },
      orderBy: { 
        createdAt: 'desc' 
      }
    })

    const stats = await InvoiceQueueService.getQueueStats()

    return NextResponse.json({
      queueItems,
      stats: {
        userPending: queueItems.filter((item: any) => item.status === 'PENDING').length,
        userTotal: queueItems.length,
        globalStats: stats
      }
    })
  } catch (error) {
    console.error('Get invoice queue error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/invoices/queue - Manually trigger queue processing (admin only)
export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Only admin users can manually trigger queue processing
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Access denied. Admin role required.' },
        { status: 403 }
      )
    }

    const result = await InvoiceQueueService.processQueue()

    return NextResponse.json({
      message: 'Queue processing completed',
      result
    })
  } catch (error) {
    console.error('Process invoice queue error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})