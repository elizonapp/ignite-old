/**
 * Activity Logger
 * Utility functions for tracking user activities
 */

import { prisma } from './prisma';

export enum ActivityType {
  INVOICE_CREATED = 'INVOICE_CREATED',
  INVOICE_PAID = 'INVOICE_PAID',
  SERVICE_CREATED = 'SERVICE_CREATED',
  SERVICE_PROVISIONED = 'SERVICE_PROVISIONED',
  SERVICE_RESTARTED = 'SERVICE_RESTARTED',
  SERVICE_STOPPED = 'SERVICE_STOPPED',
  SERVICE_STARTED = 'SERVICE_STARTED',
  SERVICE_CANCELLED = 'SERVICE_CANCELLED',
  SERVICE_DELETED = 'SERVICE_DELETED',
  SERVICE_SUSPENDED = 'SERVICE_SUSPENDED',
  SERVICE_REACTIVATED = 'SERVICE_REACTIVATED',
  TICKET_CREATED = 'TICKET_CREATED',
  TICKET_REPLIED = 'TICKET_REPLIED',
  TICKET_CLOSED = 'TICKET_CLOSED',
  TRANSACTION_COMPLETED = 'TRANSACTION_COMPLETED',
  ACCOUNT_VERIFIED = 'ACCOUNT_VERIFIED',
  ACCOUNT_UPGRADED = 'ACCOUNT_UPGRADED',
  PASSWORD_CHANGED = 'PASSWORD_CHANGED',
  ORDER_PLACED = 'ORDER_PLACED',
  ORDER_COMPLETED = 'ORDER_COMPLETED',
}

interface LogActivityOptions {
  userId: string;
  activityType: ActivityType;
  title: string;
  description?: string;
  metadata?: Record<string, any>;
}

/**
 * Log a user activity
 */
export async function logActivity(options: LogActivityOptions): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: options.userId,
        activityType: options.activityType,
        title: options.title,
        description: options.description,
        metadata: options.metadata ? JSON.stringify(options.metadata) : null,
      },
    });
  } catch (error) {
    console.error('Failed to log activity:', error);
    // Don't throw - logging should not break the main flow
  }
}

/**
 * Get recent activities for a user
 */
export async function getUserActivities(userId: string, limit: number = 5) {
  return prisma.activityLog.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: limit,
  });
}

/**
 * Helper functions for common activities
 */

export async function logInvoiceCreated(userId: string, invoiceNumber: string, amount: number) {
  await logActivity({
    userId,
    activityType: ActivityType.INVOICE_CREATED,
    title: 'Neue Rechnung verfügbar',
    description: `Rechnung ${invoiceNumber} über €${amount.toFixed(2)}`,
    metadata: { invoiceNumber, amount },
  });
}

export async function logInvoicePaid(userId: string, invoiceNumber: string, amount: number) {
  await logActivity({
    userId,
    activityType: ActivityType.INVOICE_PAID,
    title: 'Rechnung bezahlt',
    description: `Zahlung von €${amount.toFixed(2)} für Rechnung ${invoiceNumber} erhalten`,
    metadata: { invoiceNumber, amount },
  });
}

export async function logServiceCreated(userId: string, serviceName: string, serviceType: string) {
  await logActivity({
    userId,
    activityType: ActivityType.SERVICE_CREATED,
    title: 'Service erstellt',
    description: `${serviceType} "${serviceName}" wurde erstellt`,
    metadata: { serviceName, serviceType },
  });
}

export async function logServiceProvisioned(userId: string, serviceName: string, serviceType: string) {
  await logActivity({
    userId,
    activityType: ActivityType.SERVICE_PROVISIONED,
    title: 'Service bereitgestellt',
    description: `${serviceType} "${serviceName}" wurde erfolgreich bereitgestellt`,
    metadata: { serviceName, serviceType },
  });
}

export async function logServiceRestarted(userId: string, serviceName: string) {
  await logActivity({
    userId,
    activityType: ActivityType.SERVICE_RESTARTED,
    title: 'Service neugestartet',
    description: `Service "${serviceName}" wurde neugestartet`,
    metadata: { serviceName },
  });
}

export async function logServiceStopped(userId: string, serviceName: string) {
  await logActivity({
    userId,
    activityType: ActivityType.SERVICE_STOPPED,
    title: 'Service gestoppt',
    description: `Service "${serviceName}" wurde gestoppt`,
    metadata: { serviceName },
  });
}

export async function logServiceStarted(userId: string, serviceName: string) {
  await logActivity({
    userId,
    activityType: ActivityType.SERVICE_STARTED,
    title: 'Service gestartet',
    description: `Service "${serviceName}" wurde gestartet`,
    metadata: { serviceName },
  });
}

export async function logServiceCancelled(userId: string, serviceName: string) {
  await logActivity({
    userId,
    activityType: ActivityType.SERVICE_CANCELLED,
    title: 'Service gekündigt',
    description: `Service "${serviceName}" wurde gekündigt`,
    metadata: { serviceName },
  });
}

export async function logServiceDeleted(userId: string, serviceName: string) {
  await logActivity({
    userId,
    activityType: ActivityType.SERVICE_DELETED,
    title: 'Service gelöscht',
    description: `Service "${serviceName}" wurde gelöscht`,
    metadata: { serviceName },
  });
}

export async function logServiceSuspended(userId: string, serviceName: string) {
  await logActivity({
    userId,
    activityType: ActivityType.SERVICE_SUSPENDED,
    title: 'Service suspendiert',
    description: `Service "${serviceName}" wurde suspendiert`,
    metadata: { serviceName },
  });
}

export async function logServiceReactivated(userId: string, serviceName: string) {
  await logActivity({
    userId,
    activityType: ActivityType.SERVICE_REACTIVATED,
    title: 'Service reaktiviert',
    description: `Service "${serviceName}" wurde reaktiviert`,
    metadata: { serviceName },
  });
}

export async function logTicketCreated(userId: string, ticketTitle: string, ticketId: string) {
  await logActivity({
    userId,
    activityType: ActivityType.TICKET_CREATED,
    title: 'Support-Ticket erstellt',
    description: `Ticket "${ticketTitle}" wurde erstellt`,
    metadata: { ticketId, ticketTitle },
  });
}

export async function logTicketReplied(userId: string, ticketTitle: string, ticketId: string) {
  await logActivity({
    userId,
    activityType: ActivityType.TICKET_REPLIED,
    title: 'Ticket beantwortet',
    description: `Antwort auf Ticket "${ticketTitle}" erhalten`,
    metadata: { ticketId, ticketTitle },
  });
}

export async function logTicketClosed(userId: string, ticketTitle: string, ticketId: string) {
  await logActivity({
    userId,
    activityType: ActivityType.TICKET_CLOSED,
    title: 'Ticket geschlossen',
    description: `Ticket "${ticketTitle}" wurde geschlossen`,
    metadata: { ticketId, ticketTitle },
  });
}

export async function logTransactionCompleted(userId: string, amount: number, description: string) {
  await logActivity({
    userId,
    activityType: ActivityType.TRANSACTION_COMPLETED,
    title: 'Transaktion abgeschlossen',
    description: `€${amount.toFixed(2)} - ${description}`,
    metadata: { amount, description },
  });
}

export async function logAccountVerified(userId: string) {
  await logActivity({
    userId,
    activityType: ActivityType.ACCOUNT_VERIFIED,
    title: 'Konto verifiziert',
    description: 'Ihr Konto wurde erfolgreich verifiziert',
  });
}

export async function logAccountUpgraded(userId: string, fromType: string, toType: string) {
  await logActivity({
    userId,
    activityType: ActivityType.ACCOUNT_UPGRADED,
    title: 'Konto aufgewertet',
    description: `Konto von ${fromType} auf ${toType} aufgewertet`,
    metadata: { fromType, toType },
  });
}

export async function logPasswordChanged(userId: string) {
  await logActivity({
    userId,
    activityType: ActivityType.PASSWORD_CHANGED,
    title: 'Passwort geändert',
    description: 'Ihr Passwort wurde erfolgreich geändert',
  });
}

export async function logOrderPlaced(userId: string, orderType: string, amount: number) {
  await logActivity({
    userId,
    activityType: ActivityType.ORDER_PLACED,
    title: 'Bestellung aufgegeben',
    description: `${orderType} Bestellung über €${amount.toFixed(2)}`,
    metadata: { orderType, amount },
  });
}

export async function logOrderCompleted(userId: string, orderType: string, serviceName: string) {
  await logActivity({
    userId,
    activityType: ActivityType.ORDER_COMPLETED,
    title: 'Bestellung abgeschlossen',
    description: `${orderType} "${serviceName}" wurde bereitgestellt`,
    metadata: { orderType, serviceName },
  });
}

