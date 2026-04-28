import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'

const SETTING_KEY = 'proxmox.ct_template_images'

// Structure: { [datacenterId]: { [nodeId]: { [templateName]: imageUrl } } }

// GET /api/admin/proxmox/ct-template-images?datacenterId=...&nodeId=...
export const GET = withAdmin(async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url)
    const datacenterId = searchParams.get('datacenterId') || undefined
    const nodeId = searchParams.get('nodeId') || undefined

    const mapping = await SettingsService.getSetting(SETTING_KEY, {})

    if (datacenterId && nodeId) {
      return NextResponse.json({ images: mapping?.[datacenterId]?.[nodeId] || {} })
    } else if (datacenterId) {
      return NextResponse.json({ images: mapping?.[datacenterId] || {} })
    }

    return NextResponse.json({ images: mapping || {} })
  } catch (error) {
    console.error('Get CT template images error:', error)
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
})

// PUT /api/admin/proxmox/ct-template-images
// Body: { datacenterId: string, nodeId: string, images: Record<string,string> }
export const PUT = withAdmin(async (request: NextRequest) => {
  try {
    const { datacenterId, nodeId, images } = await request.json()

    if (!datacenterId || !nodeId || typeof images !== 'object') {
      return NextResponse.json({ error: 'datacenterId, nodeId und images sind erforderlich' }, { status: 400 })
    }

    const current = await SettingsService.getSetting(SETTING_KEY, {})
    const updated = { ...current }
    if (!updated[datacenterId]) updated[datacenterId] = {}
    updated[datacenterId][nodeId] = images || {}

    // Persist via SettingsService helper if available
    await (SettingsService as any).setProxmoxCtTemplateImages?.(updated)
    if (!(SettingsService as any).setProxmoxCtTemplateImages) {
      const { prisma } = await import('@/lib/prisma')
      await prisma.setting.upsert({
        where: { key: SETTING_KEY },
        update: { value: JSON.stringify(updated) },
        create: {
          key: SETTING_KEY,
          value: JSON.stringify(updated),
          type: 'JSON',
          category: 'Proxmox Configuration',
          label: 'CT Template Images',
          description: 'Mapping of CT templates to image URLs per datacenter/node',
          required: false,
        },
      })
      SettingsService.clearCache(SETTING_KEY)
    }

    return NextResponse.json({ message: 'CT-Template-Bilder gespeichert', datacenterId, nodeId, count: Object.keys(images || {}).length })
  } catch (error) {
    console.error('Set CT template images error:', error)
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
})


