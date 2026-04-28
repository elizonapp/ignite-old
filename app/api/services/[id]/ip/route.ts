import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { checkServiceAccess } from '@/lib/servicePermissions'

// Mock IP addresses for demonstration
const mockIPAddresses = [
  { id: '1', ip: '192.168.1.100', type: 'primary', status: 'active' },
  { id: '2', ip: '192.168.1.101', type: 'secondary', status: 'active' },
  { id: '3', ip: '10.0.0.50', type: 'private', status: 'active' }
];

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    try {
      const access = await checkServiceAccess(id, user, 'IP_MANAGEMENT')
      
      if (!access.canAccess) {
        return NextResponse.json(
          { error: 'Zugriff verweigert. IP-Verwaltungsberechtigung erforderlich.' },
          { status: 403 }
        )
      }

      const service = await prisma.service.findUnique({
        where: { id }
      })

      // Parse service configuration to determine service type
      let config = {};
      try {
        config = JSON.parse(service?.configuration || '{}');
      } catch (e) {
        // fallback to empty object
      }

      const isIntegratedService = (config as any).serviceType === 'integrated';

      if (!isIntegratedService) {
        return NextResponse.json(
          { error: 'IP management is only available for integrated services' },
          { status: 400 }
        )
      }

      // For integrated services, return mock IP data (in real implementation, this would query Proxmox)
      return NextResponse.json({ 
        ips: mockIPAddresses,
        serviceId: id,
        serviceType: 'integrated'
      })
    } catch (error: any) {
      if (error.message === 'Service not found') {
        return NextResponse.json(
          { error: 'Dienst nicht gefunden' },
          { status: 404 }
        )
      }
      
      console.error('Get service IPs error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    try {
      const access = await checkServiceAccess(id, user, 'IP_MANAGEMENT')
      
      if (!access.canAccess) {
        return NextResponse.json(
          { error: 'Zugriff verweigert. IP-Verwaltungsberechtigung erforderlich.' },
          { status: 403 }
        )
      }

      const { action, ipAddress, type } = await req.json()

      const service = await prisma.service.findUnique({
        where: { id }
      })

      if (!service) {
        return NextResponse.json(
          { error: 'Dienst nicht gefunden' },
          { status: 404 }
        )
      }

      // Parse service configuration to determine service type
      let config = {};
      try {
        config = JSON.parse(service.configuration || '{}');
      } catch (e) {
        // fallback to empty object
      }

      const isIntegratedService = (config as any).serviceType === 'integrated';

      if (!isIntegratedService) {
        return NextResponse.json(
          { error: 'IP management is only available for integrated services' },
          { status: 400 }
        )
      }

      switch (action) {
        case 'add':
          if (!ipAddress || !type) {
            return NextResponse.json(
              { error: 'IP address and type are required' },
              { status: 400 }
            )
          }
          
          // Mock Proxmox integration - add IP
          const newIP = {
            id: Date.now().toString(),
            ip: ipAddress,
            type,
            status: 'configuring'
          };

          // In real implementation, this would make API calls to Proxmox
          console.log(`Adding IP ${ipAddress} of type ${type} to service ${id}`)
          
          return NextResponse.json({
            message: 'IP address added successfully',
            ip: newIP
          })

        case 'remove':
          if (!ipAddress) {
            return NextResponse.json(
              { error: 'IP address is required' },
              { status: 400 }
            )
          }

          // Mock Proxmox integration - remove IP
          console.log(`Removing IP ${ipAddress} from service ${id}`)
          
          return NextResponse.json({
            message: 'IP address removed successfully'
          })

        case 'update':
          if (!ipAddress) {
            return NextResponse.json(
              { error: 'IP address is required' },
              { status: 400 }
            )
          }

          // Mock Proxmox integration - update IP configuration
          console.log(`Updating IP ${ipAddress} configuration for service ${id}`)
          
          return NextResponse.json({
            message: 'IP configuration updated successfully'
          })

        default:
          return NextResponse.json(
            { error: 'Ungültige Aktion. Unterstützte Aktionen: add, remove, update' },
            { status: 400 }
          )
      }
    } catch (error: any) {
      if (error.message === 'Service not found') {
        return NextResponse.json(
          { error: 'Dienst nicht gefunden' },
          { status: 404 }
        )
      }
      
      console.error('IP management error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}