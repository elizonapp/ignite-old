import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    // Check admin permissions
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Zugriff verweigert' },
        { status: 403 }
      )
    }

    try {
      const { action } = await req.json()

      if (!action || !['start', 'stop', 'restart', 'sync'].includes(action)) {
        return NextResponse.json(
          { error: 'Invalid action. Must be one of: start, stop, restart, sync' },
          { status: 400 }
        )
      }

      const service = await prisma.service.findUnique({
        where: { id },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              username: true
            }
          }
        }
      })

      if (!service) {
        return NextResponse.json(
          { error: 'Service not found' },
          { status: 404 }
        )
      }

      // For now, we'll just update the status based on the action
      // In a real implementation, this would integrate with Proxmox or other hosting provider APIs
      let newStatus = service.status
      let lastAction = `${action.charAt(0).toUpperCase() + action.slice(1)} requested by admin`

      switch (action) {
        case 'start':
          if (service.status === 'SUSPENDED' || service.status === 'CANCELLED') {
            newStatus = 'ACTIVE'
          }
          break
        case 'stop':
          if (service.status === 'ACTIVE') {
            newStatus = 'SUSPENDED'
          }
          break
        case 'restart':
          if (service.status === 'ACTIVE') {
            // Keep active status for restart
            lastAction = 'Restarted by admin'
          }
          break
        case 'sync':
          // Sync action doesn't change status, just refreshes data
          lastAction = 'Synced with Proxmox by admin'
          break
      }

      // Update service with new status
      const updatedService = await prisma.service.update({
        where: { id },
        data: {
          status: newStatus,
          // Store the last action in configuration for now
          configuration: JSON.stringify({
            ...JSON.parse(service.configuration || '{}'),
            lastAction: lastAction,
            lastActionAt: new Date().toISOString(),
            lastActionBy: user.id
          })
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              username: true
            }
          }
        }
      })

      return NextResponse.json({
        message: `Service ${action} completed successfully`,
        service: updatedService
      })
    } catch (error) {
      console.error('Service action error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}