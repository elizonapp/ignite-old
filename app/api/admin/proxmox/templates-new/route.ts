import { 
    NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'
import { proxmoxApi } from 'proxmox-api'

// Neue, vereinfachte Template-Loading-Funktionen
export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const datacenterId = searchParams.get('datacenterId')
    
    if (!datacenterId) {
      return NextResponse.json(
        { error: 'Datacenter ID ist erforderlich' },
        { status: 400 }
      )
    }

    console.log('🔄 Neue Template-Loading-Funktion gestartet für:', datacenterId)
    
    // Konfiguration laden
    const config = await SettingsService.getProxmoxConfig()
    const datacenter = config.datacenters?.find((dc: any) => dc.id === datacenterId)
    
    if (!datacenter) {
      return NextResponse.json(
        { error: 'Datacenter nicht gefunden' },
        { status: 404 }
      )
    }

    // Neue, einfache Template-Loading-Logik
    const result = await loadTemplatesSimple(datacenter)
    
    return NextResponse.json({
      success: true,
      datacenterId,
      ...result
    })
    
  } catch (error) {
    console.error('Template-Loading-Fehler:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler'
    return NextResponse.json(
      { 
        success: false,
        error: 'Fehler beim Laden der Vorlagen: ' + errorMessage,
        datacenterId: null,
        nodeTemplates: {},
        discoveredNodes: [],
        totalTemplates: { lxc: 0, vm: 0 }
      },
      { status: 500 }
    )
  }
})

export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { datacenterId } = await request.json()
    
    if (!datacenterId) {
      return NextResponse.json(
        { error: 'Datacenter ID ist erforderlich' },
        { status: 400 }
      )
    }

    console.log('🔄 Template-Refresh gestartet für:', datacenterId)
    
    // Konfiguration laden
    const config = await SettingsService.getProxmoxConfig()
    const datacenter = config.datacenters?.find((dc: any) => dc.id === datacenterId)
    
    if (!datacenter) {
      return NextResponse.json(
        { error: 'Datacenter nicht gefunden' },
        { status: 404 }
      )
    }

    // Templates laden und speichern
    const result = await loadTemplatesSimple(datacenter)
    
    // Konfiguration aktualisieren
    const updatedDatacenters = config.datacenters.map((dc: any) => 
      dc.id === datacenterId 
        ? { ...dc, nodeTemplates: result.nodeTemplates }
        : dc
    )

    // Server-Zuweisungen aktualisieren
    const currentAssignments = config.serverAssignments || {}
    const updatedAssignments = { ...currentAssignments }
    
    let newNodesCount = 0
    for (const nodeId of result.discoveredNodes) {
      if (!updatedAssignments[nodeId]) {
        updatedAssignments[nodeId] = ''
        newNodesCount++
      }
    }

    // Speichern
    await SettingsService.setProxmoxDatacenters(updatedDatacenters)
    await SettingsService.setProxmoxServerAssignments(updatedAssignments)
    
    return NextResponse.json({
      success: true,
      message: `Vorlagen erfolgreich geladen! ${result.totalTemplates.lxc} CT-Vorlagen und ${result.totalTemplates.vm} VM-Vorlagen gefunden.`,
      nodeTemplates: result.nodeTemplates,
      totalTemplates: result.totalTemplates,
      discoveredNodes: result.discoveredNodes.length,
      newNodes: newNodesCount
    })
    
  } catch (error) {
    console.error('Template-Refresh-Fehler:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler'
    return NextResponse.json(
      { 
        success: false,
        error: 'Fehler beim Aktualisieren der Vorlagen: ' + errorMessage,
        message: 'Fehler beim Aktualisieren der Vorlagen',
        nodeTemplates: {},
        totalTemplates: { lxc: 0, vm: 0 },
        discoveredNodes: 0,
        newNodes: 0
      },
      { status: 500 }
    )
  }
})

/**
 * Neue, vereinfachte Funktion zum Laden der Proxmox-Templates
 */
