'use client';

import { useApi } from '../hooks';
import { apiClient } from '../api-client';

export interface DashboardStats {
  activeServices: number;
  pendingInvoices: number;
  pendingTickets: number;
}

/**
 * Hook for fetching dashboard statistics
 */
export function useDashboardStats() {
  const { data, loading, error, refetch } = useApi<{ statistics: DashboardStats }>(
    () => apiClient.getUserStatistics()
  );

  return {
    data: data?.statistics || null,
    loading,
    error,
    refetch
  };
}