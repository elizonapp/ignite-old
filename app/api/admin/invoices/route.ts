import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { emailService } from '@/lib/email'
import { sevdeskService } from '@/lib/sevdesk'

// GET /api/admin/invoices - Get all invoices for admin
export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const userId = searchParams.get('userId')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    const whereClause: any = {}
    
    if (status) {
      whereClause.status = status
    }
    
    if (userId) {
      whereClause.userId = userId
    }

    const invoices = await prisma.invoice.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            username: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset
    })

    // Add SevDesk sync status to each invoice
    const invoicesWithSyncStatus = invoices.map((invoice: any) => ({
      ...invoice,
      sevdeskSynced: !!invoice.sevdeskId,
      sevdeskConfigured: sevdeskService.isConfigured()
    }))

    const totalCount = await prisma.invoice.count({ where: whereClause })

    return NextResponse.json({ 
      invoices: invoicesWithSyncStatus,
      totalCount,
      sevdeskConfigured: sevdeskService.isConfigured() 
    })
  } catch (error) {
    console.error('Get admin invoices error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/admin/invoices - Create invoice for a user (admin only)
export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { 
      userId, 
      amount, 
      description, 
      items, 
      dueDate,
      type = 'CUSTOM', // CUSTOM, VPS, DEDICATED
      serviceId, // If billing for a specific service
      billingConfiguration // For VPS/Dedicated specific configuration
    } = await request.json()

    if (!userId || !amount || !description) {
      return NextResponse.json(
        { error: 'User ID, amount and description are required' },
        { status: 400 }
      )
    }

    // Verify target user exists
    const targetUser = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!targetUser) {
      return NextResponse.json(
        { error: 'Target user not found' },
        { status: 404 }
      )
    }

    // Generate invoice number
    const invoiceCount = await prisma.invoice.count()
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(invoiceCount + 1).padStart(4, '0')}`

    let finalItems = items || []
    let finalDescription = description

    // If this is for a specific service type, generate appropriate items
    if (type === 'VPS' && billingConfiguration) {
      const vpsItems = []
      if (billingConfiguration.ram) {
        vpsItems.push({
          name: `RAM - ${billingConfiguration.ram}GB`,
          quantity: billingConfiguration.ram,
          price: billingConfiguration.ramPrice || 2.5,
          total: billingConfiguration.ram * (billingConfiguration.ramPrice || 2.5)
        })
      }
      if (billingConfiguration.cpu) {
        vpsItems.push({
          name: `CPU Cores - ${billingConfiguration.cpu}`,
          quantity: billingConfiguration.cpu,
          price: billingConfiguration.cpuPrice || 5.0,
          total: billingConfiguration.cpu * (billingConfiguration.cpuPrice || 5.0)
        })
      }
      if (billingConfiguration.storage) {
        vpsItems.push({
          name: `Storage - ${billingConfiguration.storage}GB`,
          quantity: Math.ceil(billingConfiguration.storage / 10),
          price: billingConfiguration.storagePrice || 1.0,
          total: Math.ceil(billingConfiguration.storage / 10) * (billingConfiguration.storagePrice || 1.0)
        })
      }
      finalItems = [...finalItems, ...vpsItems]
      finalDescription = `VPS Service Billing - ${description}`
    } else if (type === 'DEDICATED' && billingConfiguration) {
      finalItems.push({
        name: `Dedicated Server - ${billingConfiguration.serverType || 'Custom'}`,
        quantity: 1,
        price: amount,
        total: amount
      })
      finalDescription = `Dedicated Server Billing - ${description}`
    }

    const invoiceData = {
      userId: targetUser.id,
      number: invoiceNumber,
      amount,
      description: finalDescription,
      items: JSON.stringify(finalItems),
      dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      status: 'UNPAID' as const,
      createdBy: user.id // Track which admin created this invoice
    }

    let sevdeskInvoiceId: number | null = null

    // Try to create invoice in SevDesk first if configured
    if (sevdeskService.isConfigured()) {
      try {
        console.log('Creating admin invoice in SevDesk...')
        const sevdeskInvoice = await sevdeskService.createInvoice(invoiceData, targetUser)
        sevdeskInvoiceId = sevdeskInvoice.id
        
        // Add items if they exist
        if (sevdeskInvoiceId && finalItems && Array.isArray(finalItems) && finalItems.length > 0) {
          await sevdeskService.addInvoiceItems(sevdeskInvoiceId, finalItems)
        }

        console.log(`Admin invoice created in SevDesk with ID: ${sevdeskInvoiceId}`)
      } catch (sevdeskError) {
        console.error('Failed to create admin invoice in SevDesk:', sevdeskError)
        // Continue with local creation even if SevDesk fails
      }
    }

    // Create invoice in local database
    const invoiceCreateData: any = {
      ...invoiceData
    }
    
    if (sevdeskInvoiceId) {
      invoiceCreateData.sevdeskId = sevdeskInvoiceId
    }

    const invoice = await prisma.invoice.create({
      data: invoiceCreateData,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            username: true
          }
        }
      }
    })

    // Link to service if specified
    if (serviceId) {
      try {
        await prisma.service.update({
          where: { id: serviceId },
          data: {
            configuration: JSON.stringify({
              ...JSON.parse((await prisma.service.findUnique({ where: { id: serviceId } }))?.configuration || '{}'),
              linkedInvoiceId: invoice.id,
              lastBilledAt: new Date().toISOString(),
              lastBilledBy: user.id
            })
          }
        })
      } catch (serviceUpdateError) {
        console.error('Failed to link invoice to service:', serviceUpdateError)
        // Continue - invoice was created successfully
      }
    }

    // Send invoice email notification
    try {
      await emailService.sendInvoiceEmail({
        email: targetUser.email,
        invoiceNumber: invoice.number,
        amount: invoice.amount,
        dueDate: invoice.dueDate.toLocaleDateString(),
        userName: targetUser.firstName || targetUser.username || undefined
      })
    } catch (emailError) {
      console.error('Failed to send admin invoice email:', emailError)
      // Continue with success response as invoice was created successfully
    }

    return NextResponse.json({
      message: 'Invoice created successfully',
      invoice: {
        ...invoice,
        sevdeskSynced: !!sevdeskInvoiceId
      }
    })
  } catch (error) {
    console.error('Create admin invoice error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})