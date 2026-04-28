import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { 
  getPriceAdjustmentSettings, 
  updatePriceAdjustmentSettings, 
  getPriceAdjustmentHistory 
} from '@/lib/price-adjustment'

// GET /api/admin/price-adjustments - Get current price adjustment settings and history
export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const [settings, history] = await Promise.all([
      getPriceAdjustmentSettings(),
      getPriceAdjustmentHistory(20)
    ])

    return NextResponse.json({
      settings,
      history
    })
  } catch (error) {
    console.error('Get price adjustments error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// PUT /api/admin/price-adjustments - Update price adjustment settings
export const PUT = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { personalAdjustment, businessAdjustment, reason } = await request.json()

    if (typeof personalAdjustment !== 'number' || typeof businessAdjustment !== 'number') {
      return NextResponse.json(
        { error: 'Preisanpassungen müssen Zahlen sein' },
        { status: 400 }
      )
    }

    if (personalAdjustment < -100 || personalAdjustment > 1000) {
      return NextResponse.json(
        { error: 'Preisanpassung für Privatkunden muss zwischen -100% und 1000% liegen' },
        { status: 400 }
      )
    }

    if (businessAdjustment < -100 || businessAdjustment > 1000) {
      return NextResponse.json(
        { error: 'Preisanpassung für Unternehmen muss zwischen -100% und 1000% liegen' },
        { status: 400 }
      )
    }

    await updatePriceAdjustmentSettings(
      personalAdjustment,
      businessAdjustment,
      user.id,
      reason
    )

    return NextResponse.json({
      message: 'Preisanpassungen erfolgreich aktualisiert',
      settings: {
        personalAdjustment,
        businessAdjustment
      }
    })
  } catch (error) {
    console.error('Update price adjustments error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler beim Aktualisieren der Preisanpassungen' },
      { status: 500 }
    )
  }
})
