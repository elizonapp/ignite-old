/**
 * Admin-API-Route für IP-Block-Netzwerk-Konfiguration
 * Erlaubt das Ändern von Gateway und Netzadresse
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifySession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { OVHSyncService } from '@/lib/ovh-sync'

/**
 * PUT /api/admin/ipv4/blocks/[blockId]/network-config
 * Aktualisiert Gateway und Netzadresse eines Blocks
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ blockId: string }> }
) {
  try {
    const session = await verifySession(request)
    
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin-Berechtigung erforderlich' },
        { status: 403 }
      )
    }
    
    const { blockId } = await params
    const body = await request.json()
    const { gateway, network } = body
    
    if (!gateway && !network) {
      return NextResponse.json(
        { error: 'Gateway oder Netzadresse muss angegeben werden' },
        { status: 400 }
      )
    }
    
    // Block aktualisieren
    const updatedBlock = await OVHSyncService.updateBlockNetworkConfig(
      blockId,
      gateway,
      network
    )
    
    return NextResponse.json({
      success: true,
      block: updatedBlock
    })
  } catch (error: any) {
    console.error('[Admin IP Block Config API] Fehler:', error)
    return NextResponse.json(
      { error: error.message || 'Fehler beim Aktualisieren der Block-Konfiguration' },
      { status: 500 }
    )
  }
}

