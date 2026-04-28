process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'
import { proxmoxService } from '@/lib/proxmox'
import { proxmoxApi } from 'proxmox-api'

// POST /api/admin/proxmox/templates/[datacenterId] - Refresh templates for a datacenter
export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    // Extract datacenterId from the URL path more reliably
    const url = new URL(request.url)
    const pathParts = url.pathname.split('/')
    const datacenterId = pathParts[pathParts.length - 1]
    
    console.log('🔧 Extracting datacenterId from URL:', url.pathname, '->', datacenterId)

    if (!datacenterId) {
      return NextResponse.json(
        { error: 'Datacenter ID is required' },
        { status: 400 }
      )
    }

    // Get the datacenter configuration
    const config = await SettingsService.getProxmoxConfig()
    const datacenter = config.datacenters?.find((dc: any) => dc.id === datacenterId)
    
    if (!datacenter) {
      console.log('🔧 Datacenter not found:', datacenterId, 'Available datacenters:', config.datacenters?.map((dc: any) => dc.id))
      return NextResponse.json(
        { error: 'Datacenter not found' },
        { status: 404 }
      )
    }

    // Fetch templates and nodes from Proxmox API
    try {
      console.log('🔧 Starting template fetch for datacenter:', datacenter.id)
      const nodeTemplates = await fetchNodeTemplates(datacenter)
      const discoveredNodes = await fetchNodes(datacenter)

      console.log('🔧 Template fetch completed. Found templates:', Object.keys(nodeTemplates).length, 'nodes')
      console.log('🔧 Discovered nodes:', discoveredNodes.length)

      // Update the datacenter configuration with new per-node templates
      const updatedDatacenters = config.datacenters.map((dc: any) => 
        dc.id === datacenterId 
          ? { ...dc, nodeTemplates: nodeTemplates }
          : dc
      )

      // Update server assignments to include discovered nodes
      const currentAssignments = config.serverAssignments || {}
      const updatedAssignments = { ...currentAssignments }
      
      // Add new nodes to assignments if they don't exist
      let newNodesCount = 0
      for (const node of discoveredNodes) {
        if (!updatedAssignments[node.node]) {
          // Default to no assignment - admin will need to assign CPU family
          updatedAssignments[node.node] = ''
          newNodesCount++
        }
      }

      // Calculate total templates across all nodes
      let totalLXC = 0
      let totalVM = 0
      Object.values(nodeTemplates).forEach((templates: any) => {
        totalLXC += templates.lxc?.length || 0
        totalVM += templates.vm?.length || 0
      })

      // Save both datacenter and server assignment updates
      await SettingsService.setProxmoxDatacenters(updatedDatacenters)
      await SettingsService.setProxmoxServerAssignments(updatedAssignments)
      await proxmoxService.reloadConfiguration()

      return NextResponse.json({
        message: 'Templates and nodes refreshed successfully',
        nodeTemplates,
        totalTemplates: { lxc: totalLXC, vm: totalVM },
        discoveredNodes: discoveredNodes.length,
        newNodes: newNodesCount
      })
    } catch (error) {
      console.error(`Failed to fetch templates from datacenter ${datacenterId}:`, error)
      return NextResponse.json(
        { error: 'Failed to connect to Proxmox API or fetch templates' },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('Refresh templates error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

/**
 * Create ProxmoxApi client for a datacenter
 */
function createProxmoxClient(datacenter: any) {
  // Ensure host includes port 8006
  let url = datacenter.url;
  if (!url.match(/:8006$/)) {
    // Remove trailing slash if present
    url = url.replace(/\/$/, '');
    // Remove port if present
    url = url.replace(/:\d+$/, '');
    url = `${url}:8006`;
  }
  const host = url.replace(/^https?:\/\//, '');
  
  const tokenId = datacenter.tokenId || datacenter.apiToken;
  const tokenSecret = datacenter.tokenSecret || datacenter.apiSecret;
  
  console.log('🔧 Creating Proxmox client for:', host)
  console.log('🔧 Using tokenId:', tokenId)
  console.log('🔧 Has tokenSecret:', !!tokenSecret)
  
  if (!tokenId || !tokenSecret) {
    throw new Error(`Missing authentication credentials for datacenter ${datacenter.id}. TokenId: ${!!tokenId}, TokenSecret: ${!!tokenSecret}`)
  }
  
  return proxmoxApi({
    host: host,
    tokenID: tokenId,
    tokenSecret: tokenSecret
  })
}

async function fetchNodeTemplates(datacenter: any): Promise<Record<string, { lxc: string[], vm: string[] }>> {
  try {
    console.log('🔧 Starting template refresh for datacenter:', datacenter.id)
    console.log('🔧 Fetching templates for datacenter:', datacenter.id, 'URL:', datacenter.url)
    console.log('🔧 TokenId:', datacenter.tokenId || datacenter.apiToken)
    console.log('🔧 Has tokenSecret:', !!datacenter.tokenSecret || !!datacenter.apiSecret)
    
    const client = createProxmoxClient(datacenter)
    
    // Test connection first
    console.log('🔧 Testing Proxmox connection using proxmox-api...')
    const nodes = await client.nodes.$get()
    console.log('🔧 Connection successful! Found nodes:', nodes.map((n: any) => n.node).join(', '))
    console.log('🔧 Raw nodes response:', JSON.stringify(nodes, null, 2))
    console.log('🔧 DEV OUTPUT - Raw nodes JSON:', JSON.stringify(nodes, null, 2))

    const nodeTemplates: Record<string, { lxc: string[], vm: string[] }> = {}

    // Fetch templates from each node individually
    console.log(`🔧 DEV OUTPUT - Starting node processing loop with ${nodes.length} nodes`)
    for (const node of nodes) {
      console.log(`🔧 Processing node: ${node.node}`)
      console.log(`🔧 DEV OUTPUT - ENTERING NODE PROCESSING for ${node.node}`)
      nodeTemplates[node.node] = { lxc: [], vm: [] }
      
      try {
        console.log(`🔧 DEV OUTPUT - ENTERING TRY BLOCK for node ${node.node}`)
        // Get all storages for this node using proxmox-api
        console.log(`🔧 Fetching storages for node: ${node.node} using proxmox-api`)
        console.log(`🔧 DEV OUTPUT - About to call: client.nodes.${node.node}.storage.$get()`)
        
        let storages: any[] = []
        try {
          console.log(`🔧 DEV OUTPUT - ABOUT TO EXECUTE STORAGE API CALL for ${node.node}`)
          storages = await client.nodes.$(node.node).storage.$get()
          console.log(`🔧 DEV OUTPUT - STORAGE API CALL COMPLETED for ${node.node}`)
          console.log(`🔧 Found ${storages.length} storages on node ${node.node}`)
          console.log(`🔧 Raw storages response for ${node.node}:`, JSON.stringify(storages, null, 2))
          console.log(`🔧 DEV OUTPUT - Raw storages JSON for ${node.node}:`, JSON.stringify(storages, null, 2))
          
          // IMMEDIATE DEBUG OUTPUT
          if (storages.length === 0) {
            console.log(`🔧 DEV OUTPUT - NO STORAGES FOUND on node ${node.node}! This is why no templates are being requested.`)
            console.log(`🔧 DEV OUTPUT - Skipping template search for node ${node.node} due to no storages`)
          } else {
            console.log(`🔧 DEV OUTPUT - Found ${storages.length} storages, proceeding with template search`)
          }
        } catch (storageError) {
          console.error(`🔧 DEV OUTPUT - ERROR fetching storages for node ${node.node}:`, storageError)
          console.error(`🔧 DEV OUTPUT - This indicates API permission issues!`)
        }

        // Check each storage for LXC templates
        for (const storage of storages) {
          console.log(`🔧 Checking storage ${storage.storage} (content: ${storage.content})`)
          console.log(`🔧 DEV OUTPUT - Storage object:`, JSON.stringify(storage, null, 2))
          
          if (storage.content && storage.content.includes('vztmpl')) {
            console.log(`🔧 Storage ${storage.storage} supports vztmpl, fetching templates using proxmox-api...`)
            console.log(`🔧 DEV OUTPUT - About to request templates from storage: ${storage.storage}`)
            
            try {
              console.log(`🔧 DEV OUTPUT - About to call: client.nodes.${node.node}.storage.${storage.storage}.content.$get({ content: 'vztmpl' })`)
              const templates = await client.nodes.$(node.node).storage.$(storage.storage).content.$get({ content: 'vztmpl' })
              console.log(`🔧 Found ${templates.length} CT templates in storage ${storage.storage}`)
              console.log(`🔧 Raw templates response for ${storage.storage}:`, JSON.stringify(templates, null, 2))
              console.log(`🔧 DEV OUTPUT - Raw templates JSON for ${storage.storage}:`, JSON.stringify(templates, null, 2))
              
              templates.forEach((template: any) => {
                console.log(`🔧 Processing template:`, JSON.stringify(template, null, 2))
                console.log(`🔧 DEV OUTPUT - Raw individual template JSON:`, JSON.stringify(template, null, 2))
                if (template.content === 'vztmpl' && template.volid) {
                  // Extract just the template name from volid
                  const templateName = template.volid.split(':')[1] || template.volid
                  if (!nodeTemplates[node.node].lxc.includes(templateName)) {
                    nodeTemplates[node.node].lxc.push(templateName)
                    console.log(`🔧 Added CT template: ${templateName}`)
                  }
                } else {
                  console.log(`🔧 Skipping template (not vztmpl or no volid):`, template)
                }
              })
            } catch (error) {
              console.warn(`🔧 Failed to fetch LXC templates from storage ${storage.storage} on node ${node.node}:`, error)
            }
          } else {
            console.log(`🔧 Storage ${storage.storage} does not support vztmpl content (supports: ${storage.content})`)
            console.log(`🔧 DEV OUTPUT - Storage does not support vztmpl:`, JSON.stringify(storage, null, 2))
          }
        }

        // Get VM templates (template VMs) using proxmox-api
        console.log(`🔧 Fetching VMs for node: ${node.node} using proxmox-api`)
        console.log(`🔧 DEV OUTPUT - About to call: client.nodes.${node.node}.qemu.$get()`)
        
        let vms: any[] = []
        try {
          console.log(`🔧 DEV OUTPUT - ABOUT TO EXECUTE VM API CALL for ${node.node}`)
          vms = await client.nodes.$(node.node).qemu.$get()
          console.log(`🔧 DEV OUTPUT - VM API CALL COMPLETED for ${node.node}`)
          console.log(`🔧 Found ${vms.length} VMs on node ${node.node}`)
          console.log(`🔧 Raw VMs response for ${node.node}:`, JSON.stringify(vms, null, 2))
          console.log(`🔧 DEV OUTPUT - Raw VMs JSON for ${node.node}:`, JSON.stringify(vms, null, 2))
          
          // IMMEDIATE DEBUG OUTPUT
          if (vms.length === 0) {
            console.log(`🔧 DEV OUTPUT - NO VMs FOUND on node ${node.node}! This is why no VM templates are being found.`)
          } else {
            console.log(`🔧 DEV OUTPUT - Found ${vms.length} VMs, checking for templates`)
          }
        } catch (vmError) {
          console.error(`🔧 DEV OUTPUT - ERROR fetching VMs for node ${node.node}:`, vmError)
          console.error(`🔧 DEV OUTPUT - This indicates API permission issues!`)
        }
        
        vms.forEach((vm: any) => {
          console.log(`🔧 Processing VM:`, JSON.stringify(vm, null, 2))
          console.log(`🔧 DEV OUTPUT - Raw individual VM JSON:`, JSON.stringify(vm, null, 2))
          if (vm.template === 1) { // VM is marked as template
            const templateName = `${vm.vmid} (${vm.name || 'Unnamed'})`
            nodeTemplates[node.node].vm.push(templateName)
            console.log(`🔧 Added VM template: ${templateName}`)
          } else {
            console.log(`🔧 Skipping VM (not a template):`, vm.name || vm.vmid)
          }
        })
      } catch (error) {
        console.error(`🔧 Failed to fetch templates from node ${node.node}:`, error)
        console.log(`🔧 DEV OUTPUT - ERROR in node processing for ${node.node}:`, error)
      }
      
      console.log(`🔧 DEV OUTPUT - COMPLETED NODE PROCESSING for ${node.node}`)
    }

    console.log('🔧 Final node templates summary:')
    for (const [nodeId, templates] of Object.entries(nodeTemplates)) {
      console.log(`🔧   ${nodeId}: ${templates.lxc.length} CT templates, ${templates.vm.length} VM templates`)
    }

    return nodeTemplates
  } catch (error) {
    console.error('🔧 Failed to fetch node templates:', error)
    console.error('🔧 Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      datacenter: {
        id: datacenter.id,
        url: datacenter.url,
        hasTokenId: !!datacenter.tokenId,
        hasApiToken: !!datacenter.apiToken,
        hasTokenSecret: !!datacenter.tokenSecret,
        hasApiSecret: !!datacenter.apiSecret
      }
    })
    return {}
  }
}

async function fetchNodes(datacenter: any): Promise<any[]> {
  try {
    console.log('🔧 Fetching nodes using proxmox-api library')
    const client = createProxmoxClient(datacenter)
    
    // Get all nodes from the cluster
    const nodes = await client.nodes.$get()
    console.log('🔧 Found nodes via proxmox-api:', nodes.map((n: any) => n.node).join(', '))
    console.log('🔧 Raw nodes response:', JSON.stringify(nodes, null, 2))
    console.log('🔧 DEV OUTPUT - Raw nodes JSON:', JSON.stringify(nodes, null, 2))

    // Return node information
    const nodeDetails = []
    for (const node of nodes) {
      console.log(`🔧 Adding node: ${node.node}`)
      nodeDetails.push({
        ...node,
        importedAt: new Date().toISOString()
      })
    }

    console.log(`🔧 Retrieved detailed information for ${nodeDetails.length} nodes`)
    return nodeDetails
  } catch (error) {
    console.error('🔧 Failed to fetch nodes:', error)
    console.error('🔧 Node fetch error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      datacenter: {
        id: datacenter.id,
        url: datacenter.url,
        hasTokenId: !!datacenter.tokenId,
        hasApiToken: !!datacenter.apiToken
      }
    })
    return []
  }
}