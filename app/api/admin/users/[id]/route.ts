import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAdmin(async (req: NextRequest, user: any) => {
    try {
      if (!id) {
        return NextResponse.json(
          { error: 'Benutzer-ID ist erforderlich' },
          { status: 400 }
        )
      }

      const userData = await prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          balance: true,
          isActive: true,
          isEmailVerified: true,
          createdAt: true,
          lastLogin: true,
          services: {
            select: {
              id: true,
              name: true,
              type: true,
              status: true,
              createdAt: true,
              expiresAt: true
            }
          },
          invoices: {
            select: {
              id: true,
              number: true,
              amount: true,
              status: true,
              createdAt: true,
              dueDate: true
            },
            orderBy: { createdAt: 'desc' },
            take: 10
          },
          transactions: {
            select: {
              id: true,
              type: true,
              amount: true,
              status: true,
              description: true,
              createdAt: true
            },
            orderBy: { createdAt: 'desc' },
            take: 10
          }
        }
      })

      if (!userData) {
        return NextResponse.json(
          { error: 'Benutzer nicht gefunden' },
          { status: 404 }
        )
      }

      return NextResponse.json({ user: userData })
    } catch (error) {
      console.error('Get user error:', error)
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
  
  return withAdmin(async (req: NextRequest, user: any) => {
    try {
      const { isActive, role, balance, firstName, lastName } = await req.json()

      if (!id) {
        return NextResponse.json(
          { error: 'Benutzer-ID ist erforderlich' },
          { status: 400 }
        )
      }

      // SECURITY FIX: Prevent self-modification of critical fields
      if (id === user.id) {
        return NextResponse.json(
          { error: 'Eigenes Konto kann nicht über diesen Endpunkt geändert werden' },
          { status: 400 }
        )
      }

      // SECURITY FIX: Validate role changes
      if (role !== undefined && !['USER', 'ADMIN', 'SUPPORT'].includes(role)) {
        return NextResponse.json(
          { error: 'Ungültige Rolle angegeben' },
          { status: 400 }
        )
      }

      // SECURITY FIX: Validate balance changes
      if (balance !== undefined) {
        if (typeof balance !== 'number' || balance < 0 || balance > 10000) {
          return NextResponse.json(
            { error: 'Guthaben muss eine Zahl zwischen 0 und 10000 sein' },
            { status: 400 }
          )
        }
      }

      const updateData: any = {}
      if (isActive !== undefined) updateData.isActive = isActive
      if (role !== undefined) updateData.role = role
      if (balance !== undefined) updateData.balance = balance
      if (firstName !== undefined) updateData.firstName = firstName
      if (lastName !== undefined) updateData.lastName = lastName

      const updatedUser = await prisma.user.update({
        where: { id },
        data: updateData,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          balance: true,
          isActive: true,
          isEmailVerified: true,
          createdAt: true,
          lastLogin: true
        }
      })

      return NextResponse.json({
        message: 'Benutzer erfolgreich aktualisiert',
        user: updatedUser
      })
    } catch (error) {
      console.error('Update user error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAdmin(async (req: NextRequest, user: any) => {
    try {
      if (!id) {
        return NextResponse.json(
          { error: 'Benutzer-ID ist erforderlich' },
          { status: 400 }
        )
      }

      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { id },
        select: { id: true, email: true, firstName: true, lastName: true }
      })

      if (!existingUser) {
        return NextResponse.json(
          { error: 'Benutzer nicht gefunden' },
          { status: 404 }
        )
      }

      // Check if user has active services
      const activeServicesCount = await prisma.service.count({
        where: { 
          userId: id,
          status: { in: ['PENDING', 'ACTIVE'] }
        }
      })

      if (activeServicesCount > 0) {
        return NextResponse.json(
          { error: 'Benutzer mit aktiven Diensten kann nicht gelöscht werden. Bitte stornieren oder übertragen Sie die Dienste zuerst.' },
          { status: 400 }
        )
      }

      // Check if user has pending invoices
      const pendingInvoicesCount = await prisma.invoice.count({
        where: { 
          userId: id,
          status: { in: ['UNPAID', 'OVERDUE'] }
        }
      })

      if (pendingInvoicesCount > 0) {
        return NextResponse.json(
          { error: 'Benutzer mit ausstehenden Rechnungen kann nicht gelöscht werden. Bitte lösen Sie die Rechnungen zuerst.' },
          { status: 400 }
        )
      }

      // Instead of deleting, we'll mark as inactive to preserve data integrity
      const updatedUser = await prisma.user.update({
        where: { id },
        data: { isActive: false },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          isActive: true
        }
      })

      return NextResponse.json({
        success: true,
        message: 'Benutzer erfolgreich deaktiviert',
        user: updatedUser
      })
    } catch (error) {
      console.error('Delete user error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}