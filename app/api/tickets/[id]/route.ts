import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    try {
      const ticket = await prisma.ticket.findUnique({
        where: { id }
      })

      if (!ticket) {
        return NextResponse.json(
          { error: 'Ticket not found' },
          { status: 404 }
        )
      }

      // Check if user owns this ticket or is admin
      if (ticket.userId !== user.id && user.role !== 'ADMIN') {
        return NextResponse.json(
          { error: 'Zugriff verweigert' },
          { status: 403 }
        )
      }

      return NextResponse.json({ ticket })
    } catch (error) {
      console.error('Get ticket error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    try {
      const { status, priority } = await req.json()

      const ticket = await prisma.ticket.findUnique({
        where: { id }
      })

      if (!ticket) {
        return NextResponse.json(
          { error: 'Ticket not found' },
          { status: 404 }
        )
      }

      // Check permissions
      if (ticket.userId !== user.id && user.role !== 'ADMIN' && user.role !== 'SUPPORT') {
        return NextResponse.json(
          { error: 'Zugriff verweigert' },
          { status: 403 }
        )
      }

      const updateData: any = {}

      // User permission restrictions: users can only close their own tickets
      if (ticket.userId === user.id && user.role !== 'ADMIN' && user.role !== 'SUPPORT') {
        // Regular users can only close tickets, no other status or priority changes
        if (status && status !== 'CLOSED') {
          return NextResponse.json(
            { error: 'Users can only close tickets. Other status changes require admin or support.' },
            { status: 403 }
          )
        }
        if (priority) {
          return NextResponse.json(
            { error: 'Priority changes require admin or support permissions.' },
            { status: 403 }
          )
        }
        // Allow closing only
        if (status === 'CLOSED') {
          updateData.status = status
          updateData.closedAt = new Date()
        }
      } else {
        // Admin/Support can update any field
        if (status) updateData.status = status
        if (priority) updateData.priority = priority
        if (status === 'CLOSED') updateData.closedAt = new Date()
      }

      // If no valid updates, return error
      if (Object.keys(updateData).length === 0) {
        return NextResponse.json(
          { error: 'No valid updates provided' },
          { status: 400 }
        )
      }

      const updatedTicket = await prisma.ticket.update({
        where: { id },
        data: updateData
      })

      return NextResponse.json({
        message: 'Ticket updated successfully',
        ticket: updatedTicket
      })
    } catch (error) {
      console.error('Update ticket error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}