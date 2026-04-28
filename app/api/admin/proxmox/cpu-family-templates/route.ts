import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'

// PUT /api/admin/proxmox/cpu-family-templates - Upsert CPU family -> VM template mapping
export const PUT = withAdmin(async (request: NextRequest) => {
  try {
    const { mapping } = await request.json()

    if (!mapping || typeof mapping !== 'object') {
      return NextResponse.json(
        { error: 'Mapping-Objekt ist erforderlich' },
        { status: 400 }
      )
    }

    await SettingsService.setProxmoxCpuFamilyTemplates(mapping)

    return NextResponse.json({ message: 'CPU-Familie-Templates aktualisiert', count: Object.keys(mapping).length })
  } catch (error) {
    console.error('Update CPU family templates error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})


