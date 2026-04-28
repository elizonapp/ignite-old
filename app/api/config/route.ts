import { NextRequest, NextResponse } from 'next/server'
import { getDynamicConfig } from '@/lib/config-options'

// GET /api/config - Get dynamic configuration including settings
export async function GET(request: NextRequest) {
  try {
    const config = await getDynamicConfig()
    
    return NextResponse.json(config)
  } catch (error) {
    console.error('Get config error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}