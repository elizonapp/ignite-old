import { NextRequest, NextResponse } from 'next/server'
import { verifySession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { BillingService } from '@/lib/billing'
import { emailService } from '@/lib/email'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check if user is authenticated
    const session = await verifySession(request)
    
    if (!session) {
      return NextResponse.json(
        { error: 'Authentifizierung erforderlich' },
        { status: 401 }
      )
    }

    const { id: serviceId } = await params
    const { reason } = await request.json()

    // Get the service with user verification
    const service = await prisma.service.findFirst({
      where: {
        id: serviceId,
        userId: session.user.id
      },
      include: {
        product: true
      }
    })

    if (!service) {
      return NextResponse.json(
        { error: 'Service not found' },
        { status: 404 }
      )
    }

    // Check if the service can be cancelled
    const cancellationCheck = await BillingService.canCancelService(serviceId)
    
    if (!cancellationCheck.canCancel) {
      return NextResponse.json(
        { error: cancellationCheck.reason },
        { status: 400 }
      )
    }

    // MAC-Adressen bei Service-Kündigung löschen
    try {
      const { IPAssignmentService } = await import('@/lib/ip-assignment')
      await IPAssignmentService.releaseIPForService(serviceId)
    } catch (ipError: any) {
      console.error(`[Service Cancel] Fehler beim Freigeben der IPs:`, ipError)
      // Weiter mit Kündigung, auch wenn IP-Freigabe fehlschlägt
    }

    // For dedicated servers, create a cancellation notice with the 7-day rule
    if (service.type === 'DEDICATED') {
      // Update service to indicate cancellation is requested
      await prisma.service.update({
        where: { id: serviceId },
        data: {
          autoRenew: false,
          status: 'CANCELLED',
          configuration: JSON.stringify({
            ...JSON.parse(service.configuration || '{}'),
            cancellationRequested: true,
            cancellationReason: reason,
            cancellationDate: new Date().toISOString()
          })
        }
      })

      // Mark the dedicated server product as available again (since it's one-time purchase)
      await prisma.product.update({
        where: { id: service.productId },
        data: { status: 'ACTIVE' }
      })

      // Send cancellation confirmation email
      await emailService.sendCancellationConfirmationEmail({
        email: session.user.email,
        userName: session.user.firstName || session.user.username || 'Customer',
        serviceName: service.name,
        cancellationDate: service.expiresAt.toLocaleDateString(),
        serviceType: 'Dedicated Server'
      })

      return NextResponse.json({
        message: 'Dedicated server cancellation scheduled. Your service will not be renewed after the current billing period ends.',
        cancellationDate: service.expiresAt.toISOString(),
        notice: 'Your dedicated server will remain active until the end of the current billing period.'
      })
    } else {
      // For VPS, cancel immediately but keep active until expiry
      await prisma.service.update({
        where: { id: serviceId },
        data: {
          autoRenew: false,
          status: 'CANCELLED',
          configuration: JSON.stringify({
            ...JSON.parse(service.configuration || '{}'),
            cancellationReason: reason,
            cancellationDate: new Date().toISOString()
          })
        }
      })

      // Send cancellation confirmation email
      await emailService.sendCancellationConfirmationEmail({
        email: session.user.email,
        userName: session.user.firstName || session.user.username || 'Customer',
        serviceName: service.name,
        cancellationDate: service.expiresAt.toLocaleDateString(),
        serviceType: 'VPS'
      })

      return NextResponse.json({
        message: 'Service cancelled successfully. Your VPS will remain active until the end of the current billing period.',
        cancellationDate: service.expiresAt.toISOString()
      })
    }

  } catch (error) {
    console.error('Service cancellation error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}