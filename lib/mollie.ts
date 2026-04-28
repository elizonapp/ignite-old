import { createMollieClient, PaymentStatus } from '@mollie/api-client'

export interface MolliePaymentRequest {
  amount: {
    value: string
    currency: string
  }
  description: string
  redirectUrl: string
  webhookUrl: string
  metadata?: Record<string, any>
  locale?: string
  method?: string[]
  customerId?: string
  billingEmail?: string
  billingAddress?: {
    streetAndNumber: string
    city: string
    postalCode: string
    country: string
  }
}

export interface MolliePaymentResponse {
  id: string
  status: PaymentStatus
  amount: {
    value: string
    currency: string
  }
  description: string
  redirectUrl: string
  webhookUrl: string
  metadata?: Record<string, any>
  _links: {
    checkout: {
      href: string
      type: string
    }
    self: {
      href: string
      type: string
    }
  }
}

export class MollieService {
  private client: any
  private apiKey: string

  constructor() {
    this.apiKey = process.env.MOLLIE_API_KEY || ''
    if (!this.apiKey) {
      throw new Error('MOLLIE_API_KEY environment variable is required')
    }
    this.client = createMollieClient({ apiKey: this.apiKey })
  }

  /**
   * Create a new payment
   */
  async createPayment(paymentData: MolliePaymentRequest): Promise<MolliePaymentResponse> {
    try {
      const payment = await this.client.payments.create({
        amount: paymentData.amount,
        description: paymentData.description,
        redirectUrl: paymentData.redirectUrl,
        webhookUrl: paymentData.webhookUrl,
        metadata: paymentData.metadata || {},
        locale: paymentData.locale || 'de_DE',
        method: paymentData.method || ['applepay', 'banktransfer', 'billie', 'creditcard', 'directdebit', 'klarnapaynow', 'klarnapaylater', 'paybybank', 'paypal', 'paysafecard', 'riverty', 'trustly'],
        ...(paymentData.customerId && { customerId: paymentData.customerId }),
        ...(paymentData.billingEmail && { billingEmail: paymentData.billingEmail }),
        ...(paymentData.billingAddress && { billingAddress: paymentData.billingAddress })
      })

      return payment as MolliePaymentResponse
    } catch (error) {
      console.error('Mollie payment creation failed:', error)
      throw new Error(`Failed to create Mollie payment: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Get payment details by ID
   */
  async getPayment(paymentId: string): Promise<MolliePaymentResponse> {
    try {
      const payment = await this.client.payments.get(paymentId)
      return payment as MolliePaymentResponse
    } catch (error) {
      console.error('Failed to get Mollie payment:', error)
      throw new Error(`Failed to get Mollie payment: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Update payment details
   */
  async updatePayment(paymentId: string, updateData: Partial<MolliePaymentRequest>): Promise<MolliePaymentResponse> {
    try {
      const payment = await this.client.payments.update(paymentId, updateData)
      return payment as MolliePaymentResponse
    } catch (error) {
      console.error('Failed to update Mollie payment:', error)
      throw new Error(`Failed to update Mollie payment: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Cancel a payment
   */
  async cancelPayment(paymentId: string): Promise<MolliePaymentResponse> {
    try {
      const payment = await this.client.payments.cancel(paymentId)
      return payment as MolliePaymentResponse
    } catch (error) {
      console.error('Failed to cancel Mollie payment:', error)
      throw new Error(`Failed to cancel Mollie payment: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * List payments with optional filters
   */
  async listPayments(options?: {
    limit?: number
    from?: string
    profileId?: string
    testmode?: boolean
  }) {
    try {
      const payments = await this.client.payments.list(options)
      return payments
    } catch (error) {
      console.error('Failed to list Mollie payments:', error)
      throw new Error(`Failed to list Mollie payments: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Verify webhook signature (if using webhook signature verification)
   */
  verifyWebhookSignature(body: string, signature: string): boolean {
    // Note: Mollie doesn't provide webhook signature verification in the same way as Stripe
    // You would need to implement your own verification logic if needed
    // For now, we'll trust the webhook URL is secure
    return true
  }

  /**
   * Get available payment methods for a specific amount and currency
   */
  async getAvailableMethods(amount: { value: string; currency: string }, locale?: string) {
    try {
      const methods = await this.client.methods.list({
        amount: amount,
        locale: locale || 'de_DE'
      })
      return methods
    } catch (error) {
      console.error('Failed to get available Mollie methods:', error)
      throw new Error(`Failed to get available Mollie methods: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Create a customer
   */
  async createCustomer(customerData: {
    name: string
    email: string
    locale?: string
    metadata?: Record<string, any>
  }) {
    try {
      const customer = await this.client.customers.create(customerData)
      return customer
    } catch (error) {
      console.error('Failed to create Mollie customer:', error)
      throw new Error(`Failed to create Mollie customer: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Get customer by ID
   */
  async getCustomer(customerId: string) {
    try {
      const customer = await this.client.customers.get(customerId)
      return customer
    } catch (error) {
      console.error('Failed to get Mollie customer:', error)
      throw new Error(`Failed to get Mollie customer: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }
}

// Export singleton instance
export const mollieService = new MollieService()
