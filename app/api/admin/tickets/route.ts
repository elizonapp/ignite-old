import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Only admins and support can create tickets for other users
    if (user.role !== 'ADMIN' && user.role !== 'SUPPORT') {
      return NextResponse.json(
        { error: 'Access denied. Admin or support role required.' },
        { status: 403 }
      )
    }

    const { userId, title, description, priority, category, assignedTo } = await request.json()

    if (!userId || !title || !description) {
      return NextResponse.json(
        { error: 'User ID, title and description are required' },
        { status: 400 }
      )
    }

    // Verify the target user exists
    const targetUser = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!targetUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // If assignedTo is provided, verify the assignee exists and has appropriate role
    if (assignedTo) {
      const assignee = await prisma.user.findUnique({
        where: { id: assignedTo }
      })

      if (!assignee || (assignee.role !== 'ADMIN' && assignee.role !== 'SUPPORT')) {
        return NextResponse.json(
          { error: 'Invalid assignee. Must be admin or support staff.' },
          { status: 400 }
        )
      }
    }

    const ticket = await prisma.ticket.create({
      data: {
        userId,
        title,
        description,
        priority: priority || 'MEDIUM',
        category: category || 'General',
        status: 'OPEN',
        assignedTo: assignedTo || null
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        },
        assignee: assignedTo ? {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        } : false
      }
    })

    return NextResponse.json({
      message: 'Ticket created successfully for user',
      ticket
    })
  } catch (error) {
    console.error('Admin create ticket error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})