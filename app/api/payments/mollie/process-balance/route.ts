import { NextRequest, NextResponse } from 'next/server'
import { mollieService } from '@/lib/mollie'
import { prisma } from '@/lib/prisma'
import { getUserFromSession } from '@/lib/auth'
import { emailService } from '@/lib/email'

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromSession(request)
    if (!user) {
      return NextResponse.json({ error: 'Nicht autorisiert' }, { status: 401 })
    }

    const body = await request.json()
    const { paymentId } = body

    if (!paymentId) {
      return NextResponse.json({ error: 'Zahlungs-ID ist erforderlich' }, { status: 400 })
    }

    console.log(`=== PROCESSING BALANCE TOPUP MANUALLY ===`)
    console.log(`Payment ID: ${paymentId}`)
    console.log(`User ID: ${user.id}`)

    // Additional security: Rate limiting
    const recentBalanceRequests = await prisma.transaction.count({
      where: {
        userId: user.id,
        type: 'PAYMENT',
        description: {
          contains: 'Guthaben-Aufladung'
        },
        createdAt: {
          gte: new Date(Date.now() - 10 * 60 * 1000) // Last 10 minutes
        }
      }
    })

    if (recentBalanceRequests > 5) {
      console.log(`Rate limit exceeded for balance processing: ${recentBalanceRequests} requests in 10 minutes`)
      return NextResponse.json({ error: 'Zu viele Guthaben-Anfragen. Bitte warten Sie.' }, { status: 429 })
    }

    // Find transaction in database
    const transaction = await prisma.transaction.findFirst({
      where: {
        reference: paymentId,
        userId: user.id,
        type: 'PAYMENT'
      },
      include: {
        user: true
      }
    })

    if (!transaction) {
      return NextResponse.json({ error: 'Transaktion nicht gefunden' }, { status: 404 })
    }

    console.log(`Transaction found: ${transaction.id}, Status: ${transaction.status}`)

    // Check if already processed
    if (transaction.status === 'COMPLETED') {
      console.log('Transaction already completed, returning success')
      return NextResponse.json({ 
        success: true, 
        message: 'Guthaben bereits hinzugefügt',
        balance: user.balance,
        alreadyProcessed: true
      })
    }

    // Get payment status from Mollie
    const molliePayment = await mollieService.getPayment(paymentId)
    console.log(`Mollie payment status: ${molliePayment.status}`)
    console.log(`Mollie payment metadata:`, molliePayment.metadata)

    // Check if payment is actually paid
    if (molliePayment.status !== 'paid') {
      return NextResponse.json({ 
        error: 'Zahlung ist noch nicht erfolgreich',
        status: molliePayment.status
      }, { status: 400 })
    }

    // Check if this is a balance topup
    const metadata = molliePayment.metadata || {}
    if (metadata.orderType !== 'balance_topup') {
      console.log(`Invalid order type: ${metadata.orderType}. Expected: balance_topup`)
      return NextResponse.json({ 
        error: 'Diese Zahlung ist nicht für Guthaben-Aufladung bestimmt',
        orderType: metadata.orderType
      }, { status: 400 })
    }

    // Additional security: Check if the transaction was created for balance topup
    if (!transaction.description.includes('Guthaben-Aufladung')) {
      console.log(`Transaction description doesn't match balance topup: ${transaction.description}`)
      return NextResponse.json({ 
        error: 'Transaktion ist nicht für Guthaben-Aufladung bestimmt'
      }, { status: 400 })
    }

    console.log('Processing balance topup...')

    // Update transaction status
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { 
        status: 'COMPLETED'
      }
    })

    // Add balance to user account
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        balance: {
          increment: transaction.amount
        }
      }
    })

    console.log(`Balance added successfully. New balance: ${updatedUser.balance}`)

    // Send confirmation email
    const userName = user.firstName || user.lastName || 'Customer'
    try {
      await emailService.sendEmail({
        to: user.email,
        subject: 'Guthaben erfolgreich aufgeladen - Elizon',
        html: `
          <h2>Guthaben erfolgreich aufgeladen</h2>
          <p>Hallo ${userName},</p>
          <p>Ihr Guthaben wurde erfolgreich um €${transaction.amount.toFixed(2)} aufgeladen.</p>
          <p>Zahlungsreferenz: ${paymentId}</p>
          <p>Sie können Ihr Guthaben jetzt für Ihre Services verwenden.</p>
          <p>Mit freundlichen Grüßen,<br>Das Elizon Team</p>
        `
      })
      console.log('Confirmation email sent')
    } catch (emailError) {
      console.error('Failed to send email:', emailError)
      // Don't fail the whole operation for email errors
    }

    return NextResponse.json({
      success: true,
      message: 'Guthaben erfolgreich hinzugefügt',
      balance: updatedUser.balance,
      amount: transaction.amount
    })

  } catch (error) {
    console.error('Failed to process balance topup:', error)
    return NextResponse.json(
      { 
        error: 'Guthaben-Aufladung fehlgeschlagen', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      }, 
      { status: 500 }
    )
  }
}
