import nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'

interface EmailConfig {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  from: string
  fromName: string
}

interface EmailOptions {
  to: string
  subject: string
  html?: string
  text?: string
}

interface PasswordResetEmailData {
  email: string
  resetLink: string
  userName?: string
}

interface InvoiceEmailData {
  email: string
  invoiceNumber: string
  amount: number
  dueDate: string
  userName?: string
}

interface PaymentReminderEmailData {
  email: string
  userName?: string
  invoiceNumber: string
  amount: number
  daysPastDue: number
  debtCollectorWarning?: boolean
}

interface EmailVerificationData {
  email: string
  verificationLink: string
  userName?: string
}

interface PaymentConfirmationData {
  email: string
  userName?: string
  serviceName: string
  amount: number
  vmid?: number
  datacenterId?: string
  credentials?: {
    username: string
    password: string
    loginUrl: string
  }
}

interface DedicatedServerOrderData {
  email: string
  userName?: string
  serviceName: string
  amount: number
  orderId: string
}

interface AdminOrderNotificationData {
  adminEmail: string
  adminName?: string
  customerName: string
  customerEmail: string
  serviceName: string
  amount: number
  orderId: string
  orderType: string
}

interface DeletionConfirmationData {
  email: string
  userName?: string
  serviceName: string
  deletionDate: string
  legalNotice: string
}

interface CancellationConfirmationData {
  email: string
  userName?: string
  serviceName: string
  cancellationDate: string
  serviceType: string
}

interface RefundNotificationData {
  email: string
  userName?: string
  serviceName: string
  amount: number
  reason: string
}

interface DedicatedServerFulfillmentData {
  email: string
  customerName?: string
  serviceName: string
  ipAddress: string
  serverUsername: string
  serverPassword: string
  rackNumber: string
  unitPosition: string
  unitHeight: string
  notes?: string
}

interface FundsConfirmationData {
  email: string
  userName?: string
  amount: number
  paymentMethod: string
  transactionId: string
}

interface AdminDeletionRequestNotificationData {
  adminEmail: string
  adminName?: string
  customerName: string
  customerEmail: string
  serviceName: string
  serviceType: string
  requestId: string
}

class EmailService {
  private transporter: Transporter | null = null
  private config: EmailConfig

  constructor() {
    this.config = {
      host: process.env.SMTP_HOST || '',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
      from: process.env.EMAIL_FROM || '',
      fromName: process.env.EMAIL_FROM_NAME || 'Elizon Hosting',
    }
  }

  private async getTransporter(): Promise<Transporter> {
    if(process.env.NODE_ENV === 'development') {
      console.log('SMTP-Server wird im Development-Modus nicht verifiziert')
      return null as unknown as Transporter
    }
    if (!this.transporter) {
      // Validate required configuration
      if (!this.config.host || !this.config.user || !this.config.pass || !this.config.from) {
        throw new Error('SMTP-Konfiguration ist unvollständig. Bitte überprüfen Sie Ihre Umgebungsvariablen.')
      }

      this.transporter = nodemailer.createTransport({
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        auth: {
          user: this.config.user,
          pass: this.config.pass,
        },
      })

      // Verify the transporter configuration
      try {
        await this.transporter.verify()
        console.log('SMTP-Server-Verbindung erfolgreich verifiziert')
      } catch (error) {
        console.error('SMTP-Server-Verbindungsverifizierung fehlgeschlagen:', error)
        throw new Error('Verbindung zum SMTP-Server fehlgeschlagen')
      }
    }

    return this.transporter
  }

  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      if(process.env.NODE_ENV === 'development') {
        console.log('E-Mail wird im Development-Modus gesendet:', options)
        return
      }
      const transporter = await this.getTransporter()

      const mailOptions = {
        from: `"${this.config.fromName}" <${this.config.from}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      }

      const result = await transporter.sendMail(mailOptions)
      console.log('E-Mail erfolgreich gesendet:', {
        messageId: result.messageId,
        to: options.to,
        subject: options.subject,
      })
    } catch (error) {
      console.error('Fehler beim Senden der E-Mail:', error)
      throw new Error('E-Mail konnte nicht gesendet werden')
    }
  }

  async sendPasswordResetEmail(data: PasswordResetEmailData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('Passwort zurücksetzen E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = 'Passwort zurücksetzen - Elizon Hosting'
    const html = this.generatePasswordResetHtml(data)
    const text = this.generatePasswordResetText(data)

    await this.sendEmail({
      to: data.email,
      subject,
      html,
      text,
    })
  }

  async sendInvoiceEmail(data: InvoiceEmailData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('Rechnung E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = `Neue Rechnung ${data.invoiceNumber} - Elizon Hosting`
    const html = this.generateInvoiceHtml(data)
    const text = this.generateInvoiceText(data)

    await this.sendEmail({
      to: data.email,
      subject,
      html,
      text,
    })
  }

  async sendEmailVerificationEmail(data: EmailVerificationData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('E-Mail-Adresse verifizieren E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = 'E-Mail-Adresse verifizieren - Elizon Hosting'
    const html = this.generateEmailVerificationHtml(data)
    const text = this.generateEmailVerificationText(data)

    await this.sendEmail({
      to: data.email,
      subject,
      html,
      text,
    })
  }

  async sendPaymentConfirmationEmail(data: PaymentConfirmationData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('Zahlung bestätigt E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = `Zahlung bestätigt - Ihr ${data.serviceName} ist bereit!`
    const html = this.generatePaymentConfirmationHtml(data)
    const text = this.generatePaymentConfirmationText(data)

    await this.sendEmail({
      to: data.email,
      subject,
      html,
      text,
    })
  }

  async sendPaymentReminderEmail(data: PaymentReminderEmailData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('Zahlungserinnerung E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = `Zahlungserinnerung - Rechnung ${data.invoiceNumber} überfällig`
    const html = this.generatePaymentReminderHtml(data)
    const text = this.generatePaymentReminderText(data)

    await this.sendEmail({
      to: data.email,
      subject,
      html,
      text,
    })
  }

  async sendDedicatedServerOrderConfirmation(data: DedicatedServerOrderData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('Bestellung bestätigt E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = `Bestellung bestätigt - Ihr ${data.serviceName} wird vorbereitet`
    const html = this.generateDedicatedServerOrderHtml(data)
    const text = this.generateDedicatedServerOrderText(data)

    await this.sendEmail({
      to: data.email,
      subject,
      html,
      text,
    })
  }

  async sendRefundNotificationEmail(data: RefundNotificationData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('Rückerstattung E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = `Rückerstattung ausgestellt - ${data.serviceName} Bestellung storniert`
    const html = this.generateRefundNotificationHtml(data)
    const text = this.generateRefundNotificationText(data)

    await this.sendEmail({
      to: data.email,
      subject,
      html,
      text,
    })
  }

  async sendFundsConfirmationEmail(data: FundsConfirmationData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('Guthaben bestätigt E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = 'Guthaben erfolgreich hinzugefügt - Elizon'
    const html = this.generateFundsConfirmationHtml(data)
    const text = this.generateFundsConfirmationText(data)

    await this.sendEmail({
      to: data.email,
      subject,
      html,
      text,
    })
  }

  async sendAdminOrderNotification(data: AdminOrderNotificationData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('Neue Bestellung E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = `Neue ${data.orderType} Bestellung erfordert Abwicklung - Bestellung #${data.orderId}`
    const html = this.generateAdminOrderNotificationHtml(data)
    const text = this.generateAdminOrderNotificationText(data)

    await this.sendEmail({
      to: data.adminEmail,
      subject,
      html,
      text,
    })
  }

