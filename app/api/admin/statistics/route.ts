import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { proxmoxService } from '@/lib/proxmox'
import { SettingsService } from '@/lib/services/settings'

export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    // Check if database is available
    try {
      await prisma.$queryRaw`SELECT 1`
    } catch (dbError) {
      console.warn('Database not available, returning mock statistics:', dbError)
      return NextResponse.json({
        statistics: {
          totalUsers: 0,
          activeServices: 0,
          totalProducts: 0,
          monthlyRevenue: 0,
          pendingTickets: 0,
          systemHealth: 0,
          pendingInvoices: 0,
          proxmoxStats: null
        }
      })
    }

    // Use Promise.all to run database queries in parallel for better performance
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    const [
      totalUsers,
      activeServices,
      totalProducts,
      transactions,
      pendingTickets,
      pendingInvoices
    ] = await Promise.all([
      prisma.user.count(),
      prisma.service.count({ where: { status: 'ACTIVE' } }),
      prisma.product.count(),
      prisma.transaction.findMany({
        where: {
          status: 'COMPLETED',
          type: 'PAYMENT',
          createdAt: { gte: startOfMonth }
        },
        select: { amount: true } // Only select what we need
      }),
      prisma.ticket.count({ where: { status: 'OPEN' } }),
      prisma.invoice.count({ 
        where: { 
          status: { in: ['UNPAID', 'OVERDUE'] } 
        } 
      })
    ])
    
    const monthlyRevenue = transactions.reduce((sum: number, transaction: any) => sum + transaction.amount, 0)

    // Get Proxmox statistics if enabled
    let proxmoxStats = null
    try {
      const proxmoxConfig = await SettingsService.getProxmoxConfig()
      if (proxmoxConfig.enableStatistics) {
        proxmoxStats = await getProxmoxStatistics()
      }
    } catch (error) {
      console.warn('Failed to fetch Proxmox statistics:', error)
    }

    const statistics = {
      totalUsers,
      activeServices,
      totalProducts,
      monthlyRevenue,
      pendingTickets,
      pendingInvoices,
      systemHealth: 98.5, // Mock system health
      recentTransactions: transactions.slice(0, 10),
      userGrowth: {
        thisMonth: totalUsers, // Mock data
        lastMonth: Math.max(0, totalUsers - 15)
      },
      proxmox: proxmoxStats
    }

    return NextResponse.json({ statistics })
  } catch (error) {
    console.error('Get statistics error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

async function getProxmoxStatistics() {
  try {
    const datacenters = proxmoxService.getDatacenters()
    if (datacenters.length === 0) {
      return null
    }

    let totalCPUCores = 0
    let usedCPUCores = 0
    let totalRAM = 0
    let usedRAM = 0
    let totalStorage = 0
    let usedStorage = 0
    let avgUptime = 0
    let datacenterCount = 0

    for (const datacenter of datacenters) {
      try {
        // Get cluster status for basic resource info
        const clusterStatus = await makeProxmoxRequest(datacenter, '/cluster/status')
        const nodes = await makeProxmoxRequest(datacenter, '/nodes')
        
        if (Array.isArray(nodes)) {
          for (const node of nodes) {
            if (node.type === 'node' && node.status === 'online') {
              // Get detailed node information
              const nodeInfo = await makeProxmoxRequest(datacenter, `/nodes/${node.node}/status`)
              
              if (nodeInfo) {
                // CPU information
                totalCPUCores += nodeInfo.cpuinfo?.cpus || 0
                usedCPUCores += Math.round((nodeInfo.cpu || 0) * (nodeInfo.cpuinfo?.cpus || 0))
                
                // Memory information (convert from bytes to GB)
                const totalMem = (nodeInfo.memory?.total || 0) / (1024 * 1024 * 1024)
                const usedMem = (nodeInfo.memory?.used || 0) / (1024 * 1024 * 1024)
                totalRAM += totalMem
                usedRAM += usedMem
                
                // Storage information (convert from bytes to GB)
                const totalDisk = (nodeInfo.rootfs?.total || 0) / (1024 * 1024 * 1024)
                const usedDisk = (nodeInfo.rootfs?.used || 0) / (1024 * 1024 * 1024)
                totalStorage += totalDisk
                usedStorage += usedDisk
                
                // Uptime (convert from seconds to percentage - mock calculation)
                const uptime = nodeInfo.uptime || 0
                const maxUptime = 30 * 24 * 60 * 60 // 30 days in seconds
                avgUptime += Math.min(100, (uptime / maxUptime) * 100)
                
                datacenterCount++
              }
            }
          }
        }
      } catch (error) {
        console.warn(`Failed to get statistics from datacenter ${datacenter.id}:`, error)
      }
    }

    if (datacenterCount === 0) {
      return null
    }

    return {
      resources: {
        totalCPUCores: Math.round(totalCPUCores),
        usedCPUCores: Math.round(usedCPUCores),
        totalRAM: Math.round(totalRAM),
        usedRAM: Math.round(usedRAM),
        totalStorage: Math.round(totalStorage),
        usedStorage: Math.round(usedStorage)
      },
      performance: {
        avgUptime: Math.round(avgUptime / datacenterCount),
        avgResponseTime: 145, // Mock data - would need actual monitoring
        avgResolutionTime: 4.2 // Mock data - would need actual monitoring
      },
      datacenters: datacenters.length,
      onlineNodes: datacenterCount
    }
  } catch (error) {
    console.error('Failed to collect Proxmox statistics:', error)
    return null
  }
}

async function makeProxmoxRequest(datacenter: any, endpoint: string): Promise<any> {
  const url = `${datacenter.url}/api2/json${endpoint}`
  
  const headers: Record<string, string> = {
    // Proxmox expects the Authorization header in the form:
    // PVEAPIToken=<user@realm!tokenid>=<tokenSecret>
    'Authorization': `PVEAPIToken=${datacenter.tokenId}=${datacenter.tokenSecret}`,
    'Content-Type': 'application/json'
  }

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers,
      // Use a timeout to prevent hanging
      signal: AbortSignal.timeout(5000)
    })
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const data = await response.json()
    return data.data || data
  } catch (error) {
    throw new Error(`Request failed: ${error}`)
  }
}