import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const tickets = await prisma.ticket.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ tickets })
  } catch (error) {
    console.error('Get tickets error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { title, description, category } = await request.json()

    // SECURITY FIX: Enhanced input validation
    if (!title || !description) {
      return NextResponse.json(
        { error: 'Titel und Beschreibung sind erforderlich' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Validate input length and content
    if (title.length > 200 || description.length > 5000) {
      return NextResponse.json(
        { error: 'Titel oder Beschreibung zu lang' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Sanitize input
    const sanitizedTitle = title.trim().substring(0, 200)
    const sanitizedDescription = description.trim().substring(0, 5000)
    const sanitizedCategory = category ? category.trim().substring(0, 50) : 'General'

    // SECURITY FIX: Validate category
    const allowedCategories = ['General', 'Technical', 'Billing', 'Account', 'Service']
    const finalCategory = allowedCategories.includes(sanitizedCategory) ? sanitizedCategory : 'General'

    const ticket = await prisma.ticket.create({
      data: {
        userId: user.id,
        title: sanitizedTitle,
        description: sanitizedDescription,
        priority: 'MEDIUM', // Default priority for user tickets - only admin/support can change
        category: finalCategory,
        status: 'OPEN'
      }
    })

    return NextResponse.json({
      message: 'Ticket erfolgreich erstellt',
      ticket
    })
  } catch (error) {
    console.error('Create ticket error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})