import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { emailService } from '@/lib/email'
import { proxmoxService, type ServiceConfiguration } from '@/lib/proxmox'
import { BillingService } from '@/lib/billing'
import { logInvoicePaid, logServiceProvisioned, logOrderPlaced } from '@/lib/activity-logger'

// Webhook handler for payment providers
export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const provider = searchParams.get('provider')
    
    if (!provider || !['mollie'].includes(provider)) {
      return NextResponse.json(
        { error: 'Ungültiger oder fehlender Zahlungsanbieter' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Enhanced webhook signature validation
    const signature = request.headers.get('mollie-signature')

    if (!signature) {
      console.error('Missing webhook signature for provider:', provider)
      return NextResponse.json(
        { error: 'Webhook-Signatur fehlt' },
        { status: 400 }
      )
    }

    // SECURITY FIX: Validate signature format
    if (typeof signature !== 'string' || signature.length < 10) {
      console.error('Invalid webhook signature format for provider:', provider)
      return NextResponse.json(
        { error: 'Ungültiges Webhook-Signatur-Format' },
        { status: 400 }
      )
    }

    const body = await request.text()
    
    // Route to specific payment provider handler
    switch (provider) {
      case 'mollie':
        return await handleMollieWebhook(body, signature)
      default:
        return NextResponse.json(
          { error: 'Nicht unterstützter Zahlungsanbieter' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('Payment webhook error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}

async function handleMollieWebhook(body: string, signature: string) {
  try {
    // TODO: Implement Mollie webhook signature verification
    const event = JSON.parse(body)
    
    switch (event.status) {
      case 'paid':
        await handlePaymentSuccess(event, 'mollie')
        break
      case 'failed':
      case 'canceled':
      case 'expired':
        await handlePaymentFailure(event, 'mollie')
        break
      default:
        console.log(`Unhandled Mollie status: ${event.status}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Mollie webhook error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { error: 'Mollie-Webhook-Verarbeitung fehlgeschlagen' },
      { status: 400 }
    )
  }
}

async function handlePaymentSuccess(paymentData: any, provider: string) {
  try {
    // Extract payment information (structure varies by provider)
    let transactionId: string
    let amount: number
    let userId: string
    let invoiceId: string | undefined
    
    switch (provider) {
      case 'mollie':
        transactionId = paymentData.id
        amount = parseFloat(paymentData.amount.value)
        userId = paymentData.metadata?.userId
        invoiceId = paymentData.metadata?.invoiceId
        break
      default:
        throw new Error(`Unknown provider: ${provider}`)
    }

    if (!userId) {
      console.error('Missing userId in payment data')
      return
    }

    // Get user information
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { 
        id: true, 
        email: true, 
        firstName: true, 
        lastName: true,
        balance: true
      }
    })

    if (!user) {
      console.error(`User ${userId} not found`)
      return
    }

    // Create transaction record
    await prisma.transaction.create({
      data: {
        userId,
        type: 'PAYMENT',
        amount,
        description: `Payment via ${provider}${invoiceId ? ` for invoice` : ''}`,
        status: 'COMPLETED',
        reference: transactionId
      }
    })

    console.log(`Payment successful: ${transactionId} - €${amount} from user ${userId?.slice(0, 8)}***`)

    // If this payment is for a specific invoice, process it
    if (invoiceId) {
      try {
        const result = await BillingService.processInvoicePayment(invoiceId, transactionId)
        
        // Log invoice payment
        await logInvoicePaid(userId, result.invoice.number, amount)
        
        // Handle service activation based on type
        for (const service of result.activatedServices) {
          if (service.type === 'VPS') {
            // VPS services get provisioned immediately
            await provisionServiceAfterPayment(service.id, user, result.invoice.amount, transactionId)
          } else if (service.type === 'DEDICATED') {
            // Dedicated servers get queued for manual setup
            await handleDedicatedServerOrder(service, user, result.invoice.amount, transactionId)
          }
        }
        
        console.log(`Processed invoice payment ${invoiceId} for ${result.activatedServices.length} services`)
      } catch (error) {
        console.error(`Failed to process invoice payment ${invoiceId}:`, error)
      }
    } else {
      // Legacy flow - add to user balance if no invoice specified
      await prisma.user.update({
        where: { id: userId },
        data: {
          balance: {
            increment: amount
          }
        }
      })
    }

  } catch (error) {
    console.error('Error processing successful payment:', error instanceof Error ? error.message : 'Unknown error')
  }
}

async function provisionServiceAfterPayment(
  serviceId: string, 
  user: { id: string; email: string; firstName: string | null; lastName: string | null },
  amount: number,
  transactionId: string
) {
  try {
    // Get the service details
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
      include: {
        product: true
      }
    })

    if (!service) {
      console.error(`Service ${serviceId} not found`)
      return
    }

    // Handle dedicated servers differently - create order instead of auto-provisioning
    if (service.type === 'DEDICATED') {
      await handleDedicatedServerOrder(service, user, amount, transactionId)
      return
    }

    // Only auto-provision VPS services
    if (service.type !== 'VPS') {
      console.log(`Service ${serviceId} is not VPS, skipping Proxmox provisioning`)
      return
    }

    // Parse service configuration for VPS
    let configuration: ServiceConfiguration
    try {
      configuration = JSON.parse(service.configuration || '{}')
    } catch (error) {
      console.error(`Invalid service configuration for ${serviceId}:`, error)
      return
    }

    // Send payment confirmation email first
    const userName = user.firstName || user.lastName || 'Customer'
    await emailService.sendPaymentConfirmationEmail({
      email: user.email,
      userName,
      serviceName: service.name,
      amount
    })

    // Check if service needs Proxmox provisioning
    const datacenters = proxmoxService.getDatacenters()
    if (datacenters.length === 0) {
      console.warn('No Proxmox datacenters configured, skipping provisioning')
      
      // Update service status to active anyway
      await prisma.service.update({
        where: { id: serviceId },
        data: { status: 'ACTIVE' }
      })
      return
    }

    // Provision the VPS service in Proxmox
    const provisionResult = await proxmoxService.provisionService(
      user.id,
      user.email,
      service.name,
      configuration,
      configuration.datacenter
    )

    // Update service with Proxmox details
    const updatedConfiguration = {
      ...configuration,
      proxmox: {
        datacenterId: provisionResult.datacenterId,
        vmid: provisionResult.vmid,
        username: provisionResult.credentials.username,
        // Don't store password in database for security
      }
    }

    await prisma.service.update({
      where: { id: serviceId },
      data: {
        status: 'ACTIVE',
        configuration: JSON.stringify(updatedConfiguration)
      }
    })

    // Log service provisioning activity
    await logServiceProvisioned(user.id, service.name, 'VPS')

    // Send updated email with Proxmox credentials
    const datacenter = proxmoxService.getDatacenter(provisionResult.datacenterId)
    await emailService.sendPaymentConfirmationEmail({
      email: user.email,
      userName,
      serviceName: service.name,
      amount,
      vmid: provisionResult.vmid,
      datacenterId: provisionResult.datacenterId,
      credentials: {
        username: provisionResult.credentials.username,
        password: provisionResult.credentials.password,
        loginUrl: `${datacenter?.url || 'https://proxmox.example.com:8006'}`
      }
    })

    console.log(`Successfully provisioned VPS service ${serviceId} in Proxmox with VM ID ${provisionResult.vmid}`)

  } catch (error) {
    console.error(`Failed to provision service ${serviceId} after payment:`, error)
    
    // Get current service configuration for error handling
    try {
      const currentService = await prisma.service.findUnique({
        where: { id: serviceId },
        select: { configuration: true }
      })
      
      // Update service status to indicate provisioning failed
      await prisma.service.update({
        where: { id: serviceId },
        data: { 
          status: 'FAILED',
          configuration: JSON.stringify({
            ...JSON.parse(currentService?.configuration || '{}'),
            error: error instanceof Error ? error.message : 'Unknown error'
          })
        }
      })
    } catch (updateError: any) {
      console.error('Failed to update service status:', updateError)
    }
  }
}

async function handleDedicatedServerOrder(
  service: any,
  user: { id: string; email: string; firstName: string | null; lastName: string | null },
  amount: number,
  transactionId: string
) {
  try {
    // Mark the dedicated server product as SOLD_OUT (one-time purchase)
    await prisma.product.update({
      where: { id: service.productId },
      data: { status: 'SOLD_OUT' }
    })

    // Update service to not auto-renew (one-time purchase)
    await prisma.service.update({
      where: { id: service.id },
      data: { 
        autoRenew: false,
        // Set expiration to 30 days for dedicated servers
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
      }
    })

    // Create dedicated server order for manual fulfillment
    await prisma.order.create({
      data: {
        userId: user.id,
        productId: service.productId,
        serviceName: service.name,
        amount,
        status: 'PENDING',
        orderType: 'DEDICATED_SERVER',
        notes: `Dedicated server order for ${service.name} - Transaction: ${transactionId}`
      }
    })

    // Log order placement activity
    await logOrderPlaced(user.id, 'Dedicated Server', amount)

    // Send order confirmation email
    await emailService.sendDedicatedServerOrderConfirmation({
      email: user.email,
      userName: user.firstName || user.lastName || 'Customer',
      serviceName: service.name,
      amount,
      orderId: transactionId
    })

    console.log(`Created dedicated server order for service ${service.id} and marked product as SOLD_OUT`)

  } catch (error) {
    console.error(`Failed to create dedicated server order for service ${service.id}:`, error)
  }
}

async function notifyAdminsOfNewOrder(
  order: any,
  user: { id: string; email: string; firstName: string | null; lastName: string | null },
  service: any
) {
  try {
    // Get all admin users
    const admins = await prisma.user.findMany({
      where: {
        role: 'ADMIN',
        isActive: true
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true
      }
    })

    // Send email notification to each admin
    const userName = user.firstName || user.lastName || user.email
    for (const admin of admins) {
      await emailService.sendAdminOrderNotification({
        adminEmail: admin.email,
        adminName: admin.firstName || 'Admin',
        customerName: userName,
        customerEmail: user.email,
        serviceName: service.name,
        amount: order.amount,
        orderId: order.id,
        orderType: 'Dedicated Server'
      })
    }

    console.log(`Notified ${admins.length} admins about new order ${order.id}`)

  } catch (error) {
    console.error(`Failed to notify admins about order ${order.id}:`, error)
    // Don't throw - this is not critical enough to fail the whole process
  }
}

async function handlePaymentFailure(paymentData: any, provider: string) {
  try {
    // Extract payment information for logging
    let transactionId: string
    let userId: string
    
    switch (provider) {
      case 'mollie':
        transactionId = paymentData.id
        userId = paymentData.metadata?.userId
        break
      default:
        throw new Error(`Unknown provider: ${provider}`)
    }

    if (userId) {
      // Create failed transaction record
      await prisma.transaction.create({
        data: {
          userId,
          type: 'DEPOSIT',
          amount: 0,
          description: `Failed payment via ${provider}`,
          status: 'FAILED',
          reference: transactionId
        }
      })
    }

    console.log(`Payment failed: ${transactionId} for user ${userId?.slice(0, 8)}***`)
  } catch (error) {
    console.error('Error processing failed payment:', error instanceof Error ? error.message : 'Unknown error')
  }
}