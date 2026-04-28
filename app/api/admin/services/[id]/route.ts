import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

export async function GET(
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
      const service = await prisma.service.findUnique({
        where: { id },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              username: true,
              balance: true,
              role: true,
              createdAt: true
            }
          },
          product: {
            select: {
              id: true,
              name: true,
              type: true,
              category: true,
              basePrice: true,
              description: true,
              features: true,
              configuration: true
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

      // Parse configuration and add enhanced data
      const config = service.configuration ? JSON.parse(service.configuration) : {}
      
      // Get related invoices for this service
      const relatedInvoices = await prisma.invoice.findMany({
        where: {
          userId: service.userId,
          OR: [
            { description: { contains: service.name } },
            { description: { contains: service.id } }
          ]
        },
        orderBy: { createdAt: 'desc' },
        take: 10
      })

      // Get service history/logs (from configuration changes)
      const serviceHistory = []
      if (config.lastAction) {
        serviceHistory.push({
          action: config.lastAction,
          timestamp: config.lastActionAt || service.updatedAt,
          performedBy: config.lastActionBy || 'System'
        })
      }

      // Enhanced service data for admin view
      const enhancedService = {
        ...service,
        configuration: config,
        relatedInvoices,
        serviceHistory,
        computedData: {
          monthlyRevenue: relatedInvoices
            .filter((inv: any) => inv.status === 'PAID')
            .reduce((sum: number, inv: any) => sum + inv.amount, 0),
          totalInvoices: relatedInvoices.length,
          uptime: config.uptime || '99.8%',
          lastSeen: config.lastSeen || new Date().toISOString(),
          resourceUsage: {
            cpu: config.cpuUsage || Math.floor(Math.random() * 60) + 20, // Mock data
            ram: config.ramUsage || Math.floor(Math.random() * 70) + 15,
            storage: config.storageUsage || Math.floor(Math.random() * 80) + 10,
            network: config.networkUsage || Math.floor(Math.random() * 40) + 5
          }
        }
      }

      return NextResponse.json({ service: enhancedService })
    } catch (error) {
      console.error('Get service details error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}