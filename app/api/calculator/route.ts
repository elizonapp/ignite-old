import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  // Redirect to new secure pricing endpoint
  return NextResponse.json({
    error: 'This endpoint has been deprecated. Please use /api/pricing/calculate instead.',
    migration: {
      endpoint: '/api/pricing/calculate',
      method: 'POST',
      body: {
        type: 'VPS', // or 'DEDICATED'
        configuration: {
          cpuFamily: 'cpu_family_name',
          ram: 'ram_in_gb',
          cpu: 'cpu_cores',
          storage: 'storage_in_gb',
          duration: 'months (optional, default 1)',
          ipv4Count: 'number (optional, default 1)',
          virtualization: 'LXC or KVM (optional, default LXC)'
        }
      }
    }
  }, { status: 410 }) // Gone
}