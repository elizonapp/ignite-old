/**
 * Admin-API-Route für OVH-MAC-Verwaltung
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifySession } from '@/lib/auth'
import { OVHSyncService } from '@/lib/ovh-sync'

/**
 * POST /api/admin/ipv4/ovh-mac
 * Erstellt eine MAC-Adresse bei OVH für eine IP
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
    const { serverName, ipAddress, blockNetwork } = body
    
    if (!serverName || !ipAddress) {
      return NextResponse.json(
        { error: 'Server Name und IP-Adresse erforderlich' },
        { status: 400 }
      )
    }
    
    // MAC bei OVH erstellen
    const result = await OVHSyncService.createOVHMacForIP(serverName, ipAddress)
    
    return NextResponse.json({
      success: true,
      result
    })
  } catch (error: any) {
    console.error('[Admin OVH MAC API] Fehler:', error)
    return NextResponse.json(
      { error: error.message || 'Fehler beim Erstellen der MAC-Adresse' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/admin/ipv4/ovh-mac
 * Löscht eine MAC-Adresse bei OVH
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await verifySession(request)
    
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin-Berechtigung erforderlich' },
        { status: 403 }
      )
    }
    
    const { searchParams } = new URL(request.url)
    const serverName = searchParams.get('serverName')
    const macAddress = searchParams.get('macAddress')
    const ipAddress = searchParams.get('ipAddress') || undefined
    
    if (!serverName || !macAddress) {
      return NextResponse.json(
        { error: 'Server Name und MAC-Adresse erforderlich' },
        { status: 400 }
      )
    }
    
    // MAC bei OVH löschen
    await OVHSyncService.deleteOVHMac(serverName, macAddress, ipAddress)
    
    return NextResponse.json({
      success: true,
      message: 'MAC-Adresse erfolgreich gelöscht'
    })
  } catch (error: any) {
    console.error('[Admin OVH MAC API] Fehler:', error)
    return NextResponse.json(
      { error: error.message || 'Fehler beim Löschen der MAC-Adresse' },
      { status: 500 }
    )
  }
}

