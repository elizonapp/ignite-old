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
        where: { id },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true
            }
          },
          assignee: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true
            }
          },
          comments: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  firstName: true,
                  lastName: true,
                  role: true
                }
              }
            },
            orderBy: { createdAt: 'asc' }
          },
          attachments: true
        }
      })

      if (!ticket) {
        return NextResponse.json(
          { error: 'Ticket not found' },
          { status: 404 }
        )
      }

      // Check if user owns this ticket or is admin/support
      if (ticket.userId !== user.id && user.role !== 'ADMIN' && user.role !== 'SUPPORT') {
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
      const { status, priority, assignedTo } = await req.json()

      const ticket = await prisma.ticket.findUnique({
        where: { id }
      })

      if (!ticket) {
        return NextResponse.json(
          { error: 'Ticket not found' },
          { status: 404 }
        )
      }

      // Check permissions - only admin/support can assign tickets or change status
      if (ticket.userId !== user.id && user.role !== 'ADMIN' && user.role !== 'SUPPORT') {
        return NextResponse.json(
          { error: 'Zugriff verweigert' },
          { status: 403 }
        )
      }

      // Only admin/support can assign tickets
      if (assignedTo !== undefined && user.role !== 'ADMIN' && user.role !== 'SUPPORT') {
        return NextResponse.json(
          { error: 'Only admin/support can assign tickets' },
          { status: 403 }
        )
      }

      const updateData: any = {}
      if (status) updateData.status = status
      if (priority) updateData.priority = priority
      if (assignedTo !== undefined) updateData.assignedTo = assignedTo
      if (status === 'CLOSED') updateData.closedAt = new Date()

      const updatedTicket = await prisma.ticket.update({
        where: { id },
        data: updateData,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true
            }
          },
          assignee: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true
            }
          }
        }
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