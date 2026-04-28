/**
 * SevDesk API Integration
 * This service handles invoice generation and PDF creation through SevDesk API
 */

interface SevDeskInvoiceItem {
  name: string;
  quantity: number;
  price: number;
  unity: string;
  taxRate: number;
}

interface SevDeskInvoice {
  invoiceNumber?: string;
  contact: {
    id: number;
  };
  invoiceDate: string;
  header?: string;
  headText?: string;
  footText?: string;
  timeToPay?: number;
  discountTime?: number;
  discount?: number;
  addressName?: string;
  addressStreet?: string;
  addressZip?: string;
  addressCity?: string;
  addressCountry?: string;
  status?: number;
  smallSettlement?: number;
  contactPerson?: {
    id: number;
  };
  taxRate?: number;
  taxText?: string;
  dunningLevel?: number;
  taxType?: string;
  invoiceType?: string;
  currency?: string;
  showNet?: number;
  enshrined?: number;
}

interface SevDeskClient {
  apiUrl: string;
  apiToken: string;
}

export class SevDeskService {
  private client: SevDeskClient;

  constructor() {
    this.client = {
      apiUrl: process.env.SEVDESK_API_URL || 'https://my.sevdesk.de/api/v2',
      apiToken: process.env.SEVDESK_API_TOKEN || ''
    };

    if (!this.client.apiToken) {
      console.warn('SevDesk API token not configured. Using fallback PDF generation.');
    }
  }

  /**
   * Check if SevDesk integration is available
   */
  isConfigured(): boolean {
    return !!this.client.apiToken;
  }

  /**
   * Test SevDesk connection and API token validity
   */
  async testConnection(): Promise<{ success: boolean; error?: string }> {
    if (!this.isConfigured()) {
      return { success: false, error: 'SevDesk API token not configured' }
    }

    try {
      const response = await fetch(`${this.client.apiUrl}/Tag?limit=1`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.client.apiToken}`
        }
      })

      if (!response.ok) {
        return { 
          success: false, 
          error: `SevDesk API error: ${response.status} ${response.statusText}` 
        }
      }

      return { success: true }
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown connection error' 
      }
    }
  }

  /**
   * Create a SevDesk invoice
   */
  async createInvoice(invoiceData: any, userData?: any): Promise<any> {
    if (!this.isConfigured()) {
      throw new Error('SevDesk API not configured');
    }

    // Get or create contact for the user
    let contactId: number;
    if (!userData) {
      throw new Error('Benutzerdaten fehlen für SevDesk-Kontakt');
    }
    try {
      contactId = await this.getOrCreateContact(userData);
    } catch (contactError) {
      throw new Error('Konnte SevDesk-Kontakt nicht erstellen/abrufen');
    }

    const sevdeskInvoice: SevDeskInvoice = {
      invoiceNumber: invoiceData.number,
      contact: {
        id: contactId
      },
      invoiceDate: new Date().toISOString().split('T')[0],
      header: `Invoice ${invoiceData.number}`,
      headText: invoiceData.description,
      footText: 'Thank you for your business!',
      timeToPay: 30,
      status: invoiceData.status === 'PAID' ? 1000 : 100,
      currency: 'EUR',
      showNet: 0,
      invoiceType: 'RE',
      taxType: 'default'
    };

    try {
      const response = await fetch(`${this.client.apiUrl}/Invoice`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.client.apiToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(sevdeskInvoice)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`SevDesk API v2 error: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const result = await response.json();
      return result.objects?.[0] || result.data?.[0] || result;
    } catch (error) {
      console.error('Error creating SevDesk invoice:', error);
      throw error;
    }
  }

  /**
   * Add invoice items to SevDesk invoice
   */
  async addInvoiceItems(invoiceId: number, items: any[]): Promise<void> {
    if (!this.isConfigured()) {
      throw new Error('SevDesk API not configured');
    }

    const parsedItems = this.parseInvoiceItems(items);

    for (const item of parsedItems) {
      const sevdeskItem = {
        invoice: {
          id: invoiceId,
          objectName: 'Invoice'
        },
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        unity: {
          id: 1,
          objectName: 'Unity'
        },
        taxRate: item.taxRate || 19
      };

      try {
        const response = await fetch(`${this.client.apiUrl}/InvoicePos`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.client.apiToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(sevdeskItem)
        });

        if (!response.ok) {
          console.error(`Failed to add invoice item: ${response.status} ${response.statusText}`);
        }
      } catch (error) {
        console.error('Error adding invoice item:', error);
      }
    }
  }

  /**
   * Generate PDF for an invoice
   */
  async generateInvoicePDF(invoiceId: number): Promise<Buffer> {
    if (!this.isConfigured()) {
      throw new Error('SevDesk API not configured');
    }

    try {
      const response = await fetch(`${this.client.apiUrl}/Invoice/${invoiceId}/getPdf`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.client.apiToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`SevDesk PDF generation error: ${response.status} ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (error) {
      console.error('Error generating SevDesk PDF:', error);
      throw error;
    }
  }

  /**
   * Create invoice and generate PDF in one step
   */
  async createInvoiceAndGeneratePDF(invoiceData: any, userData?: any): Promise<Buffer> {
    try {
      // Create invoice in SevDesk
      const sevdeskInvoice = await this.createInvoice(invoiceData, userData);
      
      // Parse and add items if they exist
      if (invoiceData.items) {
        const items = typeof invoiceData.items === 'string' 
          ? JSON.parse(invoiceData.items) 
          : invoiceData.items;
        
        if (Array.isArray(items) && items.length > 0) {
          await this.addInvoiceItems(sevdeskInvoice.id, items);
        }
      }

      // Generate PDF
      const pdfBuffer = await this.generateInvoicePDF(sevdeskInvoice.id);
      
      return pdfBuffer;
    } catch (error) {
      console.error('Error in SevDesk invoice and PDF generation:', error);
      throw error;
    }
  }

  /**
   * Parse invoice items from different formats
   */
  private parseInvoiceItems(items: any): SevDeskInvoiceItem[] {
    if (!items) return [];
    
    let parsedItems: any[] = [];
    
    if (typeof items === 'string') {
      try {
        parsedItems = JSON.parse(items);
      } catch {
        return [];
      }
    } else if (Array.isArray(items)) {
      parsedItems = items;
    }

    return parsedItems.map(item => ({
      name: item.description || item.name || 'Service',
      quantity: item.quantity || 1,
      price: item.unitPrice || item.price || 0,
      unity: 'Stk',
      taxRate: item.taxRate || 19
    }));
  }

  /**
   * Get or create a contact in SevDesk for a user
   * This is a simplified version - in production you'd want to store the SevDesk contact ID
   */
  async getOrCreateContact(userData: any): Promise<number> {
    if (!this.isConfigured()) {
      return 1; // Default contact ID
    }

    try {
      // First, try to find existing contact by email
      const searchResponse = await fetch(
        `${this.client.apiUrl}/Contact?email=${encodeURIComponent(userData.email)}`,
        {
          headers: {
            'Authorization': `Bearer ${this.client.apiToken}`
          }
        }
      );

      if (searchResponse.ok) {
        const searchResult = await searchResponse.json();
        if (searchResult.objects && searchResult.objects.length > 0) {
          return searchResult.objects[0].id;
        } else if (searchResult.data && searchResult.data.length > 0) {
          return searchResult.data[0].id;
        }
      }

      // Create new contact if not found
      const contactData = {
        name: userData.name || userData.firstName || userData.username || userData.email,
        customerNumber: userData.id,
        email: userData.email,
        category: {
          id: 3,
          objectName: 'Category'
        }
      };

      const createResponse = await fetch(`${this.client.apiUrl}/Contact`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.client.apiToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(contactData)
      });

      if (createResponse.ok) {
        const createResult = await createResponse.json();
        const contactId = createResult.objects?.[0]?.id || createResult.data?.[0]?.id;
        if (!contactId) {
          throw new Error('SevDesk-Kontakt-ID konnte nicht ermittelt werden');
        }
        return contactId;
      }

      throw new Error('Konnte SevDesk-Kontakt nicht erstellen');
    } catch (error) {
      console.error('Error managing SevDesk contact:', error);
      throw error;
    }
  }

  /**
   * Download an existing invoice from SevDesk
   */
  async downloadInvoice(sevdeskInvoiceId: number): Promise<Buffer> {
    if (!this.isConfigured()) {
      throw new Error('SevDesk API not configured');
    }

    try {
      return await this.generateInvoicePDF(sevdeskInvoiceId);
    } catch (error) {
      console.error('Error downloading SevDesk invoice:', error);
      throw error;
    }
  }

  /**
   * Get SevDesk invoice details
   */
  async getInvoiceDetails(sevdeskInvoiceId: number): Promise<any> {
    if (!this.isConfigured()) {
      throw new Error('SevDesk API not configured');
    }

    try {
      const response = await fetch(`${this.client.apiUrl}/Invoice/${sevdeskInvoiceId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.client.apiToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`SevDesk API error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      return result.objects?.[0] || result.data?.[0] || result;
    } catch (error) {
      console.error('Error getting SevDesk invoice details:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const sevdeskService = new SevDeskService();