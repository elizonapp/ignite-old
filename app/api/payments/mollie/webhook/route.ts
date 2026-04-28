import { NextRequest, NextResponse } from 'next/server'
import { mollieService } from '@/lib/mollie'
import { prisma } from '@/lib/prisma'
import { emailService } from '@/lib/email'
import { proxmoxService } from '@/lib/proxmox'

export async function POST(request: NextRequest) {
  try {
    console.log('=== MOLLIE WEBHOOK RECEIVED ===')
    const body = await request.json()
    console.log('Webhook body:', JSON.stringify(body, null, 2))
    const { id: paymentId } = body

    if (!paymentId) {
      console.error('No payment ID in webhook body')
      return NextResponse.json({ error: 'Keine Zahlungs-ID bereitgestellt' }, { status: 400 })
    }

    console.log(`Processing webhook for payment: ${paymentId}`)

    // Get payment details from Mollie
    const molliePayment = await mollieService.getPayment(paymentId)
    console.log('Mollie payment status:', molliePayment.status)
    console.log('Mollie payment metadata:', molliePayment.metadata)
    
    // Find payment in database as transaction
    const transaction = await prisma.transaction.findFirst({
      where: { 
        reference: paymentId,
        type: 'PAYMENT'
      },
      include: {
        user: true
      }
    })

    if (!transaction) {
      console.error(`Transaction ${paymentId} not found in database`)
      return NextResponse.json({ error: 'Zahlung nicht gefunden' }, { status: 404 })
    }

    // Update transaction status
    const newStatus = molliePayment.status === 'paid' ? 'COMPLETED' : 
                     molliePayment.status === 'failed' ? 'FAILED' :
                     molliePayment.status === 'canceled' ? 'CANCELLED' : 'PENDING'

    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { 
        status: newStatus
      }
    })

    // Handle successful payment
    if (molliePayment.status === 'paid') {
      console.log('Payment is paid, checking order type...')
      // Check if this is a balance topup payment
      const metadata = molliePayment.metadata || {}
      console.log('Metadata orderType:', metadata.orderType)
      
      // Security: Verify order type matches transaction description
      if (metadata.orderType === 'balance_topup') {
        if (!transaction.description.includes('Guthaben-Aufladung')) {
          console.error(`Security violation: Balance topup metadata but transaction description doesn't match: ${transaction.description}`)
          return NextResponse.json({ error: 'Sicherheitsverletzung: Ungültige Transaktion' }, { status: 400 })
        }
        console.log('Processing balance topup...')
        await handleBalanceTopupSuccess(transaction, molliePayment)
      } else {
        if (transaction.description.includes('Guthaben-Aufladung')) {
          console.error(`Security violation: Checkout metadata but transaction description indicates balance topup: ${transaction.description}`)
          return NextResponse.json({ error: 'Sicherheitsverletzung: Ungültige Transaktion' }, { status: 400 })
        }
        console.log('Processing regular payment...')
        await handlePaymentSuccess(transaction, molliePayment)
      }
    }

    // Handle failed payment
    if (molliePayment.status === 'failed') {
      // Check if this is a balance topup payment
      const metadata = molliePayment.metadata || {}
      if (metadata.orderType === 'balance_topup') {
        await handleBalanceTopupFailure(transaction, molliePayment)
      } else {
        await handlePaymentFailure(transaction, molliePayment)
      }
    }

    // Handle cancelled payment
    if (molliePayment.status === 'canceled') {
      // Check if this is a balance topup payment
      const metadata = molliePayment.metadata || {}
      if (metadata.orderType === 'balance_topup') {
        await handleBalanceTopupCancellation(transaction, molliePayment)
      } else {
        await handlePaymentCancellation(transaction, molliePayment)
      }
    }

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Mollie webhook processing failed:', error)
    return NextResponse.json(
      { 
        error: 'Webhook-Verarbeitung fehlgeschlagen', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      }, 
      { status: 500 }
    )
  }
}

async function handleBalanceTopupSuccess(transaction: any, molliePayment: any) {
  try {
    console.log(`=== PROCESSING BALANCE TOPUP ${transaction.id} ===`)
    console.log(`Transaction amount: ${transaction.amount}`)
    console.log(`User ID: ${transaction.userId}`)
    console.log(`Current transaction status: ${transaction.status}`)

    // Check if balance has already been added for this transaction
    if (transaction.status === 'COMPLETED') {
      console.log(`Balance topup ${transaction.id} already processed, skipping`)
      return
    }

    console.log('Adding balance to user account...')
    // Add balance to user account
    const updatedUser = await prisma.user.update({
      where: { id: transaction.userId },
      data: {
        balance: {
          increment: transaction.amount
        }
      }
    })
    console.log(`Balance added successfully. New balance: ${updatedUser.balance}`)

    // Send balance topup confirmation email
    const userName = transaction.user.firstName || transaction.user.lastName || 'Customer'
    console.log(`Sending confirmation email to: ${transaction.user.email}`)
    await emailService.sendEmail({
      to: transaction.user.email,
      subject: 'Guthaben erfolgreich aufgeladen - Elizon',
      html: `
        <h2>Guthaben erfolgreich aufgeladen</h2>
        <p>Hallo ${userName},</p>
        <p>Ihr Guthaben wurde erfolgreich um €${transaction.amount.toFixed(2)} aufgeladen.</p>
        <p>Zahlungsreferenz: ${molliePayment.id}</p>
        <p>Sie können Ihr Guthaben jetzt für Ihre Services verwenden.</p>
        <p>Mit freundlichen Grüßen,<br>Das Elizon Team</p>
      `
    })

    console.log(`Successfully processed balance topup ${transaction.id}`)

  } catch (error) {
    console.error(`Failed to process balance topup ${transaction.id}:`, error)
  }
}

