import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'
import { proxmoxService } from '@/lib/proxmox'

// PUT /api/admin/proxmox/user-templates - Set which templates are available for users
export const PUT = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { datacenterId, nodeId, type, selectedTemplates } = await request.json()

    if (!datacenterId || !nodeId || !type || !selectedTemplates) {
      return NextResponse.json(
        { error: 'Missing required fields: datacenterId, nodeId, type, selectedTemplates' },
        { status: 400 }
      )
    }

    // Get current configuration
    const config = await SettingsService.getProxmoxConfig()
    
    // Initialize user templates structure if it doesn't exist
    if (!config.userTemplates) {
      config.userTemplates = {}
    }
    if (!config.userTemplates[datacenterId]) {
      config.userTemplates[datacenterId] = {}
    }
    if (!config.userTemplates[datacenterId][nodeId]) {
      config.userTemplates[datacenterId][nodeId] = { lxc: [], vm: [] }
    }

    // Update the selected templates for this node and type
    config.userTemplates[datacenterId][nodeId][type === 'ct' ? 'lxc' : 'vm'] = selectedTemplates

    // Save the updated configuration
    await SettingsService.setProxmoxUserTemplates(config.userTemplates)
    await proxmoxService.reloadConfiguration()

    return NextResponse.json({
      message: `User-available ${type.toUpperCase()} templates updated for ${nodeId}`,
      datacenterId,
      nodeId,
      type,
      selectedTemplates: selectedTemplates.length
    })
  } catch (error) {
    console.error('Update user templates error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// GET /api/admin/proxmox/user-templates - Get user-available templates
export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const datacenterId = searchParams.get('datacenterId')
    const nodeId = searchParams.get('nodeId')

    const config = await SettingsService.getProxmoxConfig()
    const userTemplates = config.userTemplates || {}

    if (datacenterId && nodeId) {
      // Return templates for specific datacenter and node
      return NextResponse.json({
        templates: userTemplates[datacenterId]?.[nodeId] || { lxc: [], vm: [] }
      })
    } else if (datacenterId) {
      // Return all templates for a datacenter
      return NextResponse.json({
        templates: userTemplates[datacenterId] || {}
      })
    } else {
      // Return all user templates
      return NextResponse.json({
        templates: userTemplates
      })
    }
  } catch (error) {
    console.error('Get user templates error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})