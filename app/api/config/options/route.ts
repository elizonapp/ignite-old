import { NextRequest, NextResponse } from 'next/server'
import { CONFIG_OPTIONS } from '@/lib/config-options'
import { prisma } from '@/lib/prisma'

// Generate IPv4 options based on settings and product configuration
async function generateIPv4Options(productType: 'VPS' | 'DEDICATED', productId?: string) {
  try {
    // Get IPv4 pricing from settings directly using Prisma
    const settings = await prisma.setting.findMany({
      where: {
        key: {
          in: ['ipv4_price_per_ip', 'ipv4_setup_fee', 'traffic_price_per_tb', 'traffic_included_tb']
        }
      }
    })

    // Extract pricing from settings
    const ipv4PricePerIP = parseFloat(settings.find(s => s.key === 'ipv4_price_per_ip')?.value || '0')
    const ipv4SetupFee = parseFloat(settings.find(s => s.key === 'ipv4_setup_fee')?.value || '0')
    const trafficPricePerTB = parseFloat(settings.find(s => s.key === 'traffic_price_per_tb')?.value || '0.50')
    const includedTrafficTB = parseFloat(settings.find(s => s.key === 'traffic_included_tb')?.value || '1.0')

    // Get max IPs from product configuration if productId is provided
    let maxIPs = 5 // Default fallback
    if (productId && productType === 'DEDICATED') {
      try {
        const product = await prisma.product.findUnique({
          where: { id: productId },
          select: { configuration: true }
        })
        if (product) {
          const config = JSON.parse(product.configuration)
          if (config.maxIPs && typeof config.maxIPs === 'number') {
            maxIPs = config.maxIPs
          }
        }
      } catch (error) {
        console.warn('Failed to parse product configuration for IP limit, using default:', error)
      }
    }

    // Generate options for 1-maxIPs IPv4 addresses with traffic included
    return Array.from({ length: maxIPs }, (_, i) => {
      const additionalIPs = i // First IP is free
      const ipCost = additionalIPs * ipv4PricePerIP
      const trafficCost = additionalIPs * includedTrafficTB * trafficPricePerTB // Only additional IPs pay for traffic
      const monthlyPrice = ipCost + trafficCost // Total monthly cost = IP cost + traffic cost
      const setupFee = additionalIPs * ipv4SetupFee // Setup fee per additional IP
      const totalTrafficIncluded = (i + 1) * includedTrafficTB // Each IP includes 1TB traffic
      
      return {
        id: i + 1,
        name: `${i + 1}x IPv4 + ${totalTrafficIncluded}TB`,
        price: monthlyPrice,
        setupFee: setupFee,
        trafficIncluded: totalTrafficIncluded,
        trafficPricePerTB: trafficPricePerTB
      }
    })
  } catch (error) {
    console.error(`Error generating ${productType} IPv4 options:`, error)
    // No fallback - return empty array to force proper error handling
    return []
  }
}

// GET /api/config/options - Get configuration options for calculators
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') // VPS, DEDICATED, or ALL
    const cpuFamily = searchParams.get('cpuFamily') // Optional CPU family for filtering templates
    const productId = searchParams.get('productId') // Optional product ID for dedicated servers

    let response: any = {}

    if (!type || type === 'ALL') {
      // For ALL, fetch real Proxmox templates
      const proxmoxTemplates = await fetchRealProxmoxTemplates(cpuFamily)
      response = {
        ...CONFIG_OPTIONS,
        vpsTemplates: proxmoxTemplates.length > 0 ? proxmoxTemplates : CONFIG_OPTIONS.vpsTemplates
      }
    } else if (type === 'VPS') {
      // For VPS, fetch real Proxmox CT templates filtered by CPU family
      const proxmoxTemplates = await fetchRealProxmoxTemplates(cpuFamily)
      response = {
        ipv4Options: await generateIPv4Options('VPS'),
        templates: proxmoxTemplates.length > 0 ? proxmoxTemplates : (cpuFamily ? [] : CONFIG_OPTIONS.vpsTemplates)
      }
    } else if (type === 'DEDICATED') {
      response = {
        internetSpeeds: CONFIG_OPTIONS.internetSpeeds,
        ipv4Options: await generateIPv4Options('DEDICATED', productId || undefined),
        systems: CONFIG_OPTIONS.dedicatedSystems
      }
    } else {
      return NextResponse.json(
        { error: 'Invalid type. Use VPS, DEDICATED, or ALL' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      options: response
    }, {
      headers: {
        'Cache-Control': 'public, max-age=60, s-maxage=60', // Reduced cache time for dynamic templates
      }
    })

  } catch (error) {
    console.error('Get config options error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}

async function fetchRealProxmoxTemplates(cpuFamily?: string | null) {
  try {
    // Get user-available templates from Proxmox configuration
    const proxmoxSettings = await prisma.setting.findMany({
      where: {
        key: {
          in: ['proxmox.user_templates', 'proxmox.server_assignments']
        }
      }
    })
    
    const userTemplatesSetting = proxmoxSettings.find(s => s.key === 'proxmox.user_templates')
    const serverAssignmentsSetting = proxmoxSettings.find(s => s.key === 'proxmox.server_assignments')
    
    const userTemplates = userTemplatesSetting ? JSON.parse(userTemplatesSetting.value) : {}
    const serverAssignments = serverAssignmentsSetting ? JSON.parse(serverAssignmentsSetting.value) : {}
    const ctTemplateImagesSetting = await prisma.setting.findUnique({
      where: { key: 'proxmox.ct_template_images' }
    })
    const ctTemplateImages = ctTemplateImagesSetting ? JSON.parse(ctTemplateImagesSetting.value) : {}
    const templates: Array<{ id: string; name: string; logo: string }> = []

    // Convert user templates to the format expected by the frontend
    for (const [datacenterId, nodes] of Object.entries(userTemplates)) {
      for (const [nodeId, nodeTemplates] of Object.entries(nodes as any)) {
        // If CPU family is specified, only include templates from nodes that support that CPU family
        if (cpuFamily && serverAssignments[nodeId] !== cpuFamily) {
          continue
        }
        
        const ctTemplates = (nodeTemplates as any).lxc || []
        const nodeImages = ctTemplateImages[datacenterId]?.[nodeId] || {}
        
        ctTemplates.forEach((template: string, index: number) => {
          // Create a unique ID and clean name for the template
          const templateId = `${datacenterId}_${nodeId}_${template.replace(/[^a-zA-Z0-9]/g, '_')}`
          const templateName = extractTemplateName(template)
          
          // Use configured image if available, otherwise fallback to default
          const logo = nodeImages[template] || getDefaultTemplateLogo(templateName)
          
          // Avoid duplicates
          if (!templates.find(t => t.name === templateName)) {
            templates.push({
              id: templateId,
              name: templateName,
              logo: logo
            })
          }
        })
      }
    }

    console.log(`🔧 Fetched ${templates.length} real Proxmox templates for users${cpuFamily ? ` (filtered by CPU family: ${cpuFamily})` : ''}`)
    return templates
  } catch (error) {
    console.error('Failed to fetch real Proxmox templates:', error)
    return []
  }
}

function extractTemplateName(template: string): string {
  // Extract human-readable name from template filename
  // e.g., "ubuntu-22.04-standard_22.04-1_amd64.tar.zst" -> "Ubuntu 22.04"
  
  if (template.includes('ubuntu')) {
    const versionMatch = template.match(/ubuntu[^0-9]*([0-9]+\.?[0-9]*)/i)
    return versionMatch ? `Ubuntu ${versionMatch[1]}` : 'Ubuntu'
  } else if (template.includes('debian')) {
    const versionMatch = template.match(/debian[^0-9]*([0-9]+)/i)
    return versionMatch ? `Debian ${versionMatch[1]}` : 'Debian'
  } else if (template.includes('alpine')) {
    const versionMatch = template.match(/alpine[^0-9]*([0-9]+\.?[0-9]*)/i)
    return versionMatch ? `Alpine ${versionMatch[1]}` : 'Alpine Linux'
  } else if (template.includes('centos')) {
    const versionMatch = template.match(/centos[^0-9]*([0-9]+)/i)
    return versionMatch ? `CentOS ${versionMatch[1]}` : 'CentOS'
  } else if (template.includes('fedora')) {
    const versionMatch = template.match(/fedora[^0-9]*([0-9]+)/i)
    return versionMatch ? `Fedora ${versionMatch[1]}` : 'Fedora'
  }
  
  // Fallback: capitalize first word and try to extract version
  const parts = template.split('-')
  if (parts.length > 0) {
    const name = parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
    const versionMatch = template.match(/([0-9]+\.?[0-9]*)/)
    return versionMatch ? `${name} ${versionMatch[1]}` : name
  }
  
  return template
}

function getDefaultTemplateLogo(templateName: string): string {
  // Return appropriate local logo path based on template name
  const name = templateName.toLowerCase()
  
  if (name.includes('ubuntu')) {
    return '/ubuntu_logo.svg'
  } else if (name.includes('debian')) {
    return '/debian_logo.svg'
  } else if (name.includes('alpine')) {
    return '/alpine_logo.svg'
  } else if (name.includes('centos')) {
    return '/centos_logo.svg'
  } else if (name.includes('fedora')) {
    return '/fedora_logo.svg'
  }
  
  return '/linux_logo.svg' // Default Linux logo
}