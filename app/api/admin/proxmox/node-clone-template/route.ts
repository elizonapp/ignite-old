import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'

const SETTING_KEY = 'proxmox.node_clone_templates'

// GET /api/admin/proxmox/node-clone-template?datacenterId=...&nodeId=...
export const GET = withAdmin(async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url)
    const datacenterId = searchParams.get('datacenterId') || undefined
    const nodeId = searchParams.get('nodeId') || undefined

    const mapping = await SettingsService.getSetting(SETTING_KEY, {})

    if (datacenterId && nodeId) {
      return NextResponse.json({ template: mapping?.[datacenterId]?.[nodeId] || '' })
    } else if (datacenterId) {
      return NextResponse.json({ templates: mapping?.[datacenterId] || {} })
    }

    return NextResponse.json({ templates: mapping || {} })
  } catch (error) {
    console.error('Get node clone templates error:', error)
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
})

// PUT /api/admin/proxmox/node-clone-template
// Body: { datacenterId: string, nodeId: string, template: string }
export const PUT = withAdmin(async (request: NextRequest) => {
  try {
    const { datacenterId, nodeId, template } = await request.json()

    if (!datacenterId || !nodeId) {
      return NextResponse.json({ error: 'datacenterId und nodeId sind erforderlich' }, { status: 400 })
    }

    const current = await SettingsService.getSetting(SETTING_KEY, {})
    const updated = { ...current }
    if (!updated[datacenterId]) updated[datacenterId] = {}
    updated[datacenterId][nodeId] = template || ''

    // Persist
    await (SettingsService as any).setProxmoxNodeCloneTemplates?.(updated)
    // Fallback if method not present
    if (!(SettingsService as any).setProxmoxNodeCloneTemplates) {
      // Use prisma through SettingsService.setProxmoxUserTemplates-like upsert
      const { prisma } = await import('@/lib/prisma')
      await prisma.setting.upsert({
        where: { key: SETTING_KEY },
        update: { value: JSON.stringify(updated) },
        create: {
          key: SETTING_KEY,
          value: JSON.stringify(updated),
          type: 'JSON',
          category: 'Proxmox Configuration',
          label: 'Per-node VM Clone Templates',
          description: 'Mapping of datacenterId->nodeId->VM template to clone',
          required: false,
        },
      })
      SettingsService.clearCache(SETTING_KEY)
    }

    return NextResponse.json({ message: 'Node-Klon-Template gespeichert', datacenterId, nodeId, template })
  } catch (error) {
    console.error('Set node clone template error:', error)
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
})


