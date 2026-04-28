import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'
import { proxmoxApi } from 'proxmox-api'

// Test-Verbindung zu Proxmox und zeige verfügbare Templates
export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { datacenterId } = await request.json()
    
    if (!datacenterId) {
      return NextResponse.json(
        { error: 'Datacenter ID ist erforderlich' },
        { status: 400 }
      )
    }

    console.log('🧪 Teste Proxmox-Verbindung für:', datacenterId)
    
    // Konfiguration laden
    const config = await SettingsService.getProxmoxConfig()
    const datacenter = config.datacenters?.find((dc: any) => dc.id === datacenterId)
    
    if (!datacenter) {
      return NextResponse.json(
        { error: 'Datacenter nicht gefunden' },
        { status: 404 }
      )
    }

    // Test-Verbindung
    const testResult = await testProxmoxConnection(datacenter)
    
    return NextResponse.json({
      success: true,
      datacenterId,
      connectionTest: testResult
    })
    
  } catch (error) {
    console.error('Proxmox-Verbindungstest-Fehler:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler'
    return NextResponse.json(
      { 
        success: false,
        error: 'Fehler beim Testen der Verbindung: ' + errorMessage,
        datacenterId: null,
        connectionTest: {
          connection: false,
          nodes: [],
          templates: {},
          errors: [errorMessage]
        }
      },
      { status: 500 }
    )
  }
})

/**
 * Teste die Proxmox-Verbindung und zeige verfügbare Templates
 */
async function testProxmoxConnection(datacenter: any) {
  console.log('🧪 Starte Verbindungstest für:', datacenter.id)
  
  const result = {
    connection: false,
    nodes: [] as string[],
    templates: {} as Record<string, any>,
    errors: [] as string[]
  }
  
  try {
    // Proxmox-Client erstellen
    const client = createProxmoxClientSimple(datacenter)
    console.log('✅ Proxmox-Client erfolgreich erstellt')
    
    // Verbindung testen - Knoten abrufen
    console.log('🧪 Teste Verbindung...')
    const nodes = await client.nodes.$get()
    result.connection = true
    result.nodes = nodes.map((n: any) => n.node)
    console.log(`✅ Verbindung erfolgreich! ${nodes.length} Knoten gefunden:`, result.nodes)
    
    // Für jeden Knoten Templates testen
    for (const node of nodes) {
      const nodeId = node.node
      console.log(`🧪 Teste Templates für Knoten: ${nodeId}`)
      
      result.templates[nodeId] = {
        lxc: [],
        vm: [],
        storages: []
      }
      
        try {
          // Storage-Volumes abrufen mit verbesserter Fehlerbehandlung
          let storages: any[] = []
          try {
            storages = await client.nodes.$(nodeId).storage.$get()
            console.log(`🧪 ${storages.length} Storages über API gefunden für ${nodeId}`)
          } catch (storageError) {
            console.error(`🧪 Storage-API-Fehler für ${nodeId}:`, storageError)
            
            // Versuche alternative Storage-Aufrufe
            const commonStorages = ['local', 'local-lvm', 'local-zfs', 'pve']
            for (const storageName of commonStorages) {
              try {
                const storageInfo = await client.nodes.$(nodeId).storage.$(storageName).$get()
                storages.push(storageInfo)
                console.log(`🧪 Storage ${storageName} gefunden für ${nodeId}`)
              } catch (testError) {
                console.log(`🧪 Storage ${storageName} nicht verfügbar für ${nodeId}`)
              }
            }
          }
          
          result.templates[nodeId].storages = storages.map((s: any) => ({
            name: s.storage || s.name || 'unknown',
            content: s.content || 'unknown',
            supportsVztmpl: s.content && s.content.includes('vztmpl'),
            details: s
          }))
        
        // LXC-Templates von unterstützten Storages abrufen
        for (const storage of storages) {
          const storageName = storage.storage || storage.name
          if (storage.content && storage.content.includes('vztmpl')) {
            try {
              const templates = await client.nodes.$(nodeId).storage.$(storageName).content.$get({ content: 'vztmpl' })
              const lxcTemplates = templates
                .filter((t: any) => t.content === 'vztmpl' && t.volid)
                .map((t: any) => t.volid.split(':')[1] || t.volid)
              
              result.templates[nodeId].lxc.push(...lxcTemplates)
            } catch (templateError) {
              result.errors.push(`Fehler beim Laden der LXC-Templates von Storage ${storageName}: ${templateError}`)
            }
          }
        }
        
        // Alternative: Direkte LXC-Template-Abfrage wenn keine Storage-Templates gefunden
        if (result.templates[nodeId].lxc.length === 0) {
          try {
            console.log(`🧪 Versuche direkte LXC-Template-Abfrage für ${nodeId}`)
            const allLxc = await client.nodes.$(nodeId).lxc.$get()
            console.log(`🧪 ${allLxc.length} LXC-Container gefunden für ${nodeId}`)
            
            const lxcTemplates = allLxc
              .filter((lxc: any) => lxc.template === 1)
              .map((lxc: any) => `${lxc.vmid} (${lxc.name || 'Unnamed'})`)
            
            result.templates[nodeId].lxc.push(...lxcTemplates)
            console.log(`🧪 ${lxcTemplates.length} LXC-Templates direkt gefunden für ${nodeId}`)
          } catch (directError) {
            result.errors.push(`Fehler bei direkter LXC-Template-Abfrage für ${nodeId}: ${directError}`)
          }
        }
        
        // VM-Templates abrufen
        try {
          const vms = await client.nodes.$(nodeId).qemu.$get()
          const vmTemplates = vms
            .filter((vm: any) => vm.template === 1)
            .map((vm: any) => `${vm.vmid} (${vm.name || 'Unnamed'})`)
          
          result.templates[nodeId].vm = vmTemplates
        } catch (vmError) {
          result.errors.push(`Fehler beim Laden der VM-Templates: ${vmError}`)
        }
        
        console.log(`✅ Knoten ${nodeId}: ${result.templates[nodeId].lxc.length} CT, ${result.templates[nodeId].vm.length} VM`)
        
      } catch (nodeError) {
        result.errors.push(`Fehler beim Verarbeiten von Knoten ${nodeId}: ${nodeError}`)
      }
    }
    
    console.log('✅ Verbindungstest abgeschlossen')
    
  } catch (error) {
    console.error('❌ Verbindungstest fehlgeschlagen:', error)
    result.errors.push(`Verbindungsfehler: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`)
  }
  
  return result
}

/**
 * Vereinfachte Proxmox-Client-Erstellung
 */
function createProxmoxClientSimple(datacenter: any) {
  console.log('🧪 Erstelle Proxmox-Client für:', datacenter.id)
  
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
  
  console.log(`🧪 Host: ${host}`)
  console.log(`🧪 TokenId: ${tokenId}`)
  console.log(`🧪 TokenSecret vorhanden: ${!!tokenSecret}`)
  
  if (!tokenId || !tokenSecret) {
    throw new Error(`Fehlende Authentifizierungsdaten für Datacenter ${datacenter.id}. TokenId: ${!!tokenId}, TokenSecret: ${!!tokenSecret}`)
  }
  
  return proxmoxApi({
    host: host,
    tokenID: tokenId,
    tokenSecret: tokenSecret
  })
}
