import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromSession } from '@/lib/auth'
import { emailService } from '@/lib/email'
import { logOrderPlaced, logInvoicePaid } from '@/lib/activity-logger'
import { BillingService } from '@/lib/billing'

export async function POST(request: NextRequest) {
  try {
    console.log('Balance payment endpoint called')
    
    const user = await getUserFromSession(request)
    if (!user?.id) {
      console.error('User not authenticated')
      return NextResponse.json({ error: 'Nicht autorisiert' }, { status: 401 })
    }

    console.log('User authenticated:', user.id)

    const body = await request.json()
    const { cart, billingInfo, discountCode } = body
    
    console.log('Request body:', { cart, billingInfo, discountCode })

    if (!cart || !billingInfo) {
      return NextResponse.json({ error: 'Warenkorb und Rechnungsinformationen sind erforderlich' }, { status: 400 })
    }

    // Validate dedicated servers have quantity of 1
    const invalidDedicatedItems = cart.items.filter((item: any) => item.type === 'DEDICATED' && item.quantity > 1)
    if (invalidDedicatedItems.length > 0) {
      return NextResponse.json({ 
        error: 'Ungültiger Warenkorb', 
        details: 'Dedizierte Server können nur einzeln bestellt werden. Bitte entfernen Sie die zusätzlichen Mengen.'
      }, { status: 400 })
    }

    // Calculate total amount
    const totalAmount = cart.totalWithSetup || cart.total

    // Check if user has sufficient balance
    const userWithBalance = await prisma.user.findUnique({
      where: { id: user.id },
      select: { balance: true, email: true, firstName: true, lastName: true }
    })

    if (!userWithBalance) {
      return NextResponse.json({ error: 'Benutzer nicht gefunden' }, { status: 404 })
    }

    if (userWithBalance.balance < totalAmount) {
      return NextResponse.json({ 
        error: 'Unzureichendes Guthaben', 
        details: `Ihr Guthaben: €${userWithBalance.balance.toFixed(2)}, Benötigt: €${totalAmount.toFixed(2)}`,
        balance: userWithBalance.balance,
        required: totalAmount
      }, { status: 400 })
    }

    // Deduct balance
    await prisma.user.update({
      where: { id: user.id },
      data: {
        balance: {
          decrement: totalAmount
        }
      }
    })

    // Create transaction record
    const transaction = await prisma.transaction.create({
      data: {
        userId: user.id,
        type: 'PAYMENT',
        amount: totalAmount,
        description: `Bestellung mit Guthaben - ${cart.items.length} Artikel`,
        status: 'COMPLETED',
        reference: `balance-${Date.now()}`
      }
    })

    // Create services from cart items
    const createdServices = []
    
    for (const item of cart.items) {
      // Validate product availability
      const product = await prisma.product.findUnique({
        where: { id: item.productId }
      })

      if (!product) {
        // Rollback: refund balance
        await prisma.user.update({
          where: { id: user.id },
          data: { balance: { increment: totalAmount } }
        })
        return NextResponse.json({ error: `Produkt ${item.name} nicht gefunden` }, { status: 404 })
      }

      if (product.status === 'SOLD_OUT') {
        // Rollback: refund balance
        await prisma.user.update({
          where: { id: user.id },
          data: { balance: { increment: totalAmount } }
        })
        return NextResponse.json({ error: `Produkt ${item.name} ist bereits ausverkauft` }, { status: 400 })
      }

      if (product.status !== 'ACTIVE') {
        // Rollback: refund balance
        await prisma.user.update({
          where: { id: user.id },
          data: { balance: { increment: totalAmount } }
        })
        return NextResponse.json({ error: `Produkt ${item.name} ist nicht verfügbar` }, { status: 400 })
      }

      // Calculate expiration date
      const expiresAt = new Date()
      expiresAt.setMonth(expiresAt.getMonth() + 1)

      // Create service
      const service = await prisma.service.create({
        data: {
          userId: user.id,
          productId: item.productId,
          name: item.name,
          type: item.type as any,
          status: 'ACTIVE',
          configuration: JSON.stringify({
            ...item.configuration,
            orderDate: new Date().toISOString(),
            transactionId: transaction.id,
            paidWithBalance: true
          }),
          autoRenew: item.type !== 'DEDICATED',
          expiresAt
        }
      })

      createdServices.push(service)

      // Handle dedicated server
      if (item.type === 'DEDICATED') {
        // Mark product as SOLD_OUT
        await prisma.product.update({
          where: { id: item.productId },
          data: { status: 'SOLD_OUT' }
        })

        // Update service settings
        await prisma.service.update({
          where: { id: service.id },
          data: { 
            autoRenew: false,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
          }
        })

        // Create order for manual fulfillment
        await prisma.order.create({
          data: {
            userId: user.id,
            productId: item.productId,
            serviceName: item.name,
            amount: item.totalCost,
            status: 'PENDING',
            orderType: 'DEDICATED_SERVER',
            notes: `Dedicated server order paid with balance - Transaction: ${transaction.id}`
          }
        })

        // Log order placement
        await logOrderPlaced(user.id, 'Dedicated Server', item.totalCost)

        // Send order confirmation email
        await emailService.sendDedicatedServerOrderConfirmation({
          email: userWithBalance.email,
          userName: userWithBalance.firstName || userWithBalance.lastName || 'Customer',
          serviceName: item.name,
          amount: item.totalCost,
          orderId: transaction.id
        })
      }
    }

    // Create invoice for record keeping
    const itemNames = cart.items.map((item: any) => item.name).join(', ')
    const invoice = await BillingService.createInvoiceForService(
      createdServices[0].id,
      totalAmount,
      `Bestellung: ${itemNames}`
    )

    // Mark invoice as paid immediately
    await prisma.invoice.update({
      where: { id: invoice.id },
      data: { 
        status: 'PAID',
        paidAt: new Date()
      }
    })

    // Log invoice payment
    await logInvoicePaid(user.id, invoice.number, totalAmount)

    // Send payment confirmation email
    await emailService.sendPaymentConfirmationEmail({
      email: userWithBalance.email,
      userName: userWithBalance.firstName || userWithBalance.lastName || 'Customer',
      serviceName: itemNames,
      amount: totalAmount
    })

    return NextResponse.json({
      success: true,
      payment: {
        id: transaction.id,
        status: 'COMPLETED',
        amount: totalAmount,
        currency: 'EUR',
        description: transaction.description,
        method: 'balance',
        services: createdServices.map(service => ({
          id: service.id,
          name: service.name,
          type: service.type,
          status: service.status
        }))
      },
      paymentId: transaction.id,
      redirect: `/checkout/success?paymentId=${transaction.id}`
    })

  } catch (error) {
    console.error('Balance payment failed:', error)
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack')
    return NextResponse.json(
      { 
        success: false,
        error: 'Zahlung fehlgeschlagen', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      }, 
      { status: 500 }
    )
  }
}

