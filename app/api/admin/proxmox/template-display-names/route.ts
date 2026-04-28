import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'

const SETTING_KEY = 'proxmox.template_display_names'

// Structure: { [templateId]: displayName }

// GET /api/admin/proxmox/template-display-names - Get all template display names
export const GET = withAdmin(async () => {
  try {
    const displayNames = await SettingsService.getSetting(SETTING_KEY, {})
    return NextResponse.json({ displayNames })
  } catch (error) {
    console.error('Get template display names error:', error)
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
})

// PUT /api/admin/proxmox/template-display-names - Update template display names
// Body: { displayNames: Record<string, string> }
export const PUT = withAdmin(async (request: NextRequest) => {
  try {
    const { displayNames } = await request.json()

    if (!displayNames || typeof displayNames !== 'object') {
      return NextResponse.json({ error: 'displayNames ist erforderlich und muss ein Objekt sein' }, { status: 400 })
    }

    // Validate that all values are strings
    for (const [templateId, displayName] of Object.entries(displayNames)) {
      if (typeof displayName !== 'string') {
        return NextResponse.json({ 
          error: `Anzeigename für Template "${templateId}" muss ein String sein` 
        }, { status: 400 })
      }
    }

    // Save the display names
    const { prisma } = await import('@/lib/prisma')
    await prisma.setting.upsert({
      where: { key: SETTING_KEY },
      update: { value: JSON.stringify(displayNames) },
      create: {
        key: SETTING_KEY,
        value: JSON.stringify(displayNames),
        type: 'JSON',
        category: 'Proxmox Configuration',
        label: 'Template Display Names',
        description: 'Custom display names for Proxmox templates',
        required: false,
      },
    })
    SettingsService.clearCache(SETTING_KEY)

    return NextResponse.json({ 
      message: 'Template-Anzeigenamen erfolgreich aktualisiert',
      count: Object.keys(displayNames).length 
    })
  } catch (error) {
    console.error('Update template display names error:', error)
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
})

// DELETE /api/admin/proxmox/template-display-names - Clear all template display names
export const DELETE = withAdmin(async () => {
  try {
    const { prisma } = await import('@/lib/prisma')
    await prisma.setting.deleteMany({
      where: { key: SETTING_KEY }
    })
    SettingsService.clearCache(SETTING_KEY)

    return NextResponse.json({ message: 'Template-Anzeigenamen erfolgreich gelöscht' })
  } catch (error) {
    console.error('Clear template display names error:', error)
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
})
