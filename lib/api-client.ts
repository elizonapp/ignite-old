/**
 * Centralized API client for making authenticated requests to the backend
 */

export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  status: number;
}

export class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const url = `${this.baseUrl}/api${endpoint}`;
      const response = await fetch(url, {
        credentials: 'include', // Include cookies for session management
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      const data = await response.json();
      
      return {
        data: response.ok ? data : undefined,
        error: response.ok ? undefined : data.error || 'Anfrage fehlgeschlagen',
        status: response.status,
      };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Netzwerkfehler',
        status: 0,
      };
    }
  }

  // Authentication
  async login(email: string, password: string, twoFactorCode?: string) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, twoFactorCode }),
    });
  }

  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async logout() {
    return this.request('/auth/logout', {
      method: 'POST',
    });
  }

  // User Profile
  async getProfile(): Promise<ApiResponse<{ user: User }>> {
    return this.request('/account/profile');
  }

  async updateProfile(data: any) {
    return this.request('/account/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Transactions
  async getTransactions() {
    return this.request('/account/transactions');
  }

  async addFunds(amount: number, description: string) {
    return this.request('/account/transactions', {
      method: 'POST',
      body: JSON.stringify({ amount, description }),
    });
  }

  // Services
  async getServices(): Promise<ApiResponse<{ services: Service[] }>> {
    return this.request('/services');
  }

  async createService(data: {
    productId: string;
    name: string;
    configuration?: any;
  }) {
    return this.request('/services', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getService(id: string): Promise<ApiResponse<Service>> {
    return this.request(`/services/${id}`);
  }

  async updateService(id: string, data: any): Promise<ApiResponse<Service>> {
    return this.request(`/services/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getProducts() {
    return this.request('/services/products');
  }

  // Invoices
  async getInvoices(): Promise<ApiResponse<{ invoices: Invoice[] }>> {
    return this.request('/invoices');
  }

  async createInvoice(data: {
    amount: number;
    description: string;
    items?: any[];
    dueDate?: Date;
  }) {
    return this.request('/invoices', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getInvoicePdf(id: string) {
    // For PDF downloads, we need to handle blob response differently
    try {
      const response = await fetch(`${this.baseUrl}/api/invoices/${id}/pdf`, {
        credentials: 'include',
      });
      
      if (response.ok) {
        return { data: await response.blob(), status: response.status };
      } else {
        const error = await response.json();
        return { error: error.error || 'Failed to download PDF', status: response.status };
      }
    } catch (error) {
      return { error: 'Netzwerkfehler', status: 0 };
    }
  }

  // Support Tickets
  async getTickets(): Promise<ApiResponse<{ tickets: Ticket[] }>> {
    return this.request('/support/tickets');
  }

  async createTicket(data: {
    title: string;
    description: string;
    priority?: string;
    category?: string;
  }) {
    return this.request('/support/tickets', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getTicket(id: string): Promise<ApiResponse<{ ticket: any }>> {
    return this.request(`/support/tickets/${id}`);
  }

  async updateTicket(id: string, data: {
    status?: string;
    priority?: string;
    assignedTo?: string;
  }): Promise<ApiResponse<{ ticket: any }>> {
    return this.request(`/support/tickets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async assignTicket(id: string, assignedTo: string): Promise<ApiResponse<{ ticket: any }>> {
    return this.request(`/support/tickets/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ assignedTo }),
    });
  }

  async getTicketComments(id: string) {
    return this.request(`/support/tickets/${id}/comments`);
  }

  async addTicketComment(id: string, content: string) {
    return this.request(`/support/tickets/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  // Upload file attachment for ticket
  async uploadTicketAttachment(ticketId: string, file: File) {
    const formData = new FormData();
    formData.append('ticketId', ticketId);
    formData.append('file', file);

    try {
      const url = `${this.baseUrl}/api/support/tickets/attachments`;
      const response = await fetch(url, {
        method: 'POST',
        credentials: 'include', // Include cookies for session management
        body: formData
      });

      const data = await response.json();
      
      return {
        data: response.ok ? data : undefined,
        error: response.ok ? undefined : data.error || 'Anfrage fehlgeschlagen',
        status: response.status,
      };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Netzwerkfehler',
        status: 0,
      };
    }
  }

  // Get support staff (admin/support users only)
  async getSupportStaff(): Promise<ApiResponse<{ users: User[] }>> {
    return this.request('/admin/users?role=SUPPORT,ADMIN');
  }

  // Calculator
  async calculatePricing(data: {
    type: 'VPS' | 'DEDICATED';
    cpuFamily: string;
    ram: number;
    cpu: number;
    storage: number;
  }) {
    return this.request('/calculator', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // 2FA
  async enable2FA() {
    return this.request('/account/2fa/enable', {
      method: 'POST',
    });
  }

  async verify2FA(token: string) {
    return this.request('/account/2fa/verify', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  }

  async disable2FA() {
    return this.request('/account/2fa/disable', {
      method: 'POST',
    });
  }

  // User Statistics
  async getUserStatistics() {
    return this.request<{ statistics: any }>('/account/statistics');
  }
}

// Create a singleton instance
export const apiClient = new ApiClient();

// Export types for components to use
export interface Service {
  id: string;
  userId: string;
  productId: string;
  name: string;
  type: 'VPS' | 'DEDICATED' | 'DOMAIN' | 'SSL';
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED';
  configuration: string;
  autoRenew: boolean;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Invoice {
  id: string;
  userId: string;
  number: string;
  amount: number;
  status: 'UNPAID' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  dueDate: string;
  paidAt?: string;
  description: string;
  items: string;
  createdAt: string;
  updatedAt: string;
}

export interface Ticket {
  id: string;
  userId: string;
  assignedTo?: string;
  title: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  category?: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  user?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
  assignee?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
}

export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: 'USER' | 'ADMIN' | 'SUPPORT';
  balance: number;
  isActive: boolean;
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}