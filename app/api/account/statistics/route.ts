import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Get user's active services count
    const activeServices = await prisma.service.findMany({ 
      where: { 
        userId: user.id,
        status: 'ACTIVE' 
      } 
    }).then((services: any[]) => services.length)
    
    // Get user's pending tickets count
    const pendingTickets = await prisma.ticket.findMany({ 
      where: { 
        userId: user.id,
      } 
    }).then((tickets: any[]) => tickets.filter(ticket => ticket.status !== 'CLOSED').length)
    
    // Get user's pending invoices count (UNPAID and OVERDUE)
    const pendingInvoices = await prisma.invoice.findMany({ 
      where: { 
        userId: user.id,
        status: { in: ['UNPAID', 'OVERDUE'] } 
      } 
    }).then((invoices: any[]) => invoices.length)

    const statistics = {
      activeServices,
      pendingTickets,
      pendingInvoices
    }

    return NextResponse.json({ statistics })
  } catch (error) {
    console.error('Get user statistics error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})