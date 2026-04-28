import { useState, useEffect, useCallback } from 'react';

export interface AdminDeletionRequest {
  id: string;
  userId: string;
  serviceId: string;
  reason: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
  requestedAt: string;
  processedBy: string | null;
  processedAt: string | null;
  notes: string | null;
  customerName: string;
  customerEmail: string;
  serviceName: string;
  serviceType: string;
  processorName: string | null;
}

export function useAdminDeletionRequests() {
  const [requests, setRequests] = useState<AdminDeletionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRequests = useCallback(async () => {
    try {
      setError(null);
      const response = await fetch('/api/admin/deletion-requests');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      setRequests(data.requests || []);
    } catch (err) {
      console.error('Failed to fetch deletion requests:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch deletion requests');
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const approveRequest = useCallback(async (requestId: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/admin/deletion-requests/${requestId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to approve deletion request');
      }

      return true;
    } catch (err) {
      console.error('Failed to approve deletion request:', err);
      throw err;
    }
  }, []);

  const rejectRequest = useCallback(async (requestId: string, reason?: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/admin/deletion-requests/${requestId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to reject deletion request');
      }

      return true;
    } catch (err) {
      console.error('Failed to reject deletion request:', err);
      throw err;
    }
  }, []);

  const completeRequest = useCallback(async (requestId: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/admin/deletion-requests/${requestId}/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to complete deletion request');
      }

      return true;
    } catch (err) {
      console.error('Failed to complete deletion request:', err);
      throw err;
    }
  }, []);

  const getRequest = useCallback(async (requestId: string): Promise<AdminDeletionRequest | null> => {
    try {
      const response = await fetch(`/api/admin/deletion-requests/${requestId}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return data.request || null;
    } catch (err) {
      console.error('Failed to fetch deletion request:', err);
      throw err;
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  return {
    requests,
    loading,
    error,
    refetch: fetchRequests,
    approveRequest,
    rejectRequest,
    completeRequest,
    getRequest,
  };
}