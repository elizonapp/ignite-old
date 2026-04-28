import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

// GET /api/admin/settings - Get all settings
export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')

    const where = category ? { category } : {}
    
    const settings = await prisma.setting.findMany({
      where: {
        ...where,
        visible: true
      },
      orderBy: [
        { category: 'asc' },
        { label: 'asc' }
      ]
    })

    // Group settings by category
    const settingsByCategory = settings.reduce((acc: Record<string, any[]>, setting: any) => {
      if (!acc[setting.category]) {
        acc[setting.category] = []
      }
      acc[setting.category].push(setting)
      return acc
    }, {} as Record<string, any[]>)

    return NextResponse.json({ 
      settings: settingsByCategory,
      categories: Object.keys(settingsByCategory)
    })
  } catch (error) {
    console.error('Get settings error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// PUT /api/admin/settings - Update multiple settings
export const PUT = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { settings } = await request.json()

    if (!settings || !Array.isArray(settings)) {
      return NextResponse.json(
        { error: 'Einstellungs-Array ist erforderlich' },
        { status: 400 }
      )
    }

    // Validate and update each setting
    const updates = []
    for (const { key, value } of settings) {
      if (!key) {
        continue
      }

      const existingSetting = await prisma.setting.findUnique({
        where: { key }
      })

      if (!existingSetting) {
        continue
      }

      // Validate value based on setting type and constraints
      const validatedValue = validateSettingValue(value, existingSetting)
      if (validatedValue === null) {
        return NextResponse.json(
          { error: `Ungültiger Wert für Einstellung: ${key}` },
          { status: 400 }
        )
      }

      updates.push(
        prisma.setting.update({
          where: { key },
          data: { value: String(validatedValue) }
        })
      )
    }

    await Promise.all(updates)

    return NextResponse.json({
      message: `${updates.length} Einstellungen erfolgreich aktualisiert`
    })
  } catch (error) {
    console.error('Update settings error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/admin/settings - Create new setting
export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const {
      key,
      value,
      type,
      category,
      label,
      description,
      min,
      max,
      options,
      required = false,
      visible = true
    } = await request.json()

    if (!key || !type || !category || !label) {
      return NextResponse.json(
        { error: 'Schlüssel, Typ, Kategorie und Label sind erforderlich' },
        { status: 400 }
      )
    }

    const existingSetting = await prisma.setting.findUnique({
      where: { key }
    })

    if (existingSetting) {
      return NextResponse.json(
        { error: 'Einstellung mit diesem Schlüssel existiert bereits' },
        { status: 409 }
      )
    }

    const setting = await prisma.setting.create({
      data: {
        key,
        value: String(value || ''),
        type,
        category,
        label,
        description,
        min,
        max,
        options: options ? JSON.stringify(options) : null,
        required,
        visible
      }
    })

    return NextResponse.json({
      message: 'Einstellung erfolgreich erstellt',
      setting
    }, { status: 201 })
  } catch (error) {
    console.error('Create setting error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// SECURITY FIX: Helper function to validate template structure
function isValidTemplateStructure(obj: any): boolean {
  if (typeof obj !== 'object' || obj === null) return false
  
  // Basic validation for template objects
  for (const key in obj) {
    if (typeof key !== 'string' || key.length > 100) return false
    if (typeof obj[key] !== 'string' && typeof obj[key] !== 'object') return false
    if (typeof obj[key] === 'string' && obj[key].length > 1000) return false
  }
  
  return true
}

function validateSettingValue(value: any, setting: any): any {
  switch (setting.type) {
    case 'NUMBER':
      const numValue = parseFloat(value)
      if (isNaN(numValue)) return null
      if (setting.min !== null && numValue < setting.min) return null
      if (setting.max !== null && numValue > setting.max) return null
      return numValue

    case 'BOOLEAN':
      return Boolean(value)

    case 'STRING':
      const strValue = String(value)
      if (setting.min !== null && strValue.length < setting.min) return null
      if (setting.max !== null && strValue.length > setting.max) return null
      return strValue

    case 'JSON':
      try {
        // SECURITY FIX: Validate JSON structure and content
        const parsed = JSON.parse(value)
        if (typeof parsed !== 'object' || parsed === null) {
          return null
        }
        // Additional validation for specific setting types
        if (setting.key.includes('templates') && !isValidTemplateStructure(parsed)) {
          return null
        }
        return JSON.stringify(parsed)
      } catch {
        return null
      }

    case 'SELECT':
      if (setting.options) {
        try {
          const validOptions = JSON.parse(setting.options)
          return validOptions.includes(value) ? value : null
        } catch {
          return null
        }
      }
      return value

    case 'MULTISELECT':
      if (setting.options && Array.isArray(value)) {
        try {
          const validOptions = JSON.parse(setting.options)
          return value.every(v => validOptions.includes(v)) ? JSON.stringify(value) : null
        } catch {
          return null
        }
      }
      return null

    default:
      return value
  }
}