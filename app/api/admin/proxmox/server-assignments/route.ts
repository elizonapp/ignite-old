import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'
import { proxmoxService } from '@/lib/proxmox'

// POST /api/admin/proxmox/server-assignments - Update server CPU family assignments
export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    let body;
    try {
      body = await request.json()
    } catch (parseError) {
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      )
    }

    const { serverAssignments } = body

    if (!serverAssignments || typeof serverAssignments !== 'object' || Array.isArray(serverAssignments)) {
      return NextResponse.json(
        { error: 'Server assignments must be an object' },
        { status: 400 }
      )
    }

    // Add validation for serverAssignments structure
    for (const [serverId, assignment] of Object.entries(serverAssignments)) {
      if (typeof serverId !== 'string' || !serverId.trim()) {
        return NextResponse.json(
          { error: 'Server ID must be a non-empty string' },
          { status: 400 }
        )
      }
      // Add additional validation for assignment structure based on your requirements
    }

    // Update the assignments
    await SettingsService.setProxmoxServerAssignments(serverAssignments)
    
    // Reload the service configuration
    await proxmoxService.reloadConfiguration()

    return NextResponse.json({
      message: 'Server assignments updated successfully',
      success: true
    })
  } catch (error) {
    console.error('Update server assignments error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})