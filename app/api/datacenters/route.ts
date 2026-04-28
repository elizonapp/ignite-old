import { NextRequest, NextResponse } from 'next/server'
import { proxmoxService } from '@/lib/proxmox'

export async function GET(request: NextRequest) {
  try {
    const datacenters = proxmoxService.getDatacenters().map((datacenter: any) => ({
      id: datacenter.id,
      location: datacenter.location,
      // Don't expose sensitive API tokens
      url: datacenter.url.replace(/:\d+$/, ''), // Remove port for security
    }))

    return NextResponse.json({ datacenters })
  } catch (error) {
    console.error('Get datacenters error:', error)
    return NextResponse.json(
      { error: 'Failed to get datacenters' },
      { status: 500 }
    )
  }
}