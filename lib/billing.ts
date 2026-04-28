/**
 * Billing Management Service
 * Handles invoice generation, payment tracking, and service lifecycle
 */

import { prisma } from './prisma'
import { emailService } from './email'
import { sevdeskService } from './sevdesk'

export interface BillingConfig {
  invoiceDueDays: number
  paymentGracePeriodDays: number
  suspensionDays: number
  expirationDays: number
  reminderDaysBefore: number
  cancellationDaysRequired: number
}

export const defaultBillingConfig: BillingConfig = {
  invoiceDueDays: 3, // 3 days to pay invoice
  paymentGracePeriodDays: 3, // 3 days grace period before cancellation
  suspensionDays: 1, // suspend 1 day after due
  expirationDays: 2, // expire 2 days after due
  reminderDaysBefore: 5, // send reminder 5 days before due
  cancellationDaysRequired: 7, // must cancel 7 days before due
}

export class BillingService {
  static async createInvoiceForService(
    serviceId: string,
    amount: number,
    description?: string
  ) {
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
      include: {
        user: true,
        product: true
      }
    })

    if (!service) {
      throw new Error('Service nicht gefunden')
    }

    // Generate invoice number
    const invoiceCount = await prisma.invoice.count()
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(invoiceCount + 1).padStart(4, '0')}`

    // Calculate due date based on service type
    const dueDays = service.type === 'DEDICATED' ? 30 : defaultBillingConfig.invoiceDueDays
    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + dueDays)

    const invoiceData = {
      userId: service.userId,
      number: invoiceNumber,
      amount,
      description: description || `Service: ${service.name}`,
      items: JSON.stringify([{
        name: service.name,
        quantity: 1,
        price: amount,
        description: service.product.description
      }]),
      dueDate,
      status: 'UNPAID' as const
    }

    let sevdeskInvoiceId: number | null = null

    // Try to create invoice in SevDesk if configured
    if (sevdeskService.isConfigured()) {
      try {
        const sevdeskInvoice = await sevdeskService.createInvoice(invoiceData, service.user)
        sevdeskInvoiceId = sevdeskInvoice.id
      } catch (error) {
        console.error('Fehler beim Erstellen der Rechnung in SevDesk:', error)
      }
    }

    // Create invoice in database
    const invoice = await prisma.invoice.create({
      data: {
        ...invoiceData,
        sevdeskId: sevdeskInvoiceId
      }
    })

    // Send invoice email
    try {
      await emailService.sendInvoiceEmail({
        email: service.user.email,
        invoiceNumber: invoice.number,
        amount: invoice.amount,
        dueDate: invoice.dueDate.toLocaleDateString(),
        userName: service.user.firstName || service.user.username || undefined
      })
    } catch (error) {
      console.error('Fehler beim Senden der Rechnungs-E-Mail:', error)
    }

    return invoice
  }

  static async processInvoicePayment(invoiceId: string, transactionId: string) {
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        user: {
          include: {
            services: {
              where: {
                orderId: {
                  not: null
                }
              },
              include: {
                order: true
              }
            }
          }
        }
      }
    })

    if (!invoice) {
      throw new Error('Rechnung nicht gefunden')
    }

    if (invoice.status === 'PAID') {
      throw new Error('Rechnung bereits bezahlt')
    }

    // Mark invoice as paid
    await prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        status: 'PAID',
        paidAt: new Date()
      }
    })

    // Find related services and activate them
    const services = await prisma.service.findMany({
      where: {
        userId: invoice.userId,
        status: 'PENDING'
      },
      include: {
        order: true,
        product: true
      }
    })

    for (const service of services) {
      if (service.type === 'VPS') {
        // For VPS, activate immediately
        await prisma.service.update({
          where: { id: service.id },
          data: { status: 'ACTIVE' }
        })
      } else if (service.type === 'DEDICATED') {
        // For dedicated servers, keep PENDING until manual setup
        // The order status stays PENDING until admin fulfills it
        console.log(`Dedicated Server Service ${service.id} Zahlung erhalten, wartet auf manuelle Einrichtung`)
      }
    }

    return { invoice, activatedServices: services }
  }

  static async checkOverdueInvoices() {
    const now = new Date()
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000)
    
    // Find invoices that should be cancelled (unpaid for 3+ days)
    const invoicesToCancel = await prisma.invoice.findMany({
      where: {
        status: 'UNPAID',
        createdAt: {
          lte: threeDaysAgo
        }
      },
      include: {
        user: {
          include: {
            services: {
              where: {
                status: 'PENDING'
              }
            }
          }
        }
      }
    })

    // Cancel old unpaid invoices and associated pending services
    for (const invoice of invoicesToCancel) {
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: { status: 'CANCELLED' }
      })

      // Cancel associated pending services
      const pendingServices = invoice.user.services.filter((service: any) => service.status === 'PENDING')
      for (const service of pendingServices) {
        await prisma.service.update({
          where: { id: service.id },
          data: { status: 'CANCELLED' }
        })
        
        // If it's a dedicated server, mark the product as available again
        if (service.type === 'DEDICATED' && service.productId) {
          await prisma.product.update({
            where: { id: service.productId },
            data: { status: 'ACTIVE' }
          })
        }
        
        console.log(`Ausstehender Service ${service.id} storniert aufgrund unbezahlter Rechnung ${invoice.id}`)
      }

      console.log(`Rechnung ${invoice.id} storniert - unbezahlt für 3+ Tage`)
    }
    
    // Find overdue unpaid invoices (past due date but not cancelled)
    const overdueInvoices = await prisma.invoice.findMany({
      where: {
        status: 'UNPAID',
        dueDate: {
          lt: now
        },
        createdAt: {
          gt: threeDaysAgo // Not old enough to cancel yet
        }
      },
      include: {
        user: {
          include: {
            services: true
          }
        }
      }
    })

    for (const invoice of overdueInvoices) {
      // Mark invoice as overdue
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: { status: 'OVERDUE' }
      })

      // Find related services
      const relatedServices = invoice.user.services.filter((service: any) => 
        service.status === 'ACTIVE' || service.status === 'PENDING'
      )

      for (const service of relatedServices) {
        const daysSinceDue = Math.floor((now.getTime() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24))

        if (service.type === 'VPS') {
          // VPS service lifecycle
          if (daysSinceDue >= defaultBillingConfig.suspensionDays && service.status === 'ACTIVE') {
            await prisma.service.update({
              where: { id: service.id },
              data: { status: 'SUSPENDED' }
            })
            console.log(`VPS Service ${service.id} wegen überfälliger Zahlung gesperrt`)
          }

          if (daysSinceDue >= defaultBillingConfig.expirationDays) {
            await prisma.service.update({
              where: { id: service.id },
              data: { status: 'EXPIRED' }
            })
            console.log(`VPS Service ${service.id} wegen überfälliger Zahlung abgelaufen`)
          }
        } else if (service.type === 'DEDICATED') {
          // Dedicated server handling
          if (daysSinceDue >= 7) {
            // Generate payment reminder after 7 days
            try {
              // TODO: Implement payment reminder creation in SevDesk
              // if (sevdeskService.isConfigured()) {
              //   await sevdeskService.createPaymentReminder(invoice.sevdeskId!)
              // }
              
              // Send email warning about debt collector
              await emailService.sendPaymentReminderEmail({
                email: invoice.user.email,
                userName: invoice.user.firstName || invoice.user.username || 'Customer',
                invoiceNumber: invoice.number,
                amount: invoice.amount,
                daysPastDue: daysSinceDue,
                debtCollectorWarning: true
              })
            } catch (error) {
              console.error('Fehler beim Senden der Zahlungserinnerung:', error)
            }
          }
        }
      }
    }
  }

  static async generateRecurringInvoices() {
    const now = new Date()
    const reminderDate = new Date()
    reminderDate.setDate(reminderDate.getDate() + defaultBillingConfig.reminderDaysBefore)

    // Find services that need billing
    const servicesToBill = await prisma.service.findMany({
      where: {
        status: 'ACTIVE',
        autoRenew: true,
        expiresAt: {
          lte: reminderDate
        }
      },
      include: {
        user: true,
        product: true
      }
    })

    for (const service of servicesToBill) {
      // Check if we already have a recent invoice for this service
      const recentInvoice = await prisma.invoice.findFirst({
        where: {
          userId: service.userId,
          createdAt: {
            gte: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000) // Within last 35 days
          }
        },
        orderBy: { createdAt: 'desc' }
      })

      if (!recentInvoice) {
        let productConfig: any = {}
        try {
          const configStr = typeof service.product.configuration === 'string' 
            ? service.product.configuration.trim() 
            : JSON.stringify(service.product.configuration || {})
          
          if (configStr.length > 0) {
            productConfig = JSON.parse(configStr)
          }
        } catch (error) {
          console.warn('Fehler beim Parsen der Produktkonfiguration für Rechnung:', error)
        }
        
        const amount = productConfig.monthlyPrice || service.product.basePrice

        await this.createInvoiceForService(
          service.id,
          amount,
          `Monatliche Abrechnung für ${service.name}`
        )

        // Update service expiration date
        const newExpiresAt = new Date(service.expiresAt)
        newExpiresAt.setMonth(newExpiresAt.getMonth() + 1)

        await prisma.service.update({
          where: { id: service.id },
          data: { expiresAt: newExpiresAt }
        })

        console.log(`Wiederkehrende Rechnung für Service ${service.id} erstellt`)
      }
    }
  }

  static async canCancelService(serviceId: string): Promise<{ canCancel: boolean; reason?: string }> {
    const service = await prisma.service.findUnique({
      where: { id: serviceId }
    })

    if (!service) {
      return { canCancel: false, reason: 'Service nicht gefunden' }
    }

    if (service.type === 'DEDICATED') {
      const daysTillExpiry = Math.floor((service.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      
      if (daysTillExpiry < defaultBillingConfig.cancellationDaysRequired) {
        return { 
          canCancel: false, 
          reason: `Dedicated Server müssen mindestens ${defaultBillingConfig.cancellationDaysRequired} Tage vor dem Fälligkeitsdatum storniert werden. Aktuelles Fälligkeitsdatum: ${service.expiresAt.toLocaleDateString()}` 
        }
      }
    }

    return { canCancel: true }
  }
}