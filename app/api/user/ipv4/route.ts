/**
 * Kunden-API-Routen für IPv4-Verwaltung
 * Kunden können ihre eigenen IPs verwalten (Reverse DNS, etc.)
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifySession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createOVHClient } from '@/lib/ovh'
import { OVHSyncService } from '@/lib/ovh-sync'

/**
 * GET /api/user/ipv4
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
    
    // OVH-Informationen anreichern (aber nicht zeigen, dass es OVH ist)
    const enrichedAssignments = assignments.map(assignment => ({
      id: assignment.id,
      ipAddress: assignment.ipAddress,
      subnetMask: assignment.subnetMask,
      gateway: assignment.gateway,
      macAddress: assignment.macAddress,
      reverseDNS: assignment.reverseDNS,
      assignedAt: assignment.assignedAt,
      notes: assignment.notes,
      block: {
        id: assignment.ipv4Block.id,
        name: assignment.ipv4Block.name,
        network: assignment.ipv4Block.network,
        datacenter: assignment.ipv4Block.datacenter,
        // Region und Router anzeigen (aber nicht OVH-spezifisch benennen)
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
    console.error('[User IPv4 API] Fehler:', error)
    return NextResponse.json(
      { error: error.message || 'Fehler beim Abrufen der IPs' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/user/ipv4/[assignmentId]
 * Aktualisiert eine IP-Zuweisung (z.B. Reverse DNS)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ assignmentId?: string }> }
) {
  try {
    const session = await verifySession(request)
    
    if (!session) {
      return NextResponse.json(
        { error: 'Authentifizierung erforderlich' },
        { status: 401 }
      )
    }
    
    const body = await request.json()
    const { assignmentId } = await params
    
    if (!assignmentId) {
      return NextResponse.json(
        { error: 'Assignment ID erforderlich' },
        { status: 400 }
      )
    }
    
    // IP-Zuweisung abrufen und prüfen, ob sie dem Benutzer gehört
    const assignment = await prisma.iPv4Assignment.findFirst({
      where: {
        id: assignmentId,
        userId: session.user.id
      },
      include: {
        ipv4Block: true
      }
    })
    
    if (!assignment) {
      return NextResponse.json(
        { error: 'IP-Zuweisung nicht gefunden' },
        { status: 404 }
      )
    }
    
    // Reverse DNS aktualisieren
    if (body.reverseDNS !== undefined) {
      const reverseDNS = body.reverseDNS || null
      
      // Auch bei OVH aktualisieren
      if (assignment.ipv4Block.ovhServerName) {
        try {
          const client = createOVHClient()
          
          if (reverseDNS) {
            // Reverse DNS setzen
            const reverseHostname = reverseDNS.endsWith('.') ? reverseDNS : reverseDNS + '.'
            await client.setReverseDNS(
              assignment.ipv4Block.network,
              reverseHostname,
              assignment.ipAddress
            )
          } else {
            // Reverse DNS löschen
            await client.deleteReverseDNS(
              assignment.ipv4Block.network,
              assignment.ipAddress
            )
          }
        } catch (error: any) {
          console.error('[User IPv4 API] Fehler beim Aktualisieren des Reverse DNS bei OVH:', error)
          // Weiter mit DB-Update, auch wenn OVH fehlschlägt
        }
      }
      
      // Datenbank aktualisieren
      await prisma.iPv4Assignment.update({
        where: { id: assignmentId },
        data: {
          reverseDNS: reverseDNS,
          lastOvhSync: assignment.ipv4Block.ovhServerName ? new Date() : undefined
        }
      })
    }
    
    // Notizen aktualisieren
    if (body.notes !== undefined) {
      await prisma.iPv4Assignment.update({
        where: { id: assignmentId },
        data: {
          notes: body.notes
        }
      })
    }
    
    // Aktualisierte Zuweisung zurückgeben
    const updatedAssignment = await prisma.iPv4Assignment.findUnique({
      where: { id: assignmentId },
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
        }
      }
    })
    
    return NextResponse.json({
      success: true,
      assignment: updatedAssignment
    })
  } catch (error: any) {
    console.error('[User IPv4 API] Fehler:', error)
    return NextResponse.json(
      { error: error.message || 'Fehler beim Aktualisieren der IP' },
      { status: 500 }
    )
  }
}

