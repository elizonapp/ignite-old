import { NextRequest, NextResponse } from 'next/server'
import { proxmoxService } from '@/lib/proxmox'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const datacenterId = searchParams.get('datacenter')

    if (datacenterId) {
      // Return datacenter info for client-side ping
      const datacenter = proxmoxService.getDatacenter(datacenterId)
      if (!datacenter) {
        return NextResponse.json(
          { error: 'Datacenter not found' },
          { status: 404 }
        )
      }
      return NextResponse.json({ 
        datacenterId, 
        pingIp: datacenter.pingIp,
        location: datacenter.location
      })
    } else {
      // Return all datacenters info for client-side ping
      const datacenters = proxmoxService.getDatacenters()
      const datacenterInfo = datacenters.map((datacenter: any) => ({
        id: datacenter.id,
        location: datacenter.location,
        pingIp: datacenter.pingIp
      }))

      return NextResponse.json({ datacenters: datacenterInfo })
    }
  } catch (error) {
    console.error('Get datacenter ping info error:', error)
    return NextResponse.json(
      { error: 'Failed to get datacenter ping info' },
      { status: 500 }
    )
  }
}