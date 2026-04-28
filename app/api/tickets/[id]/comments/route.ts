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

      if (ticket.userId !== user.id && user.role !== 'ADMIN') {
        return NextResponse.json(
          { error: 'Zugriff verweigert' },
          { status: 403 }
        )
      }

      // Mock comments for demonstration
      const comments = [
        {
          id: '1',
          ticketId: id,
          userId: ticket.userId,
          content: ticket.description,
          isAdmin: false,
          createdAt: ticket.createdAt,
          author: {
            firstName: user.firstName || 'User',
            lastName: user.lastName || '',
            role: 'USER'
          }
        }
      ]

      // Add mock admin response if ticket is not new
      if (new Date().getTime() - new Date(ticket.createdAt).getTime() > 3600000) { // 1 hour old
        comments.push({
          id: '2',
          ticketId: id,
          userId: 'admin',
          content: 'Thank you for contacting us. Our technical team is looking into this issue and will provide an update shortly.',
          isAdmin: true,
          createdAt: new Date(new Date(ticket.createdAt).getTime() + 1800000), // 30 min after ticket
          author: {
            firstName: 'Support',
            lastName: 'Team',
            role: 'ADMIN'
          }
        })
      }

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

      if (!content || content.trim().length === 0) {
        return NextResponse.json(
          { error: 'Comment content is required' },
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

      if (ticket.userId !== user.id && user.role !== 'ADMIN') {
        return NextResponse.json(
          { error: 'Zugriff verweigert' },
          { status: 403 }
        )
      }

      // Create comment (mock implementation)
      const comment = {
        id: Date.now().toString(),
        ticketId: id,
        userId: user.id,
        content: content.trim(),
        isAdmin: user.role === 'ADMIN',
        createdAt: new Date(),
        author: {
          firstName: user.firstName || 'User',
          lastName: user.lastName || '',
          role: user.role
        }
      }

      // Update ticket status to in progress if it's the first admin response
      if (user.role === 'ADMIN' && ticket.status === 'OPEN') {
        await prisma.ticket.update({
          where: { id },
          data: { status: 'IN_PROGRESS' }
        })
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