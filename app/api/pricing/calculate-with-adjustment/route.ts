import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { pricingService } from '@/lib/services/pricing'
import { InputValidator } from '@/lib/validation'

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { 
      type, 
      configuration, 
      accountType = user.accountType 
    } = await request.json()

    if (!type || !configuration) {
      return NextResponse.json(
        { error: 'Typ und Konfiguration sind erforderlich' },
        { status: 400 }
      )
    }

    if (!['VPS', 'DEDICATED'].includes(type)) {
      return NextResponse.json(
        { error: 'Ungültiger Produkttyp' },
        { status: 400 }
      )
    }

    let result
    if (type === 'VPS') {
      result = await pricingService.calculatePricingWithAdjustment(
        configuration,
        accountType
      )
    } else {
      result = await pricingService.calculateDedicatedPricingWithAdjustment(
        configuration,
        accountType
      )
    }

    return NextResponse.json({ pricing: result })
  } catch (error) {
    console.error('Pricing calculation error:', error)
    return NextResponse.json(
      { error: 'Fehler bei der Preisberechnung' },
      { status: 500 }
    )
  }
})
