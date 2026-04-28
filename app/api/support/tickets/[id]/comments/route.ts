import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { logTicketReplied } from '@/lib/activity-logger'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    try {
      // Verify ticket access
      const ticket = await prisma.ticket.findUnique({
        where: { id }
      })

      if (!ticket) {
        return NextResponse.json(
          { error: 'Ticket not found' },
          { status: 404 }
        )
      }

      if (ticket.userId !== user.id && user.role !== 'ADMIN' && user.role !== 'SUPPORT') {
        return NextResponse.json(
          { error: 'Zugriff verweigert' },
          { status: 403 }
        )
      }

      const comments = await prisma.ticketComment.findMany({
        where: { ticketId: id },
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
      })

      return NextResponse.json({ comments })
    } catch (error) {
      console.error('Get ticket comments error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    try {
      const { content } = await req.json()

      if (!content || !content.trim()) {
        return NextResponse.json(
          { error: 'Content is required' },
          { status: 400 }
        )
      }

      // Verify ticket access
      const ticket = await prisma.ticket.findUnique({
        where: { id }
      })

      if (!ticket) {
        return NextResponse.json(
          { error: 'Ticket not found' },
          { status: 404 }
        )
      }

      if (ticket.userId !== user.id && user.role !== 'ADMIN' && user.role !== 'SUPPORT') {
        return NextResponse.json(
          { error: 'Zugriff verweigert' },
          { status: 403 }
        )
      }

      // Create the comment
      const comment = await prisma.ticketComment.create({
        data: {
          ticketId: id,
          userId: user.id,
          content: content.trim(),
          isAdmin: user.role === 'ADMIN' || user.role === 'SUPPORT'
        },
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
        }
      })

      // Update ticket status to in progress if it's the first admin/support response
      if ((user.role === 'ADMIN' || user.role === 'SUPPORT') && ticket.status === 'OPEN') {
        await prisma.ticket.update({
          where: { id },
          data: { status: 'IN_PROGRESS' }
        })
      }

      // Log activity when admin/support replies to ticket
      if (comment.isAdmin) {
        await logTicketReplied(ticket.userId, ticket.title, ticket.id)
      }

      return NextResponse.json({
        message: 'Comment added successfully',
        comment
      })
    } catch (error) {
      console.error('Add ticket comment error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}