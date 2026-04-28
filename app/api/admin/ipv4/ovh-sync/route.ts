/**
 * Admin-API-Route für OVH-Synchronisierung
 * Integriert die OVH-Test-Funktionalität in die normale Admin-Verwaltung
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifySession } from '@/lib/auth'
import { OVHSyncService } from '@/lib/ovh-sync'
import { createOVHClient } from '@/lib/ovh'

/**
 * POST /api/admin/ipv4/ovh-sync
 * Synchronisiert alle IP-Blöcke von einem OVH-Server
 */
export async function POST(request: NextRequest) {
  try {
    const session = await verifySession(request)
    
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin-Berechtigung erforderlich' },
        { status: 403 }
      )
    }
    
    const body = await request.json()
    const { serverName } = body
    
    if (!serverName) {
      return NextResponse.json(
        { error: 'OVH Server Name erforderlich' },
        { status: 400 }
      )
    }
    
    // IP-Blöcke von OVH synchronisieren
    const result = await OVHSyncService.syncIPBlocksFromOVH(serverName)
    
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('[Admin OVH Sync API] Fehler:', error)
    return NextResponse.json(
      { error: error.message || 'Fehler beim Synchronisieren' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/admin/ipv4/ovh-sync
 * Ruft OVH-Server-Informationen ab
 */
export async function GET(request: NextRequest) {
  try {
    const session = await verifySession(request)
    
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin-Berechtigung erforderlich' },
        { status: 403 }
      )
    }
    
    const { searchParams } = new URL(request.url)
    const serverName = searchParams.get('serverName') || process.env.OVH_SERVER_NAME || 'ns3203206.ip-141-95-33.eu'
    const action = searchParams.get('action')
    
    if (action === 'server-info') {
      try {
        const client = createOVHClient()
        const serverInfo = await client.get(`/dedicated/server/${serverName}`) as any
        
        return NextResponse.json({
          success: true,
          serverInfo
        })
      } catch (error: any) {
        return NextResponse.json(
          { error: error.message || 'Fehler beim Abrufen der Server-Informationen' },
          { status: 500 }
        )
      }
    }
    
    if (action === 'ip-blocks') {
      try {
        const client = createOVHClient()
        const serverIps = await client.get(`/dedicated/server/${serverName}/ips`) as string[]
        
        // IPv4-Blöcke filtern
        const ipv4Blocks = serverIps.filter(ip => {
          if (ip.includes(':')) return false
          const [ipAddr, cidr] = ip.split('/')
          const cidrNum = parseInt(cidr || '32')
          return cidr && cidrNum < 32
        })
        
        return NextResponse.json({
          success: true,
          blocks: ipv4Blocks,
          totalIPs: serverIps.length,
          ipv4Blocks: ipv4Blocks.length
        })
      } catch (error: any) {
        return NextResponse.json(
          { error: error.message || 'Fehler beim Abrufen der IP-Blöcke' },
          { status: 500 }
        )
      }
    }
    
    return NextResponse.json(
      { error: 'Ungültige Aktion' },
      { status: 400 }
    )
  } catch (error: any) {
    console.error('[Admin OVH Sync API] Fehler:', error)
    return NextResponse.json(
      { error: error.message || 'Fehler beim Abrufen der Informationen' },
      { status: 500 }
    )
  }
}