async function loadTemplatesSimple(datacenter: any) {
  console.log('🔄 Starte vereinfachtes Template-Loading für:', datacenter.id)
  
  try {
    // Proxmox-Client erstellen
    const client = createProxmoxClientSimple(datacenter)
    console.log('✅ Proxmox-Client erfolgreich erstellt')
    
    // 1. Alle Knoten abrufen
    console.log('🔄 Lade Knoten...')
    const nodes = await client.nodes.$get()
    console.log(`✅ ${nodes.length} Knoten gefunden:`, nodes.map((n: any) => n.node).join(', '))
    
    const nodeTemplates: Record<string, { lxc: string[], vm: string[] }> = {}
    const discoveredNodes: string[] = []
    
    // 2. Für jeden Knoten Templates laden
    for (const node of nodes) {
      const nodeId = node.node
      discoveredNodes.push(nodeId)
      console.log(`🔄 Verarbeite Knoten: ${nodeId}`)
      
      nodeTemplates[nodeId] = { lxc: [], vm: [] }
      
      try {
        // LXC-Templates laden
        await loadLxcTemplates(client, nodeId, nodeTemplates[nodeId])
        
        // VM-Templates laden  
        await loadVmTemplates(client, nodeId, nodeTemplates[nodeId])
        
        console.log(`✅ Knoten ${nodeId}: ${nodeTemplates[nodeId].lxc.length} CT, ${nodeTemplates[nodeId].vm.length} VM`)
        
      } catch (nodeError) {
        console.error(`❌ Fehler beim Laden der Templates für Knoten ${nodeId}:`, nodeError)
        // Fehler nicht weiterwerfen, sondern mit nächstem Knoten fortfahren
      }
    }
    
    // Statistiken berechnen
    const totalLxc = Object.values(nodeTemplates).reduce((sum, templates) => sum + templates.lxc.length, 0)
    const totalVm = Object.values(nodeTemplates).reduce((sum, templates) => sum + templates.vm.length, 0)
    
    console.log(`✅ Template-Loading abgeschlossen: ${totalLxc} CT-Vorlagen, ${totalVm} VM-Vorlagen`)
    
    return {
      nodeTemplates,
      discoveredNodes,
      totalTemplates: { lxc: totalLxc, vm: totalVm }
    }
    
  } catch (error) {
    console.error('❌ Fehler beim Template-Loading:', error)
    throw error
  }
}

/**
 * LXC-Templates für einen Knoten laden
 */
async function loadLxcTemplates(client: any, nodeId: string, nodeTemplates: { lxc: string[], vm: string[] }) {
  try {
    console.log(`🔄 Lade LXC-Templates für Knoten ${nodeId}`)
    
    // Alle Storage-Volumes abrufen mit verbesserter Fehlerbehandlung
    let storage = []
    try {
      storage = await client.nodes.$(nodeId).storage.$get()
      console.log(`📦 ${storage.length} Storage-Volumes gefunden`)
    } catch (storageError) {
      console.error(`❌ Fehler beim Abrufen der Storages für Knoten ${nodeId}:`, storageError)
      
      // Alternative: Versuche direkt bekannte Storage-Namen
      console.log(`🔄 Versuche alternative Storage-Aufrufe für Knoten ${nodeId}`)
      const commonStorages = ['local', 'local-lvm', 'local-zfs', 'pve']
      
      for (const storageName of commonStorages) {
        try {
          console.log(`🔄 Teste Storage: ${storageName}`)
          const storageInfo = await client.nodes.$(nodeId).storage.$(storageName).$get()
          console.log(`✅ Storage ${storageName} gefunden:`, storageInfo)
          
          if (storageInfo.content && storageInfo.content.includes('vztmpl')) {
            storage.push({
              storage: storageName,
              content: storageInfo.content
            })
          }
        } catch (testError) {
          console.log(`⚠️ Storage ${storageName} nicht verfügbar oder nicht zugänglich`)
        }
      }
    }
    
    // Wenn immer noch keine Storages gefunden, versuche direkte Template-Abfrage
    if (storage.length === 0) {
      console.log(`🔄 Keine Storages über API gefunden, versuche direkte Template-Abfrage`)
      try {
        // Versuche direkt alle verfügbaren Templates abzurufen
        const allTemplates = await client.nodes.$(nodeId).lxc.$get()
        console.log(`📋 Direkte LXC-Abfrage: ${allTemplates.length} Container gefunden`)
        
        for (const template of allTemplates) {
          if (template.template === 1) { // Ist ein Template
            const templateName = `${template.vmid} (${template.name || 'Unnamed'})`
            nodeTemplates.lxc.push(templateName)
            console.log(`✅ CT-Template direkt gefunden: ${templateName}`)
          }
        }
      } catch (directError) {
        console.warn(`⚠️ Direkte Template-Abfrage fehlgeschlagen:`, directError)
      }
    } else {
      // Normale Storage-Verarbeitung
      for (const storageItem of storage) {
        console.log(`🔄 Prüfe Storage: ${storageItem.storage} (Content: ${storageItem.content})`)
        
        // Nur Storage mit vztmpl-Content prüfen
        if (storageItem.content && storageItem.content.includes('vztmpl')) {
          try {
            console.log(`📋 Lade Templates von Storage: ${storageItem.storage}`)
            const templates = await client.nodes.$(nodeId).storage.$(storageItem.storage).content.$get({ content: 'vztmpl' })
            
            console.log(`📋 ${templates.length} Templates in Storage ${storageItem.storage} gefunden`)
            
            for (const template of templates) {
              if (template.content === 'vztmpl' && template.volid) {
                // Template-Name aus volid extrahieren
                const templateName = template.volid.split(':')[1] || template.volid
                if (!nodeTemplates.lxc.includes(templateName)) {
                  nodeTemplates.lxc.push(templateName)
                  console.log(`✅ CT-Template hinzugefügt: ${templateName}`)
                }
              }
            }
          } catch (storageError) {
            console.warn(`⚠️ Fehler beim Laden der Templates von Storage ${storageItem.storage}:`, storageError)
          }
        }
      }
    }
    
    console.log(`✅ ${nodeTemplates.lxc.length} LXC-Templates für Knoten ${nodeId} geladen`)
    
  } catch (error) {
    console.error(`❌ Fehler beim Laden der LXC-Templates für Knoten ${nodeId}:`, error)
  }
}

/**
 * VM-Templates für einen Knoten laden
 */
async function loadVmTemplates(client: any, nodeId: string, nodeTemplates: { lxc: string[], vm: string[] }) {
  try {
    console.log(`🔄 Lade VM-Templates für Knoten ${nodeId}`)
    
    // Alle VMs abrufen
    const vms = await client.nodes.$(nodeId).qemu.$get()
    console.log(`🖥️ ${vms.length} VMs gefunden`)
    
    for (const vm of vms) {
      // Nur VMs die als Template markiert sind
      if (vm.template === 1) {
        const templateName = `${vm.vmid} (${vm.name || 'Unnamed'})`
        nodeTemplates.vm.push(templateName)
        console.log(`✅ VM-Template hinzugefügt: ${templateName}`)
      }
    }
    
    console.log(`✅ ${nodeTemplates.vm.length} VM-Templates für Knoten ${nodeId} geladen`)
    
  } catch (error) {
    console.error(`❌ Fehler beim Laden der VM-Templates für Knoten ${nodeId}:`, error)
  }
}

/**
 * Vereinfachte Proxmox-Client-Erstellung
 */
function createProxmoxClientSimple(datacenter: any) {
  console.log('🔄 Erstelle Proxmox-Client für:', datacenter.id)
  
  // URL bereinigen und Port hinzufügen
  let url = datacenter.url
  if (!url.match(/:8006$/)) {
    url = url.replace(/\/$/, '') // Trailing slash entfernen
    url = url.replace(/:\d+$/, '') // Vorhandenen Port entfernen
    url = `${url}:8006` // Port 8006 hinzufügen
  }
  
  const host = url.replace(/^https?:\/\//, '')
  const tokenId = datacenter.tokenId || datacenter.apiToken
  const tokenSecret = datacenter.tokenSecret || datacenter.apiSecret
  
  console.log(`🔧 Host: ${host}`)
  console.log(`🔧 TokenId: ${tokenId}`)
  console.log(`🔧 TokenSecret vorhanden: ${!!tokenSecret}`)
  
  if (!tokenId || !tokenSecret) {
    throw new Error(`Fehlende Authentifizierungsdaten für Datacenter ${datacenter.id}. TokenId: ${!!tokenId}, TokenSecret: ${!!tokenSecret}`)
  }
  
  return proxmoxApi({
    host: host,
    tokenID: tokenId,
    tokenSecret: tokenSecret
  })
}
