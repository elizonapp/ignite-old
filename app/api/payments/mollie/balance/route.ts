import { NextRequest, NextResponse } from 'next/server'
import { mollieService } from '@/lib/mollie'
import { prisma } from '@/lib/prisma'
import { getUserFromSession } from '@/lib/auth'
import { buildUrl } from '@/lib/url-utils'

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromSession(request)
    if (!user) {
      return NextResponse.json({ error: 'Nicht autorisiert' }, { status: 401 })
    }

    const body = await request.json()
    const { 
      amount,
      description,
      returnUrl = '/cp/account/addfund?success=true',
      cancelUrl = '/cp/account/addfund?cancelled=true'
    } = body

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: 'Ungültiger Betrag' }, { status: 400 })
    }

    // Mollie expects amount in euros (not cents)
    const mollieAmount = {
      value: amount.toFixed(2),
      currency: 'EUR'
    }

    // Prepare metadata
    const metadata = {
      userId: user.id,
      orderType: 'balance_topup',
      amount: amount
    }

    // Create Mollie payment
    const webhookUrl = buildUrl('/api/payments/mollie/webhook', request, true)
    const baseRedirectUrl = buildUrl(returnUrl, request) || buildUrl('/cp/account/addfund?success=true', request)
    
    const paymentData: any = {
      amount: mollieAmount,
      description: description || `Guthaben-Aufladung: €${amount.toFixed(2)}`,
      redirectUrl: baseRedirectUrl || '/cp/account/addfund?success=true',
      metadata,
      locale: 'de_DE'
    }

    // Only add webhookUrl if it's defined
    if (webhookUrl) {
      paymentData.webhookUrl = webhookUrl
    }

    // Create the payment first
    const molliePayment = await mollieService.createPayment(paymentData)
    
    // Update the payment with the redirect URL that includes the payment ID
    if (!baseRedirectUrl) {
      throw new Error('Redirect URL is not available')
    }
    const separator = baseRedirectUrl.includes('?') ? '&' : '?'
    const redirectUrlWithId = `${baseRedirectUrl}${separator}paymentId=${molliePayment.id}`
    await mollieService.updatePayment(molliePayment.id, {
      redirectUrl: redirectUrlWithId
    })

    // Store payment in database as a transaction
    const transaction = await prisma.transaction.create({
      data: {
        userId: user.id,
        type: 'PAYMENT',
        amount: amount,
        description: description || `Guthaben-Aufladung: €${amount.toFixed(2)}`,
        status: 'PENDING',
        reference: molliePayment.id
      }
    })

    return NextResponse.json({
      success: true,
      payment: {
        id: molliePayment.id,
        checkoutUrl: molliePayment._links.checkout.href,
        status: molliePayment.status,
        amount: molliePayment.amount,
        description: molliePayment.description
      },
      paymentId: molliePayment.id
    })

  } catch (error) {
    console.error('Mollie balance payment creation failed:', error)
    return NextResponse.json(
      { 
        error: 'Zahlungserstellung fehlgeschlagen', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      }, 
      { status: 500 }
    )
  }
}
