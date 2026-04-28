import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'
import { proxmoxService } from '@/lib/proxmox'

// GET /api/admin/proxmox - Get Proxmox configuration
export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const config = await SettingsService.getProxmoxConfig()
    
    return NextResponse.json({
      datacenters: config.datacenters,
      serverAssignments: config.serverAssignments,
      enableStatistics: config.enableStatistics
    })
  } catch (error) {
    console.error('Get Proxmox config error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// PUT /api/admin/proxmox - Update datacenters configuration
export const PUT = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { datacenters } = await request.json()

    if (!Array.isArray(datacenters)) {
      return NextResponse.json(
        { error: 'Datacenters must be an array' },
        { status: 400 }
      )
    }

    // Validate datacenter configurations
    for (const datacenter of datacenters) {
      if (!datacenter.id || !datacenter.url || (!datacenter.tokenId && !datacenter.apiToken)) {
        return NextResponse.json(
          { error: 'Invalid datacenter configuration: missing required fields (id, url, tokenId/apiToken)' },
          { status: 400 }
        )
      }
      
      // Normalize token field names for consistency
      if (datacenter.apiToken && !datacenter.tokenId) {
        datacenter.tokenId = datacenter.apiToken
      }
      if (datacenter.apiSecret && !datacenter.tokenSecret) {
        datacenter.tokenSecret = datacenter.apiSecret
      }
    }

    // Update the configuration
    await SettingsService.setProxmoxDatacenters(datacenters)
    
    // Reload the service configuration
    await proxmoxService.reloadConfiguration()

    return NextResponse.json({
      message: 'Proxmox datacenters updated successfully',
      success: true
    })
  } catch (error) {
    console.error('Update Proxmox datacenters error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})