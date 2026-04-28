import { useState, useEffect, useCallback } from 'react';

export interface AdminOrder {
  id: string;
  userId: string;
  productId: string;
  serviceName: string;
  amount: number;
  status: 'PENDING' | 'FULFILLED' | 'CANCELLED';
  orderType: 'DEDICATED_SERVER' | 'VPS' | 'ADDON';
  rackNumber: string | null;
  unitPosition: string | null;
  unitHeight: string | null;
  ipAddress: string | null;
  serverUsername: string | null;
  serverPassword: string | null;
  fulfilledBy: string | null;
  fulfilledAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  customerName: string;
  customerEmail: string;
  productName: string;
  fulfillerName: string | null;
}

export interface FulfillOrderData {
  rackNumber: string;
  unitPosition: string;
  unitHeight: string;
  ipAddress: string;
  serverUsername: string;
  serverPassword: string;
  notes?: string;
}

export function useAdminOrders() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      setError(null);
      const response = await fetch('/api/admin/orders');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      setOrders(data.orders || []);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch orders');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fulfillOrder = useCallback(async (orderId: string, fulfillmentData: FulfillOrderData): Promise<boolean> => {
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/fulfill`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(fulfillmentData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fulfill order');
      }

      return true;
    } catch (err) {
      console.error('Failed to fulfill order:', err);
      throw err;
    }
  }, []);

  const cancelOrder = useCallback(async (orderId: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to cancel order');
      }

      return true;
    } catch (err) {
      console.error('Failed to cancel order:', err);
      throw err;
    }
  }, []);

  const getOrder = useCallback(async (orderId: string): Promise<AdminOrder | null> => {
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return data.order || null;
    } catch (err) {
      console.error('Failed to fetch order:', err);
      throw err;
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  return {
    orders,
    loading,
    error,
    refetch: fetchOrders,
    fulfillOrder,
    cancelOrder,
    getOrder,
  };
}