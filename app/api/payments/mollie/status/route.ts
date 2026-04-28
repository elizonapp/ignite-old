import { NextRequest, NextResponse } from 'next/server'
import { mollieService } from '@/lib/mollie'
import { prisma } from '@/lib/prisma'
import { getUserFromSession } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromSession(request)
    if (!user) {
      return NextResponse.json({ error: 'Nicht autorisiert' }, { status: 401 })
    }

    // Rate limiting: Check if user has made too many status requests recently
    const recentRequests = await prisma.transaction.count({
      where: {
        userId: user.id,
        type: 'PAYMENT',
        createdAt: {
          gte: new Date(Date.now() - 5 * 60 * 1000) // Last 5 minutes
        }
      }
    })

    if (recentRequests > 10) {
      console.log(`Rate limit exceeded for user ${user.id}: ${recentRequests} requests in 5 minutes`)
      return NextResponse.json({ error: 'Zu viele Anfragen. Bitte warten Sie.' }, { status: 429 })
    }

    const { searchParams } = new URL(request.url)
    const paymentId = searchParams.get('paymentId')

    if (!paymentId) {
      return NextResponse.json({ error: 'Zahlungs-ID ist erforderlich' }, { status: 400 })
    }

    // Get payment from database as transaction
    const transaction = await prisma.transaction.findFirst({
      where: {
        reference: paymentId,
        userId: user.id,
        type: 'PAYMENT'
      }
    })

    // Get related services for this transaction
    const services = await prisma.service.findMany({
      where: {
        userId: user.id,
        // We'll need to link services to transactions somehow
        // For now, we'll get all pending services for the user
        status: 'PENDING'
      }
    })

    if (!transaction) {
      return NextResponse.json({ error: 'Zahlung nicht gefunden' }, { status: 404 })
    }

    // Get latest status from Mollie
    const molliePayment = await mollieService.getPayment(paymentId)
    console.log(`=== STATUS CHECK FOR ${paymentId} ===`)
    console.log(`Mollie status: ${molliePayment.status}`)
    console.log(`Transaction status: ${transaction.status}`)
    console.log(`Transaction description: ${transaction.description}`)
    console.log(`Mollie metadata:`, molliePayment.metadata)

    // Update payment status if it changed
    const newStatus = molliePayment.status === 'paid' ? 'COMPLETED' : 
                     molliePayment.status === 'failed' ? 'FAILED' :
                     molliePayment.status === 'canceled' ? 'CANCELLED' : 
                     molliePayment.status === 'open' ? 'PENDING' : 'PENDING'

    console.log(`Status mapping: ${molliePayment.status} -> ${newStatus}`)

    // If payment is successful and it's a balance topup, add balance BEFORE updating status
    if (molliePayment.status === 'paid' && transaction.status !== 'COMPLETED') {
      const metadata = molliePayment.metadata || {}
      
      console.log(`=== BALANCE TOPUP CHECK ===`)
      console.log(`Mollie status: ${molliePayment.status}`)
      console.log(`New status: ${newStatus}`)
      console.log(`Transaction status: ${transaction.status}`)
      console.log(`Metadata:`, metadata)
      console.log(`Description: ${transaction.description}`)
      
      // Security validations
      if (metadata.orderType !== 'balance_topup') {
        console.log(`Security violation: Invalid orderType ${metadata.orderType} for balance topup`)
        return NextResponse.json({ error: 'Sicherheitsverletzung: Ungültiger Zahlungstyp' }, { status: 400 })
      }
      
      if (!transaction.description.includes('Guthaben-Aufladung')) {
        console.log(`Security violation: Transaction description doesn't match balance topup: ${transaction.description}`)
        return NextResponse.json({ error: 'Sicherheitsverletzung: Ungültige Transaktionsbeschreibung' }, { status: 400 })
      }
      
      // Validate amount is reasonable
      if (transaction.amount < 5 || transaction.amount > 250) {
        console.log(`Security violation: Invalid amount ${transaction.amount} for balance topup`)
        return NextResponse.json({ error: 'Sicherheitsverletzung: Ungültiger Betrag' }, { status: 400 })
      }
      
      // Validate user owns this transaction
      if (transaction.userId !== user.id) {
        console.log(`Security violation: User ${user.id} trying to process transaction ${transaction.id} owned by ${transaction.userId}`)
        return NextResponse.json({ error: 'Sicherheitsverletzung: Unbefugter Zugriff' }, { status: 403 })
      }
      
      console.log(`All validations passed, adding balance...`)
      
      // CRITICAL: Use database transaction to prevent race conditions
      await prisma.$transaction(async (tx) => {
        // Re-check transaction status within transaction to prevent double processing
        const currentTransaction = await tx.transaction.findUnique({
          where: { id: transaction.id }
        })
        
        if (currentTransaction?.status === 'COMPLETED') {
          console.log(`Transaction ${transaction.id} already completed, skipping balance addition`)
          return
        }
        
        // Add balance to user account FIRST
        await tx.user.update({
          where: { id: user.id },
          data: {
            balance: {
              increment: transaction.amount
            }
          }
        })
        
        // THEN update transaction status to COMPLETED
        await tx.transaction.update({
          where: { id: transaction.id },
          data: { 
            status: 'COMPLETED'
          }
        })
        
        console.log(`Balance added successfully for user ${user.id}`)
      })
    } else {
      console.log(`Balance topup conditions not met:`)
      console.log(`- Mollie status: ${molliePayment.status} (need: paid)`)
      console.log(`- Transaction status: ${transaction.status} (need: not COMPLETED)`)
      
      // Handle different Mollie statuses
      if (molliePayment.status === 'open') {
        console.log(`Payment is still open (pending payment)`)
      } else if (molliePayment.status === 'failed') {
        console.log(`Payment failed`)
      } else if (molliePayment.status === 'canceled') {
        console.log(`Payment was canceled`)
      } else if (molliePayment.status === 'expired') {
        console.log(`Payment expired`)
      } else {
        console.log(`Unknown Mollie status: ${molliePayment.status}`)
      }
    }

    // Update payment status if it changed (for non-balance payments or if balance was already processed)
    if (transaction.status !== newStatus) {
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: { 
          status: newStatus
        }
      })
    }

    return NextResponse.json({
      success: true,
      payment: {
        id: transaction.id,
        mollieId: paymentId,
        status: newStatus,
        mollieStatus: molliePayment.status,
        amount: transaction.amount,
        currency: 'EUR',
        description: transaction.description,
        createdAt: transaction.createdAt,
        isBalanceTopup: transaction.description.includes('Guthaben-Aufladung'),
        services: services.map(service => ({
          id: service.id,
          name: service.name,
          type: service.type,
          status: service.status
        }))
      }
    })

  } catch (error) {
    console.error('Failed to get payment status:', error)
    return NextResponse.json(
      { 
        error: 'Zahlungsstatus konnte nicht abgerufen werden', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      }, 
      { status: 500 }
    )
  }
}