async function handlePaymentSuccess(transaction: any, molliePayment: any) {
  try {
    console.log(`Processing successful payment ${transaction.id}`)

    // Get services for this specific payment
    const services = await prisma.service.findMany({
      where: { 
        userId: transaction.userId,
        configuration: {
          contains: transaction.id
        }
      }
    })

    // Update services based on their type
    for (const service of services) {
      if (service.type === 'VPS') {
        // VPS services become ACTIVE immediately
        await prisma.service.update({
          where: { id: service.id },
          data: { status: 'ACTIVE' }
        })
      } else if (service.type === 'DEDICATED') {
        // Dedicated servers remain PENDING until manual fulfillment
        // Don't update status - they stay PENDING
      }
    }

    // Send payment confirmation email
    const userName = transaction.user.firstName || transaction.user.lastName || 'Customer'
    await emailService.sendPaymentConfirmationEmail({
      email: transaction.user.email,
      userName,
      serviceName: services.map((s: any) => s.name).join(', '),
      amount: transaction.amount
    })

    // Provision VPS services
    for (const service of services) {
      if (service.type === 'VPS') {
        await provisionVPSService(service, transaction.user)
      } else if (service.type === 'DEDICATED') {
        await handleDedicatedServerOrder(service, transaction.user, transaction.amount, transaction.id)
      }
    }

    // Note: Cart clearing will be handled by the success page

    console.log(`Successfully processed payment ${transaction.id}`)

  } catch (error) {
    console.error(`Failed to process successful payment ${transaction.id}:`, error)
  }
}

async function handleBalanceTopupFailure(transaction: any, molliePayment: any) {
  try {
    console.log(`Processing failed balance topup ${transaction.id}`)

    // Send balance topup failure email
    await emailService.sendEmail({
      to: transaction.user.email,
      subject: 'Guthaben-Aufladung fehlgeschlagen - Elizon',
      html: `
        <h2>Guthaben-Aufladung fehlgeschlagen</h2>
        <p>Hallo ${transaction.user.firstName || transaction.user.lastName || 'Customer'},</p>
        <p>Leider ist Ihre Guthaben-Aufladung von €${transaction.amount.toFixed(2)} fehlgeschlagen.</p>
        <p>Grund: ${molliePayment.details?.failureReason || 'Zahlung fehlgeschlagen'}</p>
        <p>Bitte versuchen Sie es erneut oder kontaktieren Sie unseren Support, falls Sie Hilfe benötigen.</p>
        <p>Mit freundlichen Grüßen,<br>Das Elizon Team</p>
      `
    })

    console.log(`Processed failed balance topup ${transaction.id}`)

  } catch (error) {
    console.error(`Failed to process balance topup failure ${transaction.id}:`, error)
  }
}

async function handlePaymentFailure(transaction: any, molliePayment: any) {
  try {
    console.log(`Processing failed payment ${transaction.id}`)

    // Update services to FAILED
    await prisma.service.updateMany({
      where: { 
        userId: transaction.userId,
        status: 'PENDING'
      },
      data: { status: 'FAILED' }
    })

    // Send payment failure email using generic email method
    await emailService.sendEmail({
      to: transaction.user.email,
      subject: 'Payment Failed - Elizon',
      html: `
        <h2>Payment Failed</h2>
        <p>Dear ${transaction.user.firstName || transaction.user.lastName || 'Customer'},</p>
        <p>We're sorry to inform you that your payment of €${transaction.amount} has failed.</p>
        <p>Reason: ${molliePayment.details?.failureReason || 'Payment failed'}</p>
        <p>Please try again or contact our support team if you need assistance.</p>
        <p>Best regards,<br>The Elizon Team</p>
      `
    })

    console.log(`Processed failed payment ${transaction.id}`)

  } catch (error) {
    console.error(`Failed to process payment failure ${transaction.id}:`, error)
  }
}

