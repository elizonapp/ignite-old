/**
 * Kunden-API-Routen für einzelne IPv4-Zuweisungen
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifySession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createOVHClient } from '@/lib/ovh'

/**
 * GET /api/user/ipv4/[assignmentId]
 * Ruft Details einer IP-Zuweisung ab
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ assignmentId: string }> }
) {
  try {
    const session = await verifySession(request)
    
    if (!session) {
      return NextResponse.json(
        { error: 'Authentifizierung erforderlich' },
        { status: 401 }
      )
    }
    
    const { assignmentId } = await params
    
    // IP-Zuweisung abrufen und prüfen, ob sie dem Benutzer gehört
    const assignment = await prisma.iPv4Assignment.findFirst({
      where: {
        id: assignmentId,
        userId: session.user.id
      },
      include: {
        ipv4Block: {
          select: {
            id: true,
            name: true,
            network: true,
            datacenter: true,
            ovhRegion: true,
            ovhRouterName: true,
            gateway: true,
            subnetMask: true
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
      }
    })
    
    if (!assignment) {
      return NextResponse.json(
        { error: 'IP-Zuweisung nicht gefunden' },
        { status: 404 }
      )
    }
    
    // Anreichern mit Region/Router-Info (aber nicht OVH-spezifisch benennen)
    return NextResponse.json({
      assignment: {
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
          region: assignment.ipv4Block.ovhRegion || assignment.ipv4Block.datacenter,
          router: assignment.ipv4Block.ovhRouterName || 'Standard',
          gateway: assignment.ipv4Block.gateway,
          subnetMask: assignment.ipv4Block.subnetMask
        },
        service: assignment.service
      }
    })
  } catch (error: any) {
    console.error('[User IPv4 API] Fehler:', error)
    return NextResponse.json(
      { error: error.message || 'Fehler beim Abrufen der IP' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/user/ipv4/[assignmentId]
 * Aktualisiert eine IP-Zuweisung
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ assignmentId: string }> }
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
    
    const updateData: any = {}
    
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
          
          updateData.lastOvhSync = new Date()
        } catch (error: any) {
          console.error('[User IPv4 API] Fehler beim Aktualisieren des Reverse DNS bei OVH:', error)
          // Weiter mit DB-Update, auch wenn OVH fehlschlägt
        }
      }
      
      updateData.reverseDNS = reverseDNS
    }
    
    // Notizen aktualisieren
    if (body.notes !== undefined) {
      updateData.notes = body.notes
    }
    
    // Datenbank aktualisieren
    const updatedAssignment = await prisma.iPv4Assignment.update({
      where: { id: assignmentId },
      data: updateData,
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

