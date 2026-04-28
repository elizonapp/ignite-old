/**
 * Kunden-API-Routen für IP-Verwaltung
 * Kunden können ihre eigenen IPs verwalten (Reverse DNS, etc.)
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifySession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createOVHClient } from '@/lib/ovh'

/**
 * GET /api/user/ip
 * Ruft alle IPs des eingeloggten Benutzers ab
 */
export async function GET(request: NextRequest) {
  try {
    const session = await verifySession(request)
    
    if (!session) {
      return NextResponse.json(
        { error: 'Authentifizierung erforderlich' },
        { status: 401 }
      )
    }
    
    // IPs des Benutzers abrufen (über Services)
    const assignments = await prisma.iPv4Assignment.findMany({
      where: {
        userId: session.user.id,
        isActive: true
      },
      include: {
        ipv4Block: {
          select: {
            id: true,
            name: true,
            network: true,
            datacenter: true,
            ovhRegion: true,
            ovhRouterName: true
          }
        },
        service: {
          select: {
            id: true,
            name: true,
            type: true,
            status: true
          }
        }
      },
      orderBy: {
        assignedAt: 'desc'
      }
    })
    
    // Informationen anreichern
    const enrichedAssignments = assignments.map(assignment => ({
      id: assignment.id,
      ipAddress: assignment.ipAddress,
      subnetMask: assignment.subnetMask,
      gateway: assignment.gateway,
      macAddress: assignment.macAddress,
      reverseDNS: assignment.reverseDNS,
      isActive: assignment.isActive,
      assignedAt: assignment.assignedAt,
      notes: assignment.notes,
      block: {
        id: assignment.ipv4Block.id,
        name: assignment.ipv4Block.name,
        network: assignment.ipv4Block.network,
        datacenter: assignment.ipv4Block.datacenter,
        region: assignment.ipv4Block.ovhRegion || assignment.ipv4Block.datacenter,
        router: assignment.ipv4Block.ovhRouterName || 'Standard'
      },
      service: assignment.service ? {
        id: assignment.service.id,
        name: assignment.service.name,
        type: assignment.service.type,
        status: assignment.service.status
      } : null
    }))
    
    return NextResponse.json({
      assignments: enrichedAssignments
    })
  } catch (error: any) {
    console.error('[User IP API] Fehler:', error)
    return NextResponse.json(
      { error: error.message || 'Fehler beim Abrufen der IPs' },
      { status: 500 }
    )
  }
}

