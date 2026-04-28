import { NextRequest, NextResponse } from 'next/server'
import { pricingService } from '@/lib/services/pricing'
import { createRateLimit } from '@/lib/rateLimit'

// Rate limiting for pricing validation
const pricingRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 60 seconds
  maxRequests: 500, // 500 requests per minute per IP
})

// POST /api/vps/validate - Validate VPS configuration and return pricing
export async function POST(request: NextRequest) {
  // Apply rate limiting
  const rateLimitResult = pricingRateLimit(request)
  if (!rateLimitResult.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { 
        status: 429, 
        headers: {
          'X-RateLimit-Limit': '500',
          'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
          'X-RateLimit-Reset': rateLimitResult.reset.toString()
        }
      }
    )
  }

  try {
    const body = await request.json()
    
    // Validate required fields
    if (!body.configuration || typeof body.configuration !== 'object') {
      return NextResponse.json(
        { error: 'Configuration object is required' },
        { status: 400 }
      )
    }

    const { configuration } = body

    // Validate configuration structure
    if (!configuration.cpuFamily || !configuration.ram || !configuration.cpu || !configuration.storage) {
      return NextResponse.json(
        { error: 'Missing required configuration fields' },
        { status: 400 }
      )
    }

    // Validate numeric values
    if (typeof configuration.ram !== 'number' || configuration.ram < 1) {
      return NextResponse.json(
        { error: 'Invalid RAM value' },
        { status: 400 }
      )
    }

    if (typeof configuration.cpu !== 'number' || configuration.cpu < 1) {
      return NextResponse.json(
        { error: 'Invalid CPU value' },
        { status: 400 }
      )
    }

    if (typeof configuration.storage !== 'number' || configuration.storage < 10) {
      return NextResponse.json(
        { error: 'Invalid storage value' },
        { status: 400 }
      )
    }

    // Validate virtualization type
    if (configuration.virtualization && !['LXC', 'KVM'].includes(configuration.virtualization)) {
      return NextResponse.json(
        { error: 'Invalid virtualization type' },
        { status: 400 }
      )
    }

    // Validate IPv4 count
    if (configuration.ipv4Count && (typeof configuration.ipv4Count !== 'number' || configuration.ipv4Count < 1)) {
      return NextResponse.json(
        { error: 'Invalid IPv4 count' },
        { status: 400 }
      )
    }

    // Calculate pricing server-side
    let pricing
    try {
      pricing = await pricingService.calculateVPSPricing(configuration)
    } catch (error: any) {
      console.error('Pricing calculation error:', error)
      return NextResponse.json(
        { error: error.message || 'Invalid configuration' },
        { status: 400 }
      )
    }

    // Return validated configuration and pricing
    return NextResponse.json({
      success: true,
      configuration: {
        cpuFamily: configuration.cpuFamily,
        ram: configuration.ram,
        cpu: configuration.cpu,
        storage: configuration.storage,
        virtualization: configuration.virtualization || 'LXC',
        ipv4Count: configuration.ipv4Count || 1,
        template: configuration.template || null,
        datacenter: configuration.datacenter || null
      },
      pricing: {
        monthlyPrice: pricing.monthlyPrice,
        breakdown: pricing.breakdown
      }
    }, {
      headers: {
        'X-RateLimit-Limit': '30',
        'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
        'X-RateLimit-Reset': rateLimitResult.reset.toString()
      }
    })

  } catch (error) {
    console.error('VPS validation error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}
