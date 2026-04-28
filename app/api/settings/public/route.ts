import { NextRequest, NextResponse } from 'next/server'
import { SettingsService } from '@/lib/services/settings'

// GET /api/settings/public - Get public settings (no admin required)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')

    // Only return settings that are safe for public consumption
    const publicCategories = [
      'VPS Configuration',
      'VPS Pricing', 
      'Product Configuration',
      'System Configuration'
    ]

    if (category && !publicCategories.includes(category)) {
      return NextResponse.json(
        { error: 'Category not available for public access' },
        { status: 403 }
      )
    }

    // Get public VPS settings for product configuration
    if (!category || category === 'VPS Configuration') {
      const vpsSettings = await SettingsService.getVPSLimits()
      return NextResponse.json({
        vps: vpsSettings
      })
    }

    // Get other public settings
    const settings = await SettingsService.getSettingsByCategory(
      category || 'VPS Configuration'
    )

    // Filter out sensitive settings (those with keys containing sensitive terms)
    const filteredSettings = Object.fromEntries(
      Object.entries(settings).filter(([key]) => {
        const sensitiveTerms = ['password', 'secret', 'key', 'token', 'auth']
        return !sensitiveTerms.some(term => key.toLowerCase().includes(term))
      })
    )

    return NextResponse.json(filteredSettings)
  } catch (error) {
    console.error('Get public settings error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}