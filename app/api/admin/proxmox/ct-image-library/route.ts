import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { SettingsService } from '@/lib/services/settings'

const SETTING_KEY = 'proxmox.ct_image_library'

// GET /api/admin/proxmox/ct-image-library - list global CT image URLs
export const GET = withAdmin(async () => {
  try {
    const images = await SettingsService.getSetting(SETTING_KEY, [])
    return NextResponse.json({ images })
  } catch (error) {
    console.error('Get CT image library error:', error)
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
})

// POST /api/admin/proxmox/ct-image-library - add a new image URL
// Body: { url: string }
export const POST = withAdmin(async (request: NextRequest) => {
  try {
    const { url } = await request.json()
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'URL ist erforderlich' }, { status: 400 })
    }

    const current = await SettingsService.getSetting(SETTING_KEY, []) as string[]
    if (!current.includes(url)) current.push(url)

    await (SettingsService as any).setProxmoxCtImageLibrary?.(current)
    if (!(SettingsService as any).setProxmoxCtImageLibrary) {
      const { prisma } = await import('@/lib/prisma')
      await prisma.setting.upsert({
        where: { key: SETTING_KEY },
        update: { value: JSON.stringify(current) },
        create: {
          key: SETTING_KEY,
          value: JSON.stringify(current),
          type: 'JSON',
          category: 'Proxmox Configuration',
          label: 'CT Image Library',
          description: 'Global library of CT image URLs for template previews',
          required: false
        }
      })
      SettingsService.clearCache(SETTING_KEY)
    }

    return NextResponse.json({ message: 'Bild hinzugefügt', count: current.length })
  } catch (error) {
    console.error('Add CT image to library error:', error)
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
})

// DELETE /api/admin/proxmox/ct-image-library - remove an image URL
// Body: { url: string }
export const DELETE = withAdmin(async (request: NextRequest) => {
  try {
    const { url } = await request.json()
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'URL ist erforderlich' }, { status: 400 })
    }

    const current = await SettingsService.getSetting(SETTING_KEY, []) as string[]
    const next = (current || []).filter((u) => u !== url)

    await (SettingsService as any).setProxmoxCtImageLibrary?.(next)
    if (!(SettingsService as any).setProxmoxCtImageLibrary) {
      const { prisma } = await import('@/lib/prisma')
      await prisma.setting.upsert({
        where: { key: SETTING_KEY },
        update: { value: JSON.stringify(next) },
        create: {
          key: SETTING_KEY,
          value: JSON.stringify(next),
          type: 'JSON',
          category: 'Proxmox Configuration',
          label: 'CT Image Library',
          description: 'Global library of CT image URLs for template previews',
          required: false
        }
      })
      SettingsService.clearCache(SETTING_KEY)
    }

    return NextResponse.json({ message: 'Bild entfernt', count: next.length })
  } catch (error) {
    console.error('Remove CT image from library error:', error)
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
})