  async sendCancellationConfirmationEmail(data: CancellationConfirmationData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('Service-Kündigung bestätigt E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = `Service-Kündigung bestätigt - ${data.serviceName}`
    const html = this.generateCancellationConfirmationHtml(data)
    const text = this.generateCancellationConfirmationText(data)

    await this.sendEmail({
      to: data.email,
      subject,
      html,
      text,
    })
  }

  async sendDeletionConfirmationEmail(data: DeletionConfirmationData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('Datenlöschung bestätigt E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = `Datenlöschung bestätigt - ${data.serviceName}`
    const html = this.generateDeletionConfirmationHtml(data)
    const text = this.generateDeletionConfirmationText(data)

    await this.sendEmail({
      to: data.email,
      subject,
      html,
      text,
    })
  }

  async sendDedicatedServerFulfillmentEmail(data: DedicatedServerFulfillmentData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('Dedicated Server bereit E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = `Ihr Dedicated Server ist bereit - ${data.serviceName}`
    const html = this.generateDedicatedServerFulfillmentHtml(data)
    const text = this.generateDedicatedServerFulfillmentText(data)

    await this.sendEmail({
      to: data.email,
      subject,
      html,
      text,
    })
  }

  async sendAdminDeletionRequestNotification(data: AdminDeletionRequestNotificationData): Promise<void> {
    if(process.env.NODE_ENV === 'development') {
      console.log('Neue Löschanfrage E-Mail wird im Development-Modus gesendet:', data)
      return
    }
    const subject = `Neue Löschanfrage - ${data.serviceName} erfordert Admin-Genehmigung`
    const html = this.generateAdminDeletionRequestNotificationHtml(data)
    const text = this.generateAdminDeletionRequestNotificationText(data)

    await this.sendEmail({
      to: data.adminEmail,
      subject,
      html,
      text,
    })
  }

  private generatePasswordResetHtml(data: PasswordResetEmailData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Passwort zurücksetzen</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .button { display: inline-block; padding: 12px 30px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting</div>
            </div>
            <div class="content">
              <h2>Passwort zurücksetzen</h2>
              <p>Hello${data.userName ? ` ${data.userName}` : ''},</p>
              <p>Wir haben eine Anfrage zum Zurücksetzen Ihres Passworts für Ihr Elizon Hosting-Konto erhalten.</p>
              <p>Klicken Sie auf die Schaltfläche unten, um Ihr Passwort zurückzusetzen:</p>
              <div style="text-align: center;">
                <a href="${data.resetLink}" class="button">Passwort zurücksetzen</a>
              </div>
              <p>Falls Sie diese Passwort-Zurücksetzung nicht angefordert haben, ignorieren Sie bitte diese E-Mail. Ihr Passwort bleibt unverändert.</p>
              <p><strong>Hinweis:</strong> Dieser Link läuft aus Sicherheitsgründen in 1 Stunde ab.</p>
            </div>
            <div class="footer">
              <p>Diese E-Mail wurde von Elizon Hosting gesendet. Bei Fragen wenden Sie sich bitte an unser Support-Team.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generatePasswordResetText(data: PasswordResetEmailData): string {
    return `
Passwort zurücksetzen - Elizon Hosting

Hallo${data.userName ? ` ${data.userName}` : ''},

Wir haben eine Anfrage zum Zurücksetzen Ihres Passworts für Ihr Elizon Hosting-Konto erhalten.

Bitte klicken Sie auf den folgenden Link, um Ihr Passwort zurückzusetzen:
${data.resetLink}

Falls Sie diese Passwort-Zurücksetzung nicht angefordert haben, ignorieren Sie bitte diese E-Mail. Ihr Passwort bleibt unverändert.

Hinweis: Dieser Link läuft aus Sicherheitsgründen in 1 Stunde ab.

---
Elizon Hosting
Bei Fragen wenden Sie sich bitte an unser Support-Team.
    `.trim()
  }

  private generateInvoiceHtml(data: InvoiceEmailData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Neue Rechnung</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .invoice-details { background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .button { display: inline-block; padding: 12px 30px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting</div>
            </div>
            <div class="content">
              <h2>Neue Rechnung verfügbar</h2>
              <p>Hello${data.userName ? ` ${data.userName}` : ''},</p>
              <p>Eine neue Rechnung wurde für Ihr Elizon Hosting-Konto erstellt.</p>
              
              <div class="invoice-details">
                <h3>Rechnungsdetails</h3>
                <p><strong>Rechnungsnummer:</strong> ${data.invoiceNumber}</p>
                <p><strong>Betrag:</strong> $${data.amount.toFixed(2)}</p>
                <p><strong>Fälligkeitsdatum:</strong> ${data.dueDate}</p>
              </div>
              
              <p>Bitte loggen Sie sich in Ihr Konto ein, um die vollständigen Rechnungsdetails anzuzeigen und die Zahlung vorzunehmen.</p>
              <div style="text-align: center;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/cp/billing" class="button">Rechnung anzeigen</a>
              </div>
            </div>
            <div class="footer">
              <p>Diese E-Mail wurde von Elizon Hosting gesendet. Bei Fragen zu dieser Rechnung wenden Sie sich bitte an unser Abrechnungsteam.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generateInvoiceText(data: InvoiceEmailData): string {
    return `
Neue Rechnung verfügbar - Elizon Hosting

Hallo${data.userName ? ` ${data.userName}` : ''},

Eine neue Rechnung wurde für Ihr Elizon Hosting-Konto erstellt.

Rechnungsdetails:
- Rechnungsnummer: ${data.invoiceNumber}
- Betrag: $${data.amount.toFixed(2)}
- Fälligkeitsdatum: ${data.dueDate}

Bitte loggen Sie sich in Ihr Konto ein, um die vollständigen Rechnungsdetails anzuzeigen und die Zahlung vorzunehmen:
${process.env.NEXT_PUBLIC_APP_URL}/cp/billing

---
Elizon Hosting
Bei Fragen zu dieser Rechnung wenden Sie sich bitte an unser Abrechnungsteam.
    `.trim()
  }

  private generatePaymentReminderHtml(data: PaymentReminderEmailData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Payment Reminder</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .warning { background-color: #fef2f2; border: 1px solid #fecaca; padding: 15px; border-radius: 5px; margin: 20px 0; }
            .button { display: inline-block; padding: 12px 30px; background-color: #dc2626; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting</div>
            </div>
            <div class="content">
              <h2>Payment Reminder - Immediate Action Required</h2>
              <p>Hello${data.userName ? ` ${data.userName}` : ''},</p>
              <p>This is an urgent reminder that your invoice is now ${data.daysPastDue} day(s) overdue.</p>
              
              <div class="warning">
                <h3>⚠️ Overdue Invoice Details</h3>
                <p><strong>Rechnungsnummer:</strong> ${data.invoiceNumber}</p>
                <p><strong>Amount Due:</strong> $${data.amount.toFixed(2)}</p>
                <p><strong>Days Past Due:</strong> ${data.daysPastDue}</p>
              </div>
              
              ${data.debtCollectorWarning ? `
              <div class="warning">
                <h3>🚨 Final Notice</h3>
                <p><strong>If payment is not received within the next few days, this matter will be forwarded to our debt collection agency.</strong></p>
                <p>This may result in additional fees and could affect your credit rating.</p>
              </div>
              ` : ''}
              
              <p>Please make payment immediately to avoid service suspension or termination.</p>
              <div style="text-align: center;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/cp/billing" class="button">Pay Now</a>
              </div>
            </div>
            <div class="footer">
              <p>For immediate assistance, please contact our billing department.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generatePaymentReminderText(data: PaymentReminderEmailData): string {
    return `
Payment Reminder - Immediate Action Required

Hello${data.userName ? ` ${data.userName}` : ''},

This is an urgent reminder that your invoice is now ${data.daysPastDue} day(s) overdue.

Overdue Invoice Details:
- Rechnungsnummer: ${data.invoiceNumber}
- Amount Due: $${data.amount.toFixed(2)}
- Days Past Due: ${data.daysPastDue}

${data.debtCollectorWarning ? `
FINAL NOTICE:
If payment is not received within the next few days, this matter will be forwarded to our debt collection agency. This may result in additional fees and could affect your credit rating.
` : ''}

Please make payment immediately to avoid service suspension or termination.

Pay now: ${process.env.NEXT_PUBLIC_APP_URL}/cp/billing

For immediate assistance, please contact our billing department.

---
Elizon Hosting
    `.trim()
  }

  private generateEmailVerificationHtml(data: EmailVerificationData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verify Your Email Address</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .button { display: inline-block; padding: 12px 30px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting</div>
            </div>
            <div class="content">
              <h2>Welcome to Elizon Hosting!</h2>
              <p>Hello${data.userName ? ` ${data.userName}` : ''},</p>
              <p>Thank you for creating an account with Elizon Hosting. To complete your registration and start using our services, please verify your email address.</p>
              <p>Click the button below to verify your email address:</p>
              <div style="text-align: center;">
                <a href="${data.verificationLink}" class="button">Verify Email Address</a>
              </div>
              <p>If the button above doesn't work, you can also copy and paste the following link into your browser:</p>
              <p style="word-break: break-all; color: #666; font-size: 14px;">${data.verificationLink}</p>
              <p><strong>Note:</strong> This verification link will expire in 24 hours for security reasons.</p>
              <p>If you didn't create an account with Elizon Hosting, please ignore this email.</p>
            </div>
            <div class="footer">
              <p>Diese E-Mail wurde von Elizon Hosting gesendet. Bei Fragen wenden Sie sich bitte an unser Support-Team.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generateEmailVerificationText(data: EmailVerificationData): string {
    return `
Welcome to Elizon Hosting!

Hello${data.userName ? ` ${data.userName}` : ''},

Thank you for creating an account with Elizon Hosting. To complete your registration and start using our services, please verify your email address.

Please click the following link to verify your email address:
${data.verificationLink}

Note: This verification link will expire in 24 hours for security reasons.

If you didn't create an account with Elizon Hosting, please ignore this email.

---
Elizon Hosting
If you have any questions, please contact our support team.
    `.trim()
  }

  private generatePaymentConfirmationHtml(data: PaymentConfirmationData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Payment Confirmed</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .success-badge { background: #10b981; color: white; padding: 10px 20px; border-radius: 25px; display: inline-block; margin: 10px 0; font-weight: bold; }
            .service-details { background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .credentials-box { background-color: #fef3c7; border: 2px solid #f59e0b; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .button { display: inline-block; padding: 12px 30px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
            .warning { color: #dc2626; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting</div>
            </div>
            <div class="content">
              <div style="text-align: center;">
                <div class="success-badge">✅ Payment Confirmed</div>
              </div>
              <h2>Your ${data.serviceName} is Ready!</h2>
              <p>Hello${data.userName ? ` ${data.userName}` : ''},</p>
              <p>Great news! We've received your payment of <strong>€${data.amount.toFixed(2)}</strong> and your VPS/service has been automatically provisioned.</p>
              
              <div class="service-details">
                <h3>Service Details</h3>
                <p><strong>Service Name:</strong> ${data.serviceName}</p>
                ${data.vmid ? `<p><strong>VM ID:</strong> ${data.vmid}</p>` : ''}
                ${data.datacenterId ? `<p><strong>Datacenter:</strong> ${data.datacenterId}</p>` : ''}
                <p><strong>Status:</strong> <span style="color: #10b981; font-weight: bold;">Active & Running</span></p>
              </div>
              
              ${data.credentials ? `
              <div class="credentials-box">
                <h3>🔑 Proxmox Access Credentials</h3>
                <p><strong>Username:</strong> ${data.credentials.username}</p>
                <p><strong>Password:</strong> ${data.credentials.password}</p>
                <p><strong>Login URL:</strong> <a href="${data.credentials.loginUrl}" target="_blank">${data.credentials.loginUrl}</a></p>
                <p class="warning">⚠️ Please save these credentials securely and change the password after your first login.</p>
              </div>
              ` : ''}
              
              <p>You can now access your VPS/service through the Proxmox management panel or via your Elizon customer portal.</p>
              
              <div style="text-align: center;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/cp/services" class="button">Access Your Services</a>
              </div>
              
              <p>If you need any assistance setting up your service, please don't hesitate to contact our support team.</p>
            </div>
            <div class="footer">
              <p>Diese E-Mail wurde von Elizon Hosting gesendet. Bei Fragen wenden Sie sich bitte an unser Support-Team.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generatePaymentConfirmationText(data: PaymentConfirmationData): string {
    return `
Payment Confirmed - Your ${data.serviceName} is Ready!

Hello${data.userName ? ` ${data.userName}` : ''},

Great news! We've received your payment of €${data.amount.toFixed(2)} and your VPS/service has been automatically provisioned.

Service Details:
- Service Name: ${data.serviceName}
${data.vmid ? `- VM ID: ${data.vmid}` : ''}
${data.datacenterId ? `- Datacenter: ${data.datacenterId}` : ''}
- Status: Active & Running

${data.credentials ? `
Proxmox Access Credentials:
- Username: ${data.credentials.username}
- Password: ${data.credentials.password}
- Login URL: ${data.credentials.loginUrl}

⚠️ Please save these credentials securely and change the password after your first login.
` : ''}

You can now access your VPS/service through the Proxmox management panel or via your Elizon customer portal:
${process.env.NEXT_PUBLIC_APP_URL}/cp/services

If you need any assistance setting up your service, please don't hesitate to contact our support team.

---
Elizon Hosting
If you have any questions, please contact our support team.
    `.trim()
  }

  private generateDedicatedServerOrderHtml(data: DedicatedServerOrderData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Order Confirmed</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .success-badge { background: #f59e0b; color: white; padding: 10px 20px; border-radius: 25px; display: inline-block; margin: 10px 0; font-weight: bold; }
            .order-details { background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .button { display: inline-block; padding: 12px 30px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
            .info-box { background-color: #dbeafe; border: 2px solid #3b82f6; padding: 20px; border-radius: 5px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting</div>
            </div>
            <div class="content">
              <div style="text-align: center;">
                <div class="success-badge">📋 Order Confirmed</div>
              </div>
              <h2>Your ${data.serviceName} Order is Being Prepared</h2>
              <p>Hello${data.userName ? ` ${data.userName}` : ''},</p>
              <p>Thank you for your payment of <strong>€${data.amount.toFixed(2)}</strong>! We've received your order for a dedicated server and our team is preparing your hardware.</p>
              
              <div class="order-details">
                <h3>Order Details</h3>
                <p><strong>Order ID:</strong> ${data.orderId}</p>
                <p><strong>Service Name:</strong> ${data.serviceName}</p>
                <p><strong>Amount Paid:</strong> €${data.amount.toFixed(2)}</p>
                <p><strong>Status:</strong> <span style="color: #f59e0b; font-weight: bold;">Pending Manual Setup</span></p>
              </div>
              
              <div class="info-box">
                <h3>🔧 What Happens Next?</h3>
                <p>Our datacenter team will manually configure your dedicated server with the exact specifications you ordered. This includes:</p>
                <ul>
                  <li>Physical server preparation and testing</li>
                  <li>Operating system installation</li>
                  <li>Network configuration and IP assignment</li>
                  <li>Security hardening and account setup</li>
                </ul>
                <p><strong>Expected Setup Time:</strong> 24-48 hours (business days)</p>
                <p>You'll receive another email with your server credentials and access details once setup is complete.</p>
              </div>
              
              <div style="text-align: center;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/cp/services" class="button">View Your Services</a>
              </div>
              
              <p>If you have any questions about your order, please don't hesitate to contact our support team.</p>
            </div>
            <div class="footer">
              <p>This email was sent from Elizon Hosting. Order ID: ${data.orderId}</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generateDedicatedServerOrderText(data: DedicatedServerOrderData): string {
    return `
Order Confirmed - Your ${data.serviceName} is Being Prepared

Hello${data.userName ? ` ${data.userName}` : ''},

Thank you for your payment of €${data.amount.toFixed(2)}! We've received your order for a dedicated server and our team is preparing your hardware.

Order Details:
- Order ID: ${data.orderId}
- Service Name: ${data.serviceName}
- Amount Paid: €${data.amount.toFixed(2)}
- Status: Pending Manual Setup

What Happens Next?
Our datacenter team will manually configure your dedicated server with the exact specifications you ordered. This includes:
- Physical server preparation and testing
- Operating system installation
- Network configuration and IP assignment
- Security hardening and account setup

Expected Setup Time: 24-48 hours (business days)

You'll receive another email with your server credentials and access details once setup is complete.

View your services: ${process.env.NEXT_PUBLIC_APP_URL}/cp/services

If you have any questions about your order, please don't hesitate to contact our support team.

---
Elizon Hosting
Order ID: ${data.orderId}
    `.trim()
  }

  private generateRefundNotificationHtml(data: RefundNotificationData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Refund Issued - Order Cancelled</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .refund-badge { background: #dc2626; color: white; padding: 10px 20px; border-radius: 25px; display: inline-block; margin: 10px 0; font-weight: bold; }
            .refund-details { background-color: #fef2f2; border: 2px solid #f87171; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .button { display: inline-block; padding: 12px 30px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting</div>
            </div>
            <div class="content">
              <div class="refund-badge">REFUND ISSUED</div>
              <h1>Order Cancelled - Refund Processed</h1>
              <p>Hello\${data.userName ? \` \${data.userName}\` : ''},</p>
              
              <p>We regret to inform you that your order for <strong>\${data.serviceName}</strong> has been cancelled and a full refund has been processed.</p>
              
              <div class="refund-details">
                <h3>Refund Details</h3>
                <p><strong>Service:</strong> \${data.serviceName}</p>
                <p><strong>Refund Betrag:</strong> €\${data.amount.toFixed(2)}</p>
                <p><strong>Reason:</strong> \${data.reason}</p>
                <p><strong>Status:</strong> Refund Processed</p>
              </div>
              
              <p>The refund will appear in your original payment method within 3-5 business days.</p>
              
              <p>We apologize for any inconvenience this may have caused. If you have any questions about this refund or would like to explore alternative server options, please don't hesitate to contact our support team.</p>
              
              <div style="text-align: center;">
                <a href="\${process.env.NEXT_PUBLIC_APP_URL}/dedicated" class="button">View Available Servers</a>
              </div>
            </div>
            <div class="footer">
              <p>This is an automated message from Elizon Hosting.</p>
              <p>If you have any questions, please contact our support team.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generateRefundNotificationText(data: RefundNotificationData): string {
    return `
Refund Issued - Your \${data.serviceName} Order Has Been Cancelled

Hello\${data.userName ? \` \${data.userName}\` : ''},

We regret to inform you that your order for \${data.serviceName} has been cancelled and a full refund has been processed.

Refund Details:
- Service: \${data.serviceName}
- Refund Betrag: €\${data.amount.toFixed(2)}
- Reason: \${data.reason}
- Status: Refund Processed

The refund will appear in your original payment method within 3-5 business days.

We apologize for any inconvenience this may have caused. If you have any questions about this refund or would like to explore alternative server options, please don't hesitate to contact our support team.

View available servers: \${process.env.NEXT_PUBLIC_APP_URL}/dedicated

---
Elizon Hosting
    `.trim()
  }

  private generateFundsConfirmationHtml(data: FundsConfirmationData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Funds Added Successfully - Elizon</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .success-badge { background: #059669; color: white; padding: 10px 20px; border-radius: 25px; display: inline-block; margin: 10px 0; font-weight: bold; }
            .funds-details { background-color: #f0f9ff; border: 2px solid #0ea5e9; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .button { display: inline-block; padding: 12px 30px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
            .warning { background-color: #fef3c7; border: 2px solid #f59e0b; padding: 15px; border-radius: 5px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting</div>
            </div>
            <div class="content">
              <div class="success-badge">FUNDS ADDED</div>
              <h1>Funds Added Successfully</h1>
              <p>Hello\${data.userName ? \` \${data.userName}\` : ''},</p>
              
              <p>Your funds have been successfully added to your Elizon account. You can now use these funds to pay invoices and purchase services.</p>
              
              <div class="funds-details">
                <h3>Transaction Details</h3>
                <p><strong>Amount Added:</strong> €\${data.amount.toFixed(2)}</p>
                <p><strong>Payment Method:</strong> \${data.paymentMethod}</p>
                <p><strong>Transaction ID:</strong> \${data.transactionId}</p>
                <p><strong>Status:</strong> Confirmed</p>
              </div>
              
              <div class="warning">
                <p><strong>Important:</strong> These funds are non-refundable and cannot be transferred to another account.</p>
              </div>
              
              <p>You can now use your account balance to pay outstanding invoices or purchase new services from your control panel.</p>
              
              <div style="text-align: center;">
                <a href="\${process.env.NEXT_PUBLIC_APP_URL}/cp" class="button">Go to Control Panel</a>
              </div>
            </div>
            <div class="footer">
              <p>This is an automated message from Elizon Hosting.</p>
              <p>If you have any questions, please contact our support team.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generateFundsConfirmationText(data: FundsConfirmationData): string {
    return `
Funds Added Successfully - Elizon

Hello\${data.userName ? \` \${data.userName}\` : ''},

Your funds have been successfully added to your Elizon account. You can now use these funds to pay invoices and purchase services.

Transaction Details:
- Amount Added: €\${data.amount.toFixed(2)}
- Payment Method: \${data.paymentMethod}
- Transaction ID: \${data.transactionId}
- Status: Confirmed

IMPORTANT: These funds are non-refundable and cannot be transferred to another account.

You can now use your account balance to pay outstanding invoices or purchase new services from your control panel.

Go to your control panel: \${process.env.NEXT_PUBLIC_APP_URL}/cp

---
Elizon Hosting
    `.trim()
  }

  private generateAdminOrderNotificationHtml(data: AdminOrderNotificationData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>New Order Requires Fulfillment</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .alert-badge { background: #dc2626; color: white; padding: 10px 20px; border-radius: 25px; display: inline-block; margin: 10px 0; font-weight: bold; }
            .order-details { background-color: #fef3c7; border: 2px solid #f59e0b; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .customer-details { background-color: #f3f4f6; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .button { display: inline-block; padding: 12px 30px; background-color: #dc2626; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting - Admin Alert</div>
            </div>
            <div class="content">
              <div style="text-align: center;">
                <div class="alert-badge">🚨 New Order Alert</div>
              </div>
              <h2>New ${data.orderType} Order Requires Fulfillment</h2>
              <p>Hello${data.adminName ? ` ${data.adminName}` : ' Admin'},</p>
              <p>A new dedicated server order has been placed and requires manual fulfillment. Please review and process this order as soon as possible.</p>
              
              <div class="order-details">
                <h3>📋 Order Information</h3>
                <p><strong>Order ID:</strong> ${data.orderId}</p>
                <p><strong>Service:</strong> ${data.serviceName}</p>
                <p><strong>Order Type:</strong> ${data.orderType}</p>
                <p><strong>Betrag:</strong> €${data.amount.toFixed(2)}</p>
                <p><strong>Status:</strong> <span style="color: #dc2626; font-weight: bold;">Pending Fulfillment</span></p>
              </div>

              <div class="customer-details">
                <h3>👤 Customer Information</h3>
                <p><strong>Name:</strong> ${data.customerName}</p>
                <p><strong>Email:</strong> ${data.customerEmail}</p>
              </div>
              
              <p><strong>Required Actions:</strong></p>
              <ul>
                <li>Assign and prepare physical server hardware</li>
                <li>Configure rack position, unit height, and network settings</li>
                <li>Set up IP address, username, and password</li>
                <li>Complete order fulfillment in admin panel</li>
                <li>Send credentials to customer</li>
              </ul>
              
              <div style="text-align: center;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/cp/admin/orders" class="button">Process Order</a>
              </div>
              
              <p><em>This order notification was automatically generated. Please do not reply to this email.</em></p>
            </div>
            <div class="footer">
              <p>Elizon Hosting Admin System - Order ID: ${data.orderId}</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generateAdminOrderNotificationText(data: AdminOrderNotificationData): string {
    return `
New ${data.orderType} Order Requires Fulfillment - Order #${data.orderId}

Hello${data.adminName ? ` ${data.adminName}` : ' Admin'},

A new dedicated server order has been placed and requires manual fulfillment. Please review and process this order as soon as possible.

Order Information:
- Order ID: ${data.orderId}
- Service: ${data.serviceName}
- Order Type: ${data.orderType}
- Betrag: €${data.amount.toFixed(2)}
- Status: Pending Fulfillment

Customer Information:
- Name: ${data.customerName}
- Email: ${data.customerEmail}

Required Actions:
- Assign and prepare physical server hardware
- Configure rack position, unit height, and network settings
- Set up IP address, username, and password
- Complete order fulfillment in admin panel
- Send credentials to customer

Process this order: ${process.env.NEXT_PUBLIC_APP_URL}/cp/admin/orders

This order notification was automatically generated. Please do not reply to this email.

---
Elizon Hosting Admin System
Order ID: ${data.orderId}
    `.trim()
  }

  private generateCancellationConfirmationHtml(data: CancellationConfirmationData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Service Cancellation Confirmed</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .cancellation-badge { background: #f59e0b; color: white; padding: 10px 20px; border-radius: 25px; display: inline-block; margin: 10px 0; font-weight: bold; }
            .important-notice { background-color: #fef2f2; border: 2px solid #ef4444; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting</div>
            </div>
            <div class="content">
              <div style="text-align: center;">
                <div class="cancellation-badge">📅 Cancellation Confirmed</div>
              </div>
              <h2>Your ${data.serviceType} Cancellation is Confirmed</h2>
              <p>Hello${data.userName ? ` ${data.userName}` : ''},</p>
              <p>This email confirms that your ${data.serviceType} "${data.serviceName}" has been scheduled for cancellation.</p>
              
              ${data.serviceType === 'Dedicated Server' ? `
              <div class="important-notice">
                <h3>📋 Important Information for Dedicated Servers</h3>
                <p><strong>Your service will remain active until ${data.cancellationDate}</strong></p>
                <p>Dedicated servers are on perpetual subscriptions that renew every 30 days. Your cancellation ensures that no further billing will occur after the current period.</p>
                <p><strong>Reminder:</strong> For future reference, dedicated servers must be cancelled at least 7 days before the renewal date.</p>
              </div>
              ` : `
              <div class="important-notice">
                <h3>📋 Service Information</h3>
                <p><strong>Your service will remain active until ${data.cancellationDate}</strong></p>
                <p>You will continue to have access to your VPS until the end of your current billing period.</p>
              </div>
              `}
              
              <p>If you have any questions about this cancellation or need to make changes, please contact our support team immediately.</p>
            </div>
            <div class="footer">
              <p>This email was sent from Elizon Hosting. If you did not request this cancellation, please contact our support team immediately.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generateCancellationConfirmationText(data: CancellationConfirmationData): string {
    return `
Service Cancellation Confirmed

Hello${data.userName ? ` ${data.userName}` : ''},

This email confirms that your ${data.serviceType} "${data.serviceName}" has been scheduled for cancellation.

Service Information:
- Your service will remain active until ${data.cancellationDate}
${data.serviceType === 'Dedicated Server' ? `
- Dedicated servers are on perpetual subscriptions that renew every 30 days
- Your cancellation ensures no further billing will occur after the current period
- Reminder: Dedicated servers must be cancelled at least 7 days before renewal
` : `
- You will continue to have access to your VPS until the end of your billing period
`}

If you have any questions about this cancellation or need to make changes, please contact our support team immediately.

---
Elizon Hosting
If you did not request this cancellation, please contact our support team immediately.
    `.trim()
  }

  private generateDeletionConfirmationHtml(data: DeletionConfirmationData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Data Deletion Confirmed</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .deletion-badge { background: #10b981; color: white; padding: 10px 20px; border-radius: 25px; display: inline-block; margin: 10px 0; font-weight: bold; }
            .legal-notice { background-color: #fef3c7; border: 2px solid #f59e0b; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting</div>
            </div>
            <div class="content">
              <div style="text-align: center;">
                <div class="deletion-badge">✅ Data Deletion Confirmed</div>
              </div>
              <h2>Your Data Has Been Permanently Deleted</h2>
              <p>Hello${data.userName ? ` ${data.userName}` : ''},</p>
              <p>This email confirms that your dedicated server "${data.serviceName}" and all associated data has been permanently deleted from our systems on ${data.deletionDate}.</p>
              
              <div class="legal-notice">
                <h3>⚖️ Legal Confirmation</h3>
                <p>${data.legalNotice}</p>
              </div>
              
              <h3>What Was Deleted:</h3>
              <ul>
                <li>All server files and data</li>
                <li>Configuration and backup files</li>
                <li>Access logs and system information</li>
                <li>User accounts and authentication data</li>
                <li>Network configurations and IP assignments</li>
              </ul>
              
              <p><strong>Important:</strong> This deletion is permanent and irreversible. No data can be recovered after this point.</p>
              
              <p>If you have any questions about this deletion or need assistance with new services, please contact our support team.</p>
              
              <p>Thank you for choosing Elizon Hosting.</p>
            </div>
            <div class="footer">
              <p>This is a legal confirmation of data deletion. Please retain this email for your records.</p>
              <p>Elizon Hosting - Data deleted on ${data.deletionDate}</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generateDeletionConfirmationText(data: DeletionConfirmationData): string {
    return `
Data Deletion Confirmed - ${data.serviceName}

Hello${data.userName ? ` ${data.userName}` : ''},

This email confirms that your dedicated server "${data.serviceName}" and all associated data has been permanently deleted from our systems on ${data.deletionDate}.

Legal Confirmation:
${data.legalNotice}

What Was Deleted:
- All server files and data
- Configuration and backup files
- Access logs and system information
- User accounts and authentication data
- Network configurations and IP assignments

Important: This deletion is permanent and irreversible. No data can be recovered after this point.

If you have any questions about this deletion or need assistance with new services, please contact our support team.

Thank you for choosing Elizon Hosting.

---
This is a legal confirmation of data deletion. Please retain this email for your records.
Elizon Hosting - Data deleted on ${data.deletionDate}
    `.trim()
  }

  private generateDedicatedServerFulfillmentHtml(data: DedicatedServerFulfillmentData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Your Dedicated Server is Ready</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .success-badge { background: #10b981; color: white; padding: 10px 20px; border-radius: 25px; display: inline-block; margin: 10px 0; font-weight: bold; }
            .server-details { background-color: #fef3c7; border: 2px solid #f59e0b; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .credentials-box { background-color: #dbeafe; border: 2px solid #3b82f6; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .physical-info { background-color: #f3f4f6; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .button { display: inline-block; padding: 12px 30px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
            .warning { color: #dc2626; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting</div>
            </div>
            <div class="content">
              <div style="text-align: center;">
                <div class="success-badge">🎉 Server Ready!</div>
              </div>
              <h2>Your Dedicated Server is Ready!</h2>
              <p>Hello${data.customerName ? ` ${data.customerName}` : ''},</p>
              <p>Great news! Your dedicated server "${data.serviceName}" has been fully configured and is now ready for use.</p>
              
              <div class="physical-info">
                <h3>🏢 Physical Server Information</h3>
                <p><strong>Rack Number:</strong> ${data.rackNumber}</p>
                <p><strong>Unit Position:</strong> ${data.unitPosition}</p>
                <p><strong>Unit Height:</strong> ${data.unitHeight}</p>
              </div>

              <div class="credentials-box">
                <h3>🔑 Server Access Credentials</h3>
                <p><strong>IP Address:</strong> ${data.ipAddress}</p>
                <p><strong>Username:</strong> ${data.serverUsername}</p>
                <p><strong>Password:</strong> ${data.serverPassword}</p>
                <p class="warning">⚠️ Please save these credentials securely and change the password after your first login.</p>
              </div>
              
              ${data.notes ? `
              <div class="server-details">
                <h3>📝 Additional Information</h3>
                <p>${data.notes}</p>
              </div>
              ` : ''}
              
              <h3>🚀 Getting Started</h3>
              <ol>
                <li>Connect to your server using SSH: <code>ssh ${data.serverUsername}@${data.ipAddress}</code></li>
                <li>Use the provided password for authentication</li>
                <li>Change your password immediately after first login</li>
                <li>Configure your server according to your requirements</li>
              </ol>
              
              <div style="text-align: center;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/cp/services" class="button">Manage Your Services</a>
              </div>
              
              <p>If you need any assistance with your server setup or have any questions, please don't hesitate to contact our support team.</p>
              <p>Welcome to your new dedicated server!</p>
            </div>
            <div class="footer">
              <p>This email contains sensitive server credentials. Please store it securely.</p>
              <p>Elizon Hosting - Your server is located at rack ${data.rackNumber}, units ${data.unitPosition}</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generateDedicatedServerFulfillmentText(data: DedicatedServerFulfillmentData): string {
    return `
Your Dedicated Server is Ready! - ${data.serviceName}

Hello${data.customerName ? ` ${data.customerName}` : ''},

Great news! Your dedicated server "${data.serviceName}" has been fully configured and is now ready for use.

Physical Server Information:
- Rack Number: ${data.rackNumber}
- Unit Position: ${data.unitPosition}
- Unit Height: ${data.unitHeight}

Server Access Credentials:
- IP Address: ${data.ipAddress}
- Username: ${data.serverUsername}
- Password: ${data.serverPassword}

⚠️ Please save these credentials securely and change the password after your first login.

${data.notes ? `
Additional Information:
${data.notes}
` : ''}

Getting Started:
1. Connect to your server using SSH: ssh ${data.serverUsername}@${data.ipAddress}
2. Use the provided password for authentication
3. Change your password immediately after first login
4. Configure your server according to your requirements

Manage your services: ${process.env.NEXT_PUBLIC_APP_URL}/cp/services

If you need any assistance with your server setup or have any questions, please don't hesitate to contact our support team.

Welcome to your new dedicated server!

---
This email contains sensitive server credentials. Please store it securely.
Elizon Hosting - Your server is located at rack ${data.rackNumber}, units ${data.unitPosition}
    `.trim()
  }

  private generateAdminDeletionRequestNotificationHtml(data: AdminDeletionRequestNotificationData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>New Deletion Request</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .content { margin-bottom: 30px; }
            .alert-badge { background: #dc2626; color: white; padding: 10px 20px; border-radius: 25px; display: inline-block; margin: 10px 0; font-weight: bold; }
            .request-details { background-color: #fef3c7; border: 2px solid #f59e0b; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .customer-details { background-color: #f3f4f6; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .button { display: inline-block; padding: 12px 30px; background-color: #dc2626; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Elizon Hosting - Admin Alert</div>
            </div>
            <div class="content">
              <div style="text-align: center;">
                <div class="alert-badge">🗑️ Deletion Request</div>
              </div>
              <h2>New Service Deletion Request</h2>
              <p>Hello${data.adminName ? ` ${data.adminName}` : ' Admin'},</p>
              <p>A customer has requested deletion of their service. This request requires admin approval before proceeding with data deletion.</p>
              
              <div class="request-details">
                <h3>🗂️ Request Information</h3>
                <p><strong>Request ID:</strong> ${data.requestId}</p>
                <p><strong>Service:</strong> ${data.serviceName}</p>
                <p><strong>Service Type:</strong> ${data.serviceType}</p>
                <p><strong>Status:</strong> <span style="color: #dc2626; font-weight: bold;">Pending Admin Approval</span></p>
              </div>

              <div class="customer-details">
                <h3>👤 Customer Information</h3>
                <p><strong>Name:</strong> ${data.customerName}</p>
                <p><strong>Email:</strong> ${data.customerEmail}</p>
              </div>
              
              <p><strong>Required Actions:</strong></p>
              <ul>
                <li>Review the deletion request and customer information</li>
                <li>Verify the service details and data scope</li>
                <li>Approve or reject the deletion request</li>
                <li>If approved, ensure proper data backup (if needed)</li>
                <li>Complete deletion process and send legal confirmation</li>
              </ul>
              
              <div style="text-align: center;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/cp/admin/deletion-requests" class="button">Review Request</a>
              </div>
              
              <div style="background-color: #fef2f2; border: 2px solid #dc2626; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <p style="color: #dc2626; font-weight: bold; margin: 0;">⚠️ Important:</p>
                <p style="margin: 5px 0 0 0; font-size: 14px;">Approval of this request will authorize permanent deletion of all customer data. This action cannot be undone.</p>
              </div>
              
              <p><em>This deletion request notification was automatically generated. Please do not reply to this email.</em></p>
            </div>
            <div class="footer">
              <p>Elizon Hosting Admin System - Request ID: ${data.requestId}</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  private generateAdminDeletionRequestNotificationText(data: AdminDeletionRequestNotificationData): string {
    return `
New Service Deletion Request - ${data.serviceName}

Hello${data.adminName ? ` ${data.adminName}` : ' Admin'},

A customer has requested deletion of their service. This request requires admin approval before proceeding with data deletion.

Request Information:
- Request ID: ${data.requestId}
- Service: ${data.serviceName}
- Service Type: ${data.serviceType}
- Status: Pending Admin Approval

Customer Information:
- Name: ${data.customerName}
- Email: ${data.customerEmail}

Required Actions:
- Review the deletion request and customer information
- Verify the service details and data scope
- Approve or reject the deletion request
- If approved, ensure proper data backup (if needed)
- Complete deletion process and send legal confirmation

Review this request: ${process.env.NEXT_PUBLIC_APP_URL}/cp/admin/deletion-requests

⚠️ Important: Approval of this request will authorize permanent deletion of all customer data. This action cannot be undone.

This deletion request notification was automatically generated. Please do not reply to this email.

---
Elizon Hosting Admin System
Request ID: ${data.requestId}
    `.trim()
  }
}

// Export a singleton instance
export const emailService = new EmailService()

// Export types for use in other modules
export type { 
  EmailOptions, 
  PasswordResetEmailData, 
  InvoiceEmailData, 
  EmailVerificationData, 
  PaymentConfirmationData,
  DedicatedServerOrderData,
  AdminOrderNotificationData,
  DeletionConfirmationData,
  DedicatedServerFulfillmentData,
  AdminDeletionRequestNotificationData
}