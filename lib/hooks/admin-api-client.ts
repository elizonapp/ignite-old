/**
 * Admin API client for making authenticated admin requests to the backend
 */

export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  status: number;
}

export interface AdminService {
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
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    username?: string;
  };
  product: {
    id: string;
    name: string;
    type: 'VPS' | 'DEDICATED' | 'ADDON';
    category: string;
    basePrice: number;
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

export class AdminApiClient {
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
      
      // Get CSRF token from cookie
      const getCSRFToken = () => {
        const cookies = document.cookie.split(';');
        for (const cookie of cookies) {
          const [name, value] = cookie.trim().split('=');
          if (name === 'csrf-token') {
            return decodeURIComponent(value);
          }
        }
        return null;
      };

      const csrfToken = getCSRFToken();
      
      const response = await fetch(url, {
        credentials: 'include', // Include cookies for session management
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken && { 'x-csrf-token': csrfToken }),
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

  // Admin APIs (require admin role)
  async getUsers() {
    return this.request('/admin/users');
  }

  async getUser(id: string) {
    return this.request<{ user: any }>(`/admin/users/${id}`);
  }

  async updateUser(data: any) {
    return this.request('/admin/users', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async updateUserById(id: string, data: any) {
    return this.request(`/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteUser(id: string) {
    return this.request(`/admin/users/${id}`, {
      method: 'DELETE',
    });
  }

  async getAdminProducts() {
    return this.request('/admin/products');
  }

  async createProduct(data: any) {
    return this.request('/admin/products', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateProduct(data: any) {
    return this.request('/admin/products', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async put(endpoint: string, data: any) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async get<T = any>(endpoint: string) {
    return this.request<T>(endpoint, {
      method: 'GET',
    });
  }

  async patch(endpoint: string, data: any) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async getStatistics() {
    return this.request<{ statistics: any }>('/admin/statistics');
  }

  async getPricing() {
    return this.request('/admin/pricing');
  }

  async updatePricing(data: any) {
    return this.request('/admin/pricing', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async seedDatabase() {
    return this.request('/admin/seed', {
      method: 'POST',
    });
  }

  // Admin Services Management
  async getAdminServices(): Promise<ApiResponse<{ services: AdminService[] }>> {
    return this.request('/admin/services');
  }

  async performServiceAction(serviceId: string, action: 'start' | 'stop' | 'restart' | 'sync'): Promise<ApiResponse<{ service: AdminService }>> {
    return this.request(`/admin/services/${serviceId}/actions`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
  }

  // Get support staff for ticket assignment
  async getSupportStaff(): Promise<ApiResponse<{ users: User[] }>> {
    return this.request('/admin/users?role=SUPPORT,ADMIN');
  }

  // Admin Service Details
  async getServiceDetails(serviceId: string): Promise<ApiResponse<{ service: any }>> {
    return this.request(`/admin/services/${serviceId}`);
  }

  // Admin Invoice Management
  async getAdminInvoices(params?: { status?: string; userId?: string; limit?: number; offset?: number }): Promise<ApiResponse<{ invoices: any[], totalCount: number }>> {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append('status', params.status);
    if (params?.userId) searchParams.append('userId', params.userId);
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.offset) searchParams.append('offset', params.offset.toString());
    
    const query = searchParams.toString();
    return this.request(`/admin/invoices${query ? `?${query}` : ''}`);
  }

  async createAdminInvoice(data: {
    userId: string;
    amount: number;
    description: string;
    items?: any[];
    dueDate?: string;
    type?: 'CUSTOM' | 'VPS' | 'DEDICATED';
    serviceId?: string;
    billingConfiguration?: any;
  }): Promise<ApiResponse<{ invoice: any }>> {
    return this.request('/admin/invoices', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Search API
  async search(query: string, type: 'all' | 'users' | 'services' | 'invoices' = 'all', adminOnly: boolean = false, limit: number = 10): Promise<ApiResponse<{
    users: any[];
    services: any[];
    invoices: any[];
    total: number;
  }>> {
    const searchParams = new URLSearchParams({
      q: query,
      type,
      adminOnly: adminOnly.toString(),
      limit: limit.toString()
    });
    
    return this.request(`/search?${searchParams.toString()}`);
  }

  // Admin Support Ticket Management
  async getAdminTickets(params?: { 
    status?: string; 
    priority?: string; 
    assignedTo?: string; 
    userId?: string;
    limit?: number; 
    offset?: number 
  }): Promise<ApiResponse<{ tickets: any[], totalCount: number }>> {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append('status', params.status);
    if (params?.priority) searchParams.append('priority', params.priority);
    if (params?.assignedTo) searchParams.append('assignedTo', params.assignedTo);
    if (params?.userId) searchParams.append('userId', params.userId);
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.offset) searchParams.append('offset', params.offset.toString());
    
    const query = searchParams.toString();
    return this.request(`/support/tickets${query ? `?${query}` : ''}`);
  }

  async createTicketForUser(data: {
    userId: string;
    title: string;
    description: string;
    priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    category?: string;
    assignedTo?: string;
  }): Promise<ApiResponse<{ ticket: any }>> {
    return this.request('/admin/tickets', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async assignTicket(ticketId: string, assignedTo: string): Promise<ApiResponse<{ ticket: any }>> {
    return this.request(`/support/tickets/${ticketId}`, {
      method: 'PUT',
      body: JSON.stringify({ assignedTo }),
    });
  }

  async updateTicketStatus(ticketId: string, status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'): Promise<ApiResponse<{ ticket: any }>> {
    return this.request(`/support/tickets/${ticketId}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  }

  async addTicketComment(ticketId: string, content: string): Promise<ApiResponse<{ comment: any }>> {
    return this.request(`/support/tickets/${ticketId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  async getTicketComments(ticketId: string): Promise<ApiResponse<{ comments: any[] }>> {
    return this.request(`/support/tickets/${ticketId}/comments`);
  }
}

// Create a singleton instance
export const adminApiClient = new AdminApiClient();