async function handleBalanceTopupCancellation(transaction: any, molliePayment: any) {
  try {
    console.log(`Processing cancelled balance topup ${transaction.id}`)

    // Send balance topup cancellation email
    await emailService.sendEmail({
      to: transaction.user.email,
      subject: 'Guthaben-Aufladung storniert - Elizon',
      html: `
        <h2>Guthaben-Aufladung storniert</h2>
        <p>Hallo ${transaction.user.firstName || transaction.user.lastName || 'Customer'},</p>
        <p>Ihre Guthaben-Aufladung von €${transaction.amount.toFixed(2)} wurde storniert.</p>
        <p>Zahlungsreferenz: ${molliePayment.id}</p>
        <p>Falls Sie Fragen haben, kontaktieren Sie gerne unseren Support.</p>
        <p>Mit freundlichen Grüßen,<br>Das Elizon Team</p>
      `
    })

    console.log(`Processed cancelled balance topup ${transaction.id}`)

  } catch (error) {
    console.error(`Failed to process balance topup cancellation ${transaction.id}:`, error)
  }
}

async function handlePaymentCancellation(transaction: any, molliePayment: any) {
  try {
    console.log(`Processing cancelled payment ${transaction.id}`)

    // Get pending services first to check for dedicated servers
    const pendingServices = await prisma.service.findMany({
      where: { 
        userId: transaction.userId,
        status: 'PENDING'
      },
      select: { id: true, type: true, productId: true }
    })

    // Update services to CANCELLED
    await prisma.service.updateMany({
      where: { 
        userId: transaction.userId,
        status: 'PENDING'
      },
      data: { status: 'CANCELLED' }
    })

    // Mark dedicated server products as available again
    for (const service of pendingServices) {
      if (service.type === 'DEDICATED' && service.productId) {
        await prisma.product.update({
          where: { id: service.productId },
          data: { status: 'ACTIVE' }
        })
      }
    }

    console.log(`Processed cancelled payment ${transaction.id}`)

  } catch (error) {
    console.error(`Failed to process payment cancellation ${transaction.id}:`, error)
  }
}

async function provisionVPSService(service: any, user: any) {
  try {
    const configuration = JSON.parse(service.configuration || '{}')
    
    // Check if Proxmox is configured
    const datacenters = proxmoxService.getDatacenters()
    if (datacenters.length === 0) {
      console.warn('No Proxmox datacenters configured, skipping VPS provisioning')
      return
    }

    // Automatische IP- und MAC-Zuweisung für Proxmox-Service
    try {
      const { IPAssignmentService } = await import('@/lib/ip-assignment')
      await IPAssignmentService.assignIPForProxmoxService(service.id, service.productId)
    } catch (ipError: any) {
      console.error(`[VPS Provision] Fehler bei IP-Zuweisung:`, ipError)
      // Weiter mit VPS-Provisionierung, auch wenn IP-Zuweisung fehlschlägt
    }

    // Provision VPS in Proxmox
    const vpsResult = await proxmoxService.createVPS({
      name: service.name,
      configuration,
      userId: user.id,
      serviceId: service.id
    })

    if (vpsResult.success) {
      // Update service with VPS details
      await prisma.service.update({
        where: { id: service.id },
        data: {
          status: 'ACTIVE',
          configuration: JSON.stringify({
            ...JSON.parse(service.configuration || '{}'),
            proxmoxId: vpsResult.vmId,
            node: vpsResult.node,
            ipAddress: vpsResult.ipAddress
          })
        }
      })

      console.log(`Successfully provisioned VPS ${service.id}`)
    } else {
      console.error(`Failed to provision VPS ${service.id}:`, vpsResult.error)
    }

  } catch (error) {
    console.error(`Error provisioning VPS ${service.id}:`, error)
  }
}

async function handleDedicatedServerOrder(service: any, user: any, amount: number, paymentId: string) {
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
    const order = await prisma.order.create({
      data: {
        userId: user.id,
        productId: service.productId,
        serviceName: service.name,
        amount,
        status: 'PENDING',
        orderType: 'DEDICATED_SERVER',
        notes: `Dedicated server order for ${service.name} - Transaction: ${paymentId}`
      }
    })

    // Automatische IP- und MAC-Zuweisung für dedizierten Server
    try {
      const { IPAssignmentService } = await import('@/lib/ip-assignment')
      await IPAssignmentService.assignIPForDedicatedServer(order.id)
      
      // Order erneut abrufen um IP-Informationen zu erhalten
      const updatedOrder = await prisma.order.findUnique({
        where: { id: order.id }
      })
      
      console.log(`[Dedicated Server Order] IP und MAC für Order ${order.id} zugewiesen: IP ${updatedOrder?.ipAddress}`)
    } catch (ipError: any) {
      console.error(`[Dedicated Server Order] Fehler bei IP-Zuweisung:`, ipError)
      // Weiter mit Order-Erstellung, auch wenn IP-Zuweisung fehlschlägt
    }

    // Send order confirmation email
    await emailService.sendDedicatedServerOrderConfirmation({
      email: user.email,
      userName: user.firstName || user.lastName || 'Customer',
      serviceName: service.name,
      amount,
      orderId: paymentId
    })

    console.log(`Created dedicated server order for service ${service.id} and marked product as SOLD_OUT`)

  } catch (error) {
    console.error(`Failed to create dedicated server order for service ${service.id}:`, error)
  }
}

