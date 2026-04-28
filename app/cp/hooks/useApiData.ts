'use client';

import { useState, useEffect, useCallback } from 'react';

interface ApiDataState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  lastFetch: Date | null;
}

interface UseApiDataOptions {
  initialData?: any;
  refetchInterval?: number;
  enableRefetch?: boolean;
}

export function useApiData<T>(
  apiCall: () => Promise<T>,
  options: UseApiDataOptions = {}
) {
  const { initialData = null, refetchInterval, enableRefetch = true } = options;
  
  const [state, setState] = useState<ApiDataState<T>>({
    data: initialData,
    loading: !initialData,
    error: null,
    lastFetch: null
  });

  const fetchData = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const result = await apiCall();
      setState({
        data: result,
        loading: false,
        error: null,
        lastFetch: new Date()
      });
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Ein Fehler ist aufgetreten'
      }));
    }
  }, [apiCall]);

  const refetch = useCallback(() => {
    fetchData();
  }, [fetchData]);

  // Initial fetch
  useEffect(() => {
    if (!initialData) {
      fetchData();
    }
  }, [fetchData, initialData]);

  // Auto-refetch interval
  useEffect(() => {
    if (refetchInterval && enableRefetch) {
      const interval = setInterval(fetchData, refetchInterval);
      return () => clearInterval(interval);
    }
  }, [fetchData, refetchInterval, enableRefetch]);

  return {
    ...state,
    refetch,
    isStale: state.lastFetch ? 
      Date.now() - state.lastFetch.getTime() > (refetchInterval || 30000) : 
      false
  };
}

// Hook for static data that loads once
export function useStaticData<T>(apiCall: () => Promise<T>) {
  return useApiData(apiCall, { enableRefetch: false });
}

// Hook for real-time data that refetches frequently
export function useRealtimeData<T>(
  apiCall: () => Promise<T>,
  interval: number = 10000
) {
  return useApiData(apiCall, { 
    refetchInterval: interval,
    enableRefetch: true 
  });
}

// Hook for cached data with manual refresh
export function useCachedData<T>(apiCall: () => Promise<T>) {
  return useApiData(apiCall, { 
    enableRefetch: false,
    refetchInterval: 60000 // 1 minute default cache
  });
}
