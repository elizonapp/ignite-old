import { NextRequest, NextResponse } from 'next/server'
import { mollieService } from '@/lib/mollie'
import { prisma } from '@/lib/prisma'
import { getUserFromSession } from '@/lib/auth'
import { getCountryCode } from '@/lib/country-codes'
import { buildUrl } from '@/lib/url-utils'
import { InputValidator } from '@/lib/validation'

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromSession(request)
    if (!user) {
      return NextResponse.json({ error: 'Nicht autorisiert' }, { status: 401 })
    }

    const body = await request.json()
    const { 
      cart, 
      billingInfo: initialBillingInfo, 
      discountCode,
      returnUrl = '/checkout/success',
      cancelUrl = '/checkout/cancel'
    } = body

    if (!cart || !initialBillingInfo) {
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

    // Validate billing information
    let billingInfo
    try {
      billingInfo = InputValidator.validateBillingInfo(initialBillingInfo)
    } catch (error) {
      return NextResponse.json({ 
        error: 'Ungültige Rechnungsinformationen', 
        details: error instanceof Error ? error.message : 'Validation failed' 
      }, { status: 400 })
    }

    // Calculate total amount
    const totalAmount = cart.totalWithSetup || cart.total
    const amount = {
      value: totalAmount.toFixed(2),
      currency: 'EUR'
    }

    // Create order description
    const itemNames = cart.items.map((item: any) => item.name).join(', ')
    const description = `Order for ${itemNames} - ${cart.items.length} item(s)`

    // Prepare metadata
    const metadata = {
      userId: user.id,
      cartId: cart.id || 'unknown',
      itemCount: cart.items.length,
      discountCode: discountCode || null,
      orderType: 'checkout'
    }

    // Create Mollie payment
    const webhookUrl = buildUrl('/api/payments/mollie/webhook', request, true) // Mark as webhook
    const baseRedirectUrl = buildUrl(returnUrl, request) || 'http://localhost:3000/checkout/success'
    
    const paymentData: any = {
      amount,
      description,
      redirectUrl: baseRedirectUrl, // We'll update this after creating the payment
      metadata,
      locale: 'de_DE',
      billingEmail: billingInfo.email,
      billingAddress: {
        streetAndNumber: billingInfo.address,
        city: billingInfo.city,
        postalCode: billingInfo.postalCode,
        country: getCountryCode(billingInfo.country) // Convert to ISO code
      }
    }

    // Only add webhookUrl if it's defined
    if (webhookUrl) {
      paymentData.webhookUrl = webhookUrl
    }

    // Create the payment first
    const molliePayment = await mollieService.createPayment(paymentData)
    
    // Update the payment with the redirect URL that includes the payment ID
    const redirectUrlWithId = `${baseRedirectUrl}?paymentId=${molliePayment.id}`
    await mollieService.updatePayment(molliePayment.id, {
      redirectUrl: redirectUrlWithId
    })

    // Store payment in database as a transaction
    const transaction = await prisma.transaction.create({
      data: {
        userId: user.id,
        type: 'PAYMENT',
        amount: parseFloat(amount.value),
        description: description,
        status: 'PENDING',
        reference: molliePayment.id
      }
    })

    // Store cart items as pending services
    const servicePromises = cart.items.map(async (item: any) => {
      // For dedicated servers, set different expiration and auto-renew settings
      const isDedicated = item.type === 'DEDICATED'
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days for all services
      
      // Add serviceType to configuration for dedicated servers
      const serviceConfig = { ...item.configuration }
      if (isDedicated) {
        serviceConfig.serviceType = 'requestable'
      }
      
      return prisma.service.create({
        data: {
          userId: user.id,
          productId: item.productId,
          name: item.name,
          type: item.type,
          status: 'PENDING',
          configuration: JSON.stringify({
            ...serviceConfig,
            transactionId: transaction.id,
            cartItemId: item.id,
            quantity: item.quantity,
            totalCost: item.totalCost
          }),
          autoRenew: !isDedicated, // Dedicated servers don't auto-renew
          expiresAt
        }
      })
    })

    await Promise.all(servicePromises)

    return NextResponse.json({
      success: true,
      payment: {
        id: molliePayment.id,
        checkoutUrl: molliePayment._links.checkout.href,
        status: molliePayment.status,
        amount: molliePayment.amount,
        description: molliePayment.description
      },
      // Store payment ID for success page lookup
      paymentId: molliePayment.id
    })

  } catch (error) {
    console.error('Mollie payment creation failed:', error)
    return NextResponse.json(
      { 
        error: 'Zahlungserstellung fehlgeschlagen', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      }, 
      { status: 500 }
    )
  }
}
