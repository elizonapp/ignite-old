import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // SECURITY FIX: Minimal health check without sensitive information
    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      // SECURITY FIX: Remove sensitive environment details
      environment: process.env.NODE_ENV === 'production' ? 'production' : 'development',
      // SECURITY FIX: Remove version and uptime information
    }

    return NextResponse.json(healthStatus, { status: 200 })
  } catch (error) {
    return NextResponse.json(
      {
        status: 'unhealthy',
        // SECURITY FIX: Don't expose error details
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    )
  }
}