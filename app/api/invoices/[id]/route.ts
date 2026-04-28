import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

// GET /api/invoices/[id] - Get individual invoice
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Extract ID from URL
    const url = new URL(request.url)
    const id = url.pathname.split('/').pop()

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

    return NextResponse.json({
      success: true,
      invoice
    })

  } catch (error) {
    console.error('Get invoice error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// PUT /api/invoices/[id] - Update invoice (admin only)
export const PUT = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Only admins can update invoices
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Zugriff verweigert' },
        { status: 403 }
      )
    }

    // Extract ID from URL
    const url = new URL(request.url)
    const id = url.pathname.split('/').pop()

    if (!id) {
      return NextResponse.json(
        { error: 'Invoice ID is required' },
        { status: 400 }
      )
    }

    const { status, amount, description, dueDate } = await request.json()

    const invoice = await prisma.invoice.findUnique({
      where: { id }
    })

    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      )
    }

    const updateData: any = {}
    
    if (status !== undefined) {
      updateData.status = status
      if (status === 'PAID' && !invoice.paidAt) {
        updateData.paidAt = new Date()
      }
    }
    
    if (amount !== undefined) updateData.amount = amount
    if (description !== undefined) updateData.description = description
    if (dueDate !== undefined) updateData.dueDate = new Date(dueDate)

    const updatedInvoice = await prisma.invoice.update({
      where: { id },
      data: updateData
    })

    return NextResponse.json({
      success: true,
      message: 'Invoice updated successfully',
      invoice: updatedInvoice
    })

  } catch (error) {
    console.error('Update invoice error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})