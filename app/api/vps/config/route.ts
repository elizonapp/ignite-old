import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Generate IPv4 options based on settings
async function generateIPv4Options() {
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

    // Generate options for 1-5 IPv4 addresses with traffic included
    return Array.from({ length: 5 }, (_, i) => {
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
    console.error('Error generating IPv4 options:', error)
    // No fallback - return empty array to force proper error handling
    return []
  }
}

// Function to get CPU family logo
function getCPUFamilyLogo(cpuFamily: string): string {
  const logoMap: Record<string, string> = {
    'intel-xeon': '/Intel_Xeon_2020_logo.svg',
    'intel-xeon-gold': '/Intel_Xeon_Gold_2020_logo.svg',
    'amd-epyc': '/amd_epyc_logo.svg'
  }
  return logoMap[cpuFamily] || '/default-logo.svg'
}

// Function to get template logo
function getTemplateLogo(templateName: string): string {
  if (templateName.toLowerCase().includes('ubuntu')) {
    return '/ubuntu_logo.svg'
  } else if (templateName.toLowerCase().includes('debian')) {
    return '/debian_logo.svg'
  } else if (templateName.toLowerCase().includes('centos')) {
    return '/centos_logo.svg'
  } else if (templateName.toLowerCase().includes('fedora')) {
    return '/fedora_logo.svg'
  } else if (templateName.toLowerCase().includes('alpine')) {
    return '/alpine_logo.svg'
  }
  return '/default-logo.svg'
}

// GET /api/vps/config - Get VPS configuration data for client-side pricing calculation
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const includeInactive = searchParams.get('includeInactive') === 'true'

    // Get VPS products with pricing data
    const products = await prisma.product.findMany({
      where: {
        type: 'VPS',
        status: includeInactive ? undefined : 'ACTIVE',
        cpuFamily: { not: null },
        ramPricePerGB: { not: null },
        cpuPricePerVCore: { not: null },
        storagePricePer10GB: { not: null }
      },
      select: {
        id: true,
        name: true,
        cpuFamily: true,
        description: true,
        basePrice: true,
        ramPricePerGB: true,
        cpuPricePerVCore: true,
        storagePricePer10GB: true,
        configuration: true,
        status: true
      },
      orderBy: { createdAt: 'asc' }
    })

    // Get Proxmox datacenters for location selection
    const datacenters = await prisma.setting.findMany({
      where: {
        category: 'Proxmox Configuration',
        key: 'proxmox.datacenters'
      }
    })

    let datacenterData = []
    if (datacenters.length > 0) {
      try {
        const parsed = JSON.parse(datacenters[0].value)
        datacenterData = parsed.map((dc: any) => ({
          id: dc.id,
          location: dc.location,
          pingIp: dc.pingIp
        }))
      } catch (error) {
        console.error('Error parsing datacenter data:', error)
      }
    }

    // Get VPS limits from settings directly using Prisma
    const vpsSettingsData = await prisma.setting.findMany({
      where: {
        key: {
          in: ['vps.min_ram', 'vps.max_ram', 'vps.min_cpu', 'vps.max_cpu', 'vps.min_storage', 'vps.max_storage', 'vps.storage_step', 'vps.ram_price_per_gb', 'vps.cpu_price_per_vcore', 'vps.storage_price_per_10gb']
        }
      }
    })

    const getSetting = (key: string, defaultValue: string): string => {
      const setting = vpsSettingsData.find(s => s.key === key);
      if (!setting) {
        console.warn(`VPS-Einstellung '${key}' ist nicht konfiguriert, verwende Standardwert: ${defaultValue}`);
      }
      return setting?.value || defaultValue;
    };

    const vpsSettings = {
      minRam: getSetting('vps.min_ram', '1'),
      maxRam: getSetting('vps.max_ram', '32'),
      minCpu: getSetting('vps.min_cpu', '1'),
      maxCpu: getSetting('vps.max_cpu', '8'),
      minStorage: getSetting('vps.min_storage', '10'),
      maxStorage: getSetting('vps.max_storage', '1000'),
      storageStep: getSetting('vps.storage_step', '10'),
      ramPricePerGB: getSetting('vps.ram_price_per_gb', '0.3'),
      cpuPricePerVCore: getSetting('vps.cpu_price_per_vcore', '0.35'),
      storagePricePer10GB: getSetting('vps.storage_price_per_10gb', '0.2')
    }

    // Get Proxmox datacenter configuration to access node templates
    const proxmoxSettings = await prisma.setting.findMany({
      where: {
        category: 'Proxmox Configuration',
        key: 'proxmox.datacenters'
      }
    })

    let datacenterConfig = []
    if (proxmoxSettings.length > 0) {
      try {
        datacenterConfig = JSON.parse(proxmoxSettings[0].value)
      } catch (error) {
        console.error('Error parsing datacenter config:', error)
      }
    }

    // Get server assignments to know which CPU family is assigned to which node
    const serverAssignmentSettings = await prisma.setting.findMany({
      where: {
        category: 'Proxmox Configuration',
        key: 'proxmox.server_assignments'
      }
    })

    let serverAssignments = {}
    if (serverAssignmentSettings.length > 0) {
      try {
        serverAssignments = JSON.parse(serverAssignmentSettings[0].value)
      } catch (error) {
        console.error('Error parsing server assignments:', error)
      }
    }

    // Get CPU family template assignments (if any)
    const templateSettings = await prisma.setting.findMany({
      where: {
        category: 'Proxmox Configuration',
        key: 'proxmox.cpu_family_templates'
      }
    })

    let templateData = {}
    if (templateSettings.length > 0) {
      try {
        templateData = JSON.parse(templateSettings[0].value)
      } catch (error) {
        console.error('Error parsing template data:', error)
      }
    }

    // Get template images configuration
    const templateImageSettings = await prisma.setting.findMany({
      where: {
        category: 'Proxmox Configuration',
        key: 'proxmox.ct_template_images'
      }
    })

    let templateImageData: Record<string, Record<string, Record<string, string>>> = {}
    if (templateImageSettings.length > 0) {
      try {
        templateImageData = JSON.parse(templateImageSettings[0].value)
      } catch (error) {
        console.error('Error parsing template image data:', error)
      }
    }

    // Get template display names configuration
    const templateDisplayNameSettings = await prisma.setting.findMany({
      where: {
        category: 'Proxmox Configuration',
        key: 'proxmox.template_display_names'
      }
    })

    let templateDisplayNames: Record<string, string> = {}
    if (templateDisplayNameSettings.length > 0) {
      try {
        templateDisplayNames = JSON.parse(templateDisplayNameSettings[0].value)
      } catch (error) {
        console.error('Error parsing template display names:', error)
      }
    }

    // No fallback templates - show error if none found

    // Function to get templates for a CPU family from assigned nodes
    const getTemplatesForCpuFamily = (cpuFamily: string) => {
      const templates: string[] = [];
      
      // Find all nodes assigned to this CPU family
      const assignedNodes = Object.entries(serverAssignments)
        .filter(([nodeId, assignedCpuFamily]) => assignedCpuFamily === cpuFamily)
        .map(([nodeId]) => nodeId);

      // Get templates from all assigned nodes
      for (const datacenter of datacenterConfig) {
        if (datacenter.nodeTemplates) {
          for (const nodeId of assignedNodes) {
            const nodeTemplates = datacenter.nodeTemplates[nodeId];
            if (nodeTemplates && nodeTemplates.lxc) {
              // Add LXC templates (filter out clone templates)
              const lxcTemplates = nodeTemplates.lxc.filter((template: string) => 
                !template.includes('(toClone)')
              );
              templates.push(...lxcTemplates);
            }
          }
        }
      }

      // Remove duplicates
      const uniqueTemplates = Array.from(new Set(templates));
      
      // If no templates found, return empty array
      return uniqueTemplates;

    };



    // Function to filter out clone templates and ensure we only have OS templates with images
    const filterOSTemplates = (templates: any, datacenterId?: string, nodeId?: string) => {
      let osTemplates: string[] = [];
      
      if (typeof templates === 'string') {
        // If it's a single string, check if it's a clone template
        osTemplates = templates.includes('(toClone)') ? [] : [templates];
      } else if (Array.isArray(templates)) {
        // Filter out clone templates from array
        osTemplates = templates.filter(template => 
          typeof template === 'string' && !template.includes('(toClone)')
        );
      } else {
        osTemplates = [];
      }

        // Add image information for each template
        return osTemplates.map(template => {
          let imageUrl = '';
          
          // Try to find image from template image data
          if (datacenterId && nodeId && templateImageData[datacenterId]?.[nodeId]?.[template]) {
            imageUrl = templateImageData[datacenterId][nodeId][template];
          } else {
            // Use fallback logo based on template name
            imageUrl = getTemplateLogo(template);
          }

        // Create a clean ID from the template name
        const cleanId = template
          .replace('vztmpl/', '')
          .replace('.tar.zst', '')
          .replace(/_/g, '-')
          .toLowerCase();

        return {
          id: cleanId,
          name: templateDisplayNames[template] || template,
          logo: imageUrl,
          originalId: template // Keep original for backend reference
        };
      });
    }

    // Transform products to include template assignments
    const cpuFamilies = products.map(product => {
      let config: any = {}
      try {
        config = typeof product.configuration === 'string' 
          ? JSON.parse(product.configuration) 
          : product.configuration || {}
      } catch (error) {
        console.error(`Error parsing configuration for product ${product.id}:`, error)
        config = {}
      }

      // Find the node ID assigned to this CPU family
      const assignedNodeId = Object.entries(serverAssignments).find(
        ([nodeId, assignedCpuFamily]) => assignedCpuFamily === product.cpuFamily
      )?.[0]

      const templates = filterOSTemplates(
        getTemplatesForCpuFamily(product.cpuFamily || ''),
        datacenterData.length > 0 ? datacenterData[0].id : undefined,
        assignedNodeId
      )

      return {
        id: product.id,
        name: product.name,
        cpuFamily: product.cpuFamily,
        description: product.description,
        basePrice: product.basePrice,
        ramPricePerGB: product.ramPricePerGB,
        cpuPricePerVCore: product.cpuPricePerVCore,
        storagePricePer10GB: product.storagePricePer10GB,
        status: product.status,
        // Configuration limits
        minRam: config.minRam || vpsSettings.minRam || 1,
        maxRam: config.maxRam || vpsSettings.maxRam || 32,
        minCpu: config.minCpu || vpsSettings.minCpu || 1,
        maxCpu: config.maxCpu || vpsSettings.maxCpu || 8,
        minStorage: config.minStorage || vpsSettings.minStorage || 10,
        maxStorage: config.maxStorage || vpsSettings.maxStorage || 1000,
        storageStep: config.storageStep || vpsSettings.storageStep || 10,
        includedRam: config.includedRam || 2,
        includedCpu: config.includedCpu || 1,
        includedStorage: config.includedStorage || 20,
        // Template assignments - get templates from assigned nodes for this CPU family
        templates: templates,
        // Logo and tags - provide fallback logos based on CPU family
        logo: config.logo || getCPUFamilyLogo(product.cpuFamily || ''),
        tags: config.tags || []
      }
    })

    // Log warnings for missing configurations but don't fail the request
    const cpuFamiliesWithoutTemplates = cpuFamilies.filter(family => family.templates.length === 0)
    if (cpuFamiliesWithoutTemplates.length > 0) {
      const familyNames = cpuFamiliesWithoutTemplates.map(f => f.name).join(', ')
      console.warn(`VPS Config Warning: The following CPU families have no templates configured: ${familyNames}`)
    }

    // Log warnings for templates missing images but don't fail the request
    const templatesWithoutImages = cpuFamilies.flatMap(family => 
      family.templates.filter(template => !template.logo || template.logo === '')
    )
    if (templatesWithoutImages.length > 0) {
      const templateNames = templatesWithoutImages.map(t => t.name).join(', ')
      console.warn(`VPS Config Warning: The following templates are missing images: ${templateNames}`)
    }

    return NextResponse.json({
      success: true,
      data: {
        cpuFamilies,
        datacenters: datacenterData,
        // IPv4 options (dynamically generated from database pricing)
        ipv4Options: await generateIPv4Options(),
        // Virtualization options
        virtualizationOptions: [
          { value: 'LXC', label: 'Linux Container' },
          { value: 'KVM', label: 'KVM' }
        ]
      }
    }, {
      headers: {
        'Cache-Control': 'public, max-age=300, s-maxage=300', // 5 minute cache
      }
    })

  } catch (error) {
    console.error('Get VPS config error:', error)
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace')
    return NextResponse.json(
      { error: 'Interner Serverfehler', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}

