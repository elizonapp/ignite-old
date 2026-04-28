import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'
import { proxmoxApi } from 'proxmox-api'

// Debug-Endpunkt um Proxmox-API-Berechtigungen zu testen
export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { datacenterId } = await request.json()
    
    if (!datacenterId) {
      return NextResponse.json(
        { error: 'Datacenter ID ist erforderlich' },
        { status: 400 }
      )
    }

    console.log('🔍 Debugge Proxmox-API-Berechtigungen für:', datacenterId)
    
    // Konfiguration laden
    const config = await SettingsService.getProxmoxConfig()
    const datacenter = config.datacenters?.find((dc: any) => dc.id === datacenterId)
    
    if (!datacenter) {
      return NextResponse.json(
        { error: 'Datacenter nicht gefunden' },
        { status: 404 }
      )
    }

    // API-Berechtigungen testen
    const permissionTest = await testProxmoxPermissions(datacenter)
    
    return NextResponse.json({
      success: true,
      datacenterId,
      permissionTest
    })
    
  } catch (error) {
    console.error('Proxmox-Berechtigungs-Test-Fehler:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler'
    return NextResponse.json(
      { 
        success: false,
        error: 'Fehler beim Testen der Berechtigungen: ' + errorMessage,
        datacenterId: null,
        permissionTest: {
          connection: false,
          nodes: [],
          permissions: {},
          errors: [errorMessage]
        }
      },
      { status: 500 }
    )
  }
})

/**
 * Teste die Proxmox-API-Berechtigungen
 */
async function testProxmoxPermissions(datacenter: any) {
  console.log('🔍 Starte Berechtigungstest für:', datacenter.id)
  
  const result = {
    connection: false,
    nodes: [] as string[],
    permissions: {} as Record<string, any>,
    errors: [] as string[]
  }
  
  try {
    // Proxmox-Client erstellen
    const client = createProxmoxClientSimple(datacenter)
    console.log('✅ Proxmox-Client erfolgreich erstellt')
    
    // 1. Verbindung testen
    console.log('🔍 Teste Verbindung...')
    const nodes = await client.nodes.$get()
    result.connection = true
    result.nodes = nodes.map((n: any) => n.node)
    console.log(`✅ Verbindung erfolgreich! ${nodes.length} Knoten gefunden`)
    
    // 2. Für jeden Knoten Berechtigungen testen
    for (const node of nodes) {
      const nodeId = node.node
      console.log(`🔍 Teste Berechtigungen für Knoten: ${nodeId}`)
      
      result.permissions[nodeId] = {
        storage: { accessible: false, error: null },
        lxc: { accessible: false, error: null },
        qemu: { accessible: false, error: null },
        storageList: []
      }
      
      // Storage-Berechtigungen testen
      try {
        console.log(`🔍 Teste Storage-Zugriff für ${nodeId}`)
        const storages = await client.nodes.$(nodeId).storage.$get()
        result.permissions[nodeId].storage.accessible = true
        result.permissions[nodeId].storageList = storages.map((s: any) => ({
          name: s.storage,
          content: s.content,
          type: s.type,
          shared: s.shared
        }))
        console.log(`✅ Storage-Zugriff erfolgreich für ${nodeId}: ${storages.length} Storages`)
      } catch (storageError) {
        const errorMessage = storageError instanceof Error ? storageError.message : 'Unbekannter Storage-Fehler'
        result.permissions[nodeId].storage.error = errorMessage
        result.errors.push(`Storage-Zugriff fehlgeschlagen für ${nodeId}: ${errorMessage}`)
        console.error(`❌ Storage-Zugriff fehlgeschlagen für ${nodeId}:`, storageError)
      }
      
      // LXC-Berechtigungen testen
      try {
        console.log(`🔍 Teste LXC-Zugriff für ${nodeId}`)
        const lxcContainers = await client.nodes.$(nodeId).lxc.$get()
        result.permissions[nodeId].lxc.accessible = true
        console.log(`✅ LXC-Zugriff erfolgreich für ${nodeId}: ${lxcContainers.length} Container`)
      } catch (lxcError) {
        const errorMessage = lxcError instanceof Error ? lxcError.message : 'Unbekannter LXC-Fehler'
        result.permissions[nodeId].lxc.error = errorMessage
        result.errors.push(`LXC-Zugriff fehlgeschlagen für ${nodeId}: ${errorMessage}`)
        console.error(`❌ LXC-Zugriff fehlgeschlagen für ${nodeId}:`, lxcError)
      }
      
      // QEMU-Berechtigungen testen
      try {
        console.log(`🔍 Teste QEMU-Zugriff für ${nodeId}`)
        const vms = await client.nodes.$(nodeId).qemu.$get()
        result.permissions[nodeId].qemu.accessible = true
        console.log(`✅ QEMU-Zugriff erfolgreich für ${nodeId}: ${vms.length} VMs`)
      } catch (qemuError) {
        const errorMessage = qemuError instanceof Error ? qemuError.message : 'Unbekannter QEMU-Fehler'
        result.permissions[nodeId].qemu.error = errorMessage
        result.errors.push(`QEMU-Zugriff fehlgeschlagen für ${nodeId}: ${errorMessage}`)
        console.error(`❌ QEMU-Zugriff fehlgeschlagen für ${nodeId}:`, qemuError)
      }
    }
    
    console.log('✅ Berechtigungstest abgeschlossen')
    
  } catch (error) {
    console.error('❌ Berechtigungstest fehlgeschlagen:', error)
    result.errors.push(`Verbindungsfehler: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`)
  }
  
  return result
}

/**
 * Vereinfachte Proxmox-Client-Erstellung
 */
function createProxmoxClientSimple(datacenter: any) {
  console.log('🔍 Erstelle Proxmox-Client für:', datacenter.id)
  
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
  
  console.log(`🔍 Host: ${host}`)
  console.log(`🔍 TokenId: ${tokenId}`)
  console.log(`🔍 TokenSecret vorhanden: ${!!tokenSecret}`)
  
  if (!tokenId || !tokenSecret) {
    throw new Error(`Fehlende Authentifizierungsdaten für Datacenter ${datacenter.id}. TokenId: ${!!tokenId}, TokenSecret: ${!!tokenSecret}`)
  }
  
  return proxmoxApi({
    host: host,
    tokenID: tokenId,
    tokenSecret: tokenSecret
  })
}
