import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'

// GET /api/admin/proxmox/node-templates - Get node-specific templates
export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const nodeId = searchParams.get('nodeId')
    const datacenterId = searchParams.get('datacenterId')

    const config = await SettingsService.getProxmoxConfig()
    
    if (!datacenterId) {
      return NextResponse.json(
        { error: 'datacenterId is required' },
        { status: 400 }
      )
    }

    const datacenter = config.datacenters?.find((dc: any) => dc.id === datacenterId)
    if (!datacenter) {
      return NextResponse.json(
        { error: 'Datacenter not found' },
        { status: 404 }
      )
    }

    if (nodeId) {
      // Return templates for specific node
      const nodeTemplates = datacenter.nodeTemplates?.[nodeId] || { lxc: [], vm: [] }
      return NextResponse.json({ nodeTemplates })
    } else {
      // Return all node templates for datacenter
      return NextResponse.json({ 
        nodeTemplates: datacenter.nodeTemplates || {},
        nodes: Object.keys(datacenter.nodeTemplates || {})
      })
    }
  } catch (error) {
    console.error('Get node templates error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/admin/proxmox/node-templates - Set VM templates for specific node/CPU family or import CT templates
export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { action, datacenterId, nodeId, vmTemplates, ctTemplatesToImport } = await request.json()

    if (!['setVmTemplates', 'importCtTemplates'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be setVmTemplates or importCtTemplates' },
        { status: 400 }
      )
    }

    if (!datacenterId || !nodeId) {
      return NextResponse.json(
        { error: 'datacenterId and nodeId are required' },
        { status: 400 }
      )
    }

    const config = await SettingsService.getProxmoxConfig()
    const datacenter = config.datacenters?.find((dc: any) => dc.id === datacenterId)
    
    if (!datacenter) {
      return NextResponse.json(
        { error: 'Datacenter not found' },
        { status: 404 }
      )
    }

    const updatedDatacenters = await Promise.all(config.datacenters.map(async (dc: any) => {
      if (dc.id === datacenterId) {
        const nodeTemplates = { ...dc.nodeTemplates }
        
        if (!nodeTemplates[nodeId]) {
          nodeTemplates[nodeId] = { lxc: [], vm: [] }
        }

        if (action === 'setVmTemplates' && vmTemplates) {
          // Set VM templates for the node
          nodeTemplates[nodeId].vm = vmTemplates
        } else if (action === 'importCtTemplates' && ctTemplatesToImport) {
          // Import CT templates (download them to the node)
          await importCtTemplates(dc, nodeId, ctTemplatesToImport)
          // After import, refresh templates to get the new ones
        }
        
        return { ...dc, nodeTemplates }
      }
      return dc
    }))

    // Save updated configuration
    await SettingsService.setProxmoxDatacenters(updatedDatacenters)

    return NextResponse.json({
      message: `Successfully ${action === 'setVmTemplates' ? 'set VM templates' : 'imported CT templates'} for node ${nodeId}`
    })
  } catch (error) {
    console.error('Set node templates error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

async function importCtTemplates(datacenter: any, nodeId: string, templateUrls: string[], storage: string = 'local') {
  try {
    const apiToken = `PVEAPIToken=${datacenter.tokenId}=${datacenter.tokenSecret}`

    for (const templateUrl of templateUrls) {
      try {
        // Download CT template to the node
        const downloadResponse = await fetch(`${datacenter.url}/api2/json/nodes/${nodeId}/storage/${storage}/download-url`, {
          method: 'POST',
          headers: {
            'Authorization': apiToken,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            content: 'vztmpl',
            filename: templateUrl.split('/').pop() || 'template.tar.zst',
            url: templateUrl
          }),
          signal: AbortSignal.timeout(30000)
        })

        if (!downloadResponse.ok) {
          console.error(`Failed to import template ${templateUrl} to node ${nodeId}`)
        }
      } catch (error) {
        console.error(`Error importing template ${templateUrl}:`, error)
      }
    }
  } catch (error) {
    console.error('Failed to import CT templates:', error)
    throw error
  }
}