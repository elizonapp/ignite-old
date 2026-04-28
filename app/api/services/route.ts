import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { BillingService } from '@/lib/billing'
import { logServiceCreated, logInvoiceCreated } from '@/lib/activity-logger'

export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const services = await prisma.service.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ services })
  } catch (error) {
    console.error('Get services error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { productId, name, configuration } = await request.json()

    if (!productId || !name) {
      return NextResponse.json(
        { error: 'Product ID and name are required' },
        { status: 400 }
      )
    }

    // Get product details to determine pricing
    const product = await prisma.product.findUnique({
      where: { id: productId }
    })

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    // Check if product is available (not sold out)
    if (product.status === 'SOLD_OUT') {
      return NextResponse.json(
        { error: 'Dieses Produkt ist bereits ausverkauft' },
        { status: 400 }
      )
    }

    if (product.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Produkt ist nicht verfügbar' },
        { status: 400 }
      )
    }

    // Calculate service end date (1 month from now)
    const expiresAt = new Date()
    expiresAt.setMonth(expiresAt.getMonth() + 1)

    // Determine service type from configuration or product
    let serviceType = 'VPS';
    if (productId.includes('dedicated') || product.type === 'DEDICATED') {
      serviceType = 'DEDICATED';
    }

    // Create service in PENDING status (will be activated after payment)
    const service = await prisma.service.create({
      data: {
        userId: user.id,
        productId,
        name,
        type: serviceType as any,
        status: 'PENDING',
        configuration: JSON.stringify({
          ...configuration,
          orderDate: new Date().toISOString(),
          requiresManualSetup: serviceType === 'DEDICATED'
        }),
        autoRenew: true,
        expiresAt
      }
    })

    // Generate invoice for the service
    const productConfig = JSON.parse(product.configuration || '{}')
    const amount = productConfig.monthlyPrice || product.basePrice
    
    const invoice = await BillingService.createInvoiceForService(
      service.id,
      amount,
      `Initial setup for ${service.name}`
    )

    // Log activities
    await logServiceCreated(user.id, service.name, serviceType)
    await logInvoiceCreated(user.id, invoice.number, amount)

    // Add special note for dedicated servers
    let specialNotice = ''
    if (serviceType === 'DEDICATED') {
      specialNotice = 'Please note: Dedicated servers are perpetual subscriptions that automatically renew every 30 days. You must cancel at least 7 days before the due date to avoid the next billing cycle.'
    }

    return NextResponse.json({
      message: 'Service ordered successfully. Please pay the invoice to activate your service.',
      service,
      invoice: {
        id: invoice.id,
        number: invoice.number,
        amount: invoice.amount,
        dueDate: invoice.dueDate
      },
      specialNotice,
      redirectUrl: `/cp/invoices/view/${invoice.id}`
    })
  } catch (error) {
    console.error('Create service error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})