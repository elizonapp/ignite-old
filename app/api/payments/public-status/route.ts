import { NextRequest, NextResponse } from 'next/server'
import { mollieService } from '@/lib/mollie'
import { prisma } from '@/lib/prisma'
import { emailService } from '@/lib/email'
import { logOrderPlaced } from '@/lib/activity-logger'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const paymentId = searchParams.get('paymentId')
    const provider = searchParams.get('provider')

    if (!paymentId) {
      return NextResponse.json({ error: 'Zahlungs-ID ist erforderlich' }, { status: 400 })
    }

    // Get payment from database as transaction
    // Try to find by reference first, then by id (for balance payments)
    let transaction = await prisma.transaction.findFirst({
      where: {
        reference: paymentId,
        type: 'PAYMENT'
      },
      include: {
        user: true
      }
    })

    // If not found by reference, try finding by id (balance payments use transaction id)
    if (!transaction) {
      transaction = await prisma.transaction.findFirst({
        where: {
          id: paymentId,
          type: 'PAYMENT'
        },
        include: {
          user: true
        }
      })
    }

    if (!transaction) {
      return NextResponse.json({ error: 'Zahlung nicht gefunden' }, { status: 404 })
    }

    // Get related services for this transaction
    const services = await prisma.service.findMany({
      where: {
        userId: transaction.userId,
        configuration: {
          contains: transaction.id
        }
      }
    })

    let paymentStatus = transaction.status
    let externalPayment: any = null

    // Try to get latest status from payment provider
    // Only query Mollie if the reference indicates it's actually a Mollie payment
    if (provider === 'mollie' && transaction.reference && transaction.reference.startsWith('tr_')) {
      try {
        externalPayment = await mollieService.getPayment(transaction.reference)
        paymentStatus = externalPayment.status === 'paid' ? 'COMPLETED' : 
                       externalPayment.status === 'failed' ? 'FAILED' :
                       externalPayment.status === 'canceled' ? 'CANCELLED' : 'PENDING'
      } catch (error) {
        console.error('Failed to get Mollie payment status:', error)
        // Continue with database status
      }
    } else if (provider === 'mollie' && transaction.reference?.startsWith('balance-')) {
      // This is a balance payment, not a Mollie payment - use database status
      console.log('Balance payment detected, skipping Mollie query')
    }

    // Update transaction status if it changed
    if (transaction.status !== paymentStatus) {
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: { 
          status: paymentStatus
        }
      })
    }

    // Process services if payment is successful and services are still pending
    if (paymentStatus === 'COMPLETED') {
      for (const service of services) {
        if (service.status === 'PENDING') {
          if (service.type === 'DEDICATED') {
            // Mark the dedicated server product as SOLD_OUT
            await prisma.product.update({
              where: { id: service.productId },
              data: { status: 'SOLD_OUT' }
            })

            // Update service to not auto-renew
            await prisma.service.update({
              where: { id: service.id },
              data: { 
                autoRenew: false,
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
              }
            })

            // Create dedicated server order
            await prisma.order.create({
              data: {
                userId: transaction.userId,
                productId: service.productId,
                serviceName: service.name,
                amount: transaction.amount,
                status: 'PENDING',
                orderType: 'DEDICATED_SERVER',
                notes: `Dedicated server order for ${service.name} - Transaction: ${transaction.id}`
              }
            })

            // Log order placement
            await logOrderPlaced(transaction.userId, 'Dedicated Server', transaction.amount)

            // Send order confirmation email
            await emailService.sendDedicatedServerOrderConfirmation({
              email: transaction.user.email,
              userName: transaction.user.firstName || transaction.user.lastName || 'Customer',
              serviceName: service.name,
              amount: transaction.amount,
              orderId: transaction.id
            })

            console.log(`Processed dedicated server order for service ${service.id} and marked product as SOLD_OUT`)
          } else if (service.type === 'VPS') {
            // Activate VPS service
            await prisma.service.update({
              where: { id: service.id },
              data: { status: 'ACTIVE' }
            })
            console.log(`Activated VPS service ${service.id}`)
          }
        }
      }
      
      // Reload services to get updated status
      const updatedServices = await prisma.service.findMany({
        where: {
          userId: transaction.userId,
          configuration: {
            contains: transaction.id
          }
        }
      })
      
      return NextResponse.json({
        success: true,
        payment: {
          id: transaction.id,
          status: paymentStatus,
          amount: transaction.amount,
          currency: 'EUR',
          description: transaction.description,
          createdAt: transaction.createdAt,
          services: updatedServices.map(service => ({
            id: service.id,
            name: service.name,
            type: service.type,
            status: service.status
          }))
        }
      })
    }

    return NextResponse.json({
      success: true,
      payment: {
        id: transaction.id,
        status: paymentStatus,
        amount: transaction.amount,
        currency: 'EUR',
        description: transaction.description,
        createdAt: transaction.createdAt,
        services: services.map(service => ({
          id: service.id,
          name: service.name,
          type: service.type,
          status: service.status
        }))
      }
    })

  } catch (error) {
    console.error('Failed to get public payment status:', error)
    return NextResponse.json(
      { 
        error: 'Zahlungsstatus konnte nicht abgerufen werden', 
        details: error instanceof Error ? error.message : 'Unknown error'
      }, 
      { status: 500 }
    )
  }
}