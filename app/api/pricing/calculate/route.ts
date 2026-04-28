import { NextRequest, NextResponse } from 'next/server'
import { pricingService } from '@/lib/services/pricing'
import { InputValidator, ValidationError } from '@/lib/validation'
import { pricingRateLimit } from '@/lib/rateLimit'

// POST /api/pricing/calculate - Calculate pricing for configurations (public endpoint for calculators)
export async function POST(request: NextRequest) {
  // Apply rate limiting
  const rateLimit = pricingRateLimit(request)
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Zu viele Anfragen. Bitte versuchen Sie es später erneut.' },
      { 
        status: 429,
        headers: {
          'X-RateLimit-Limit': '30',
          'X-RateLimit-Remaining': rateLimit.remaining.toString(),
          'X-RateLimit-Reset': rateLimit.reset.toString()
        }
      }
    )
  }
  try {
    const body = await request.json()
    
    // Validate required fields
    const type = InputValidator.validateEnum(body.type, 'type', ['VPS', 'DEDICATED'])
    
    if (!body.configuration || typeof body.configuration !== 'object') {
      return NextResponse.json(
        { error: 'Konfigurationsobjekt ist erforderlich' },
        { status: 400 }
      )
    }

    let result
    try {
      // SECURITY FIX: Enhanced server-side validation
      await pricingService.validateConfiguration(type, body.configuration)

      // Additional security checks
      if (type === 'VPS') {
        // Validate VPS configuration limits
        const config = body.configuration
        if (config.ram && (config.ram < 1 || config.ram > 128)) {
          throw new ValidationError('RAM must be between 1GB and 128GB')
        }
        if (config.cpu && (config.cpu < 1 || config.cpu > 32)) {
          throw new ValidationError('CPU cores must be between 1 and 32')
        }
        if (config.storage && (config.storage < 10 || config.storage > 5000)) {
          throw new ValidationError('Storage must be between 10GB and 5000GB')
        }
        result = await pricingService.calculateVPSPricing(body.configuration)
      } else {
        // Validate dedicated server configuration limits
        const config = body.configuration
        if (config.ipv4Count && (config.ipv4Count < 1 || config.ipv4Count > 10)) {
          throw new ValidationError('IPv4 count must be between 1 and 10')
        }
        if (config.internetSpeed && (config.internetSpeed < 100 || config.internetSpeed > 10000)) {
          throw new ValidationError('Internet speed must be between 100Mbps and 10Gbps')
        }
        result = await pricingService.calculateDedicatedPricing(body.configuration)
      }

      // SECURITY FIX: Validate calculated pricing is reasonable
      if (result.monthlyPrice < 0) {
        throw new ValidationError('Invalid pricing calculation: negative monthly price')
      }
      if (result.monthlyPrice > 10000) {
        throw new ValidationError('Invalid pricing calculation: monthly price exceeds maximum')
      }
      if (result.setupFee && result.setupFee < 0) {
        throw new ValidationError('Invalid pricing calculation: negative setup fee')
      }

    } catch (error: any) {
      console.error('Pricing calculation error:', {
        type,
        configuration: body.configuration,
        error: error.message,
        stack: error.stack
      })
      
      if (error instanceof ValidationError) {
        return NextResponse.json(
          { error: error.message },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { error: error.message || 'Invalid configuration' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      pricing: result
    }, {
      headers: {
        'X-RateLimit-Limit': '30',
        'X-RateLimit-Remaining': rateLimit.remaining.toString(),
        'X-RateLimit-Reset': rateLimit.reset.toString()
      }
    })

  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }
    
    console.error('Pricing calculation error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}