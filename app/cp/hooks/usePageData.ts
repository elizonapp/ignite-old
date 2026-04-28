'use client';

import { useState, useEffect, useCallback } from 'react';
import { useApiData } from './useApiData';

interface PageDataConfig {
  [key: string]: {
    apiCall: () => Promise<any>;
    type: 'static' | 'realtime' | 'cached';
    interval?: number;
  };
}

export function usePageData(config: PageDataConfig) {
  // This function is deprecated and causes infinite loops
  // All hooks have been replaced with individual implementations
  console.warn('usePageData is deprecated and should not be used. Use individual hooks instead.');
  
  return {
    data: {},
    loading: { any: false },
    errors: { any: false, messages: [] }
  };
}

// Predefined hooks for common page data patterns
export function useDashboardData() {
  const [data, setData] = useState({
    stats: null,
    activities: null
  });
  const [loading, setLoading] = useState({
    stats: false,
    activities: false
  });
  const [errors, setErrors] = useState({
    stats: null as string | null,
    activities: null as string | null
  });

  const fetchStats = useCallback(async () => {
    setLoading(prev => ({ ...prev, stats: true }));
    setErrors(prev => ({ ...prev, stats: null }));
    
    try {
      const response = await fetch('/api/account/statistics', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch dashboard stats');
      const result = await response.json();
      setData(prev => ({ ...prev, stats: result }));
    } catch (err) {
      setErrors(prev => ({ 
        ...prev, 
        stats: err instanceof Error ? err.message : 'Failed to fetch dashboard stats' 
      }));
    } finally {
      setLoading(prev => ({ ...prev, stats: false }));
    }
  }, []);

  const fetchActivities = useCallback(async () => {
    setLoading(prev => ({ ...prev, activities: true }));
    setErrors(prev => ({ ...prev, activities: null }));
    
    try {
      const response = await fetch('/api/account/activities?limit=5', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch activities');
      const result = await response.json();
      setData(prev => ({ ...prev, activities: result }));
    } catch (err) {
      setErrors(prev => ({ 
        ...prev, 
        activities: err instanceof Error ? err.message : 'Failed to fetch activities' 
      }));
    } finally {
      setLoading(prev => ({ ...prev, activities: false }));
    }
  }, []);

  // Load data once on mount
  useEffect(() => {
    fetchStats();
    fetchActivities();
  }, [fetchStats, fetchActivities]);

  const isLoading = Object.values(loading).some(Boolean);
  const hasErrors = Object.values(errors).some(Boolean);
  const errorMessages = Object.values(errors).filter(Boolean);

  return {
    data,
    loading: {
      ...loading,
      any: isLoading
    },
    errors: {
      ...errors,
      any: hasErrors,
      messages: errorMessages
    }
  };
}

export function useServicesData() {
  const [data, setData] = useState({
    services: null,
    serviceTypes: null
  });
  const [loading, setLoading] = useState({
    services: false,
    serviceTypes: false
  });
  const [errors, setErrors] = useState({
    services: null as string | null,
    serviceTypes: null as string | null
  });

  const fetchServices = useCallback(async () => {
    setLoading(prev => ({ ...prev, services: true }));
    setErrors(prev => ({ ...prev, services: null }));
    
    try {
      const response = await fetch('/api/services', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch services');
      const result = await response.json();
      setData(prev => ({ ...prev, services: result }));
    } catch (err) {
      setErrors(prev => ({ 
        ...prev, 
        services: err instanceof Error ? err.message : 'Failed to fetch services' 
      }));
    } finally {
      setLoading(prev => ({ ...prev, services: false }));
    }
  }, []);

  const fetchServiceTypes = useCallback(async () => {
    setLoading(prev => ({ ...prev, serviceTypes: true }));
    setErrors(prev => ({ ...prev, serviceTypes: null }));
    
    try {
      const response = await fetch('/api/services/products', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch service types');
      const result = await response.json();
      setData(prev => ({ ...prev, serviceTypes: result }));
    } catch (err) {
      setErrors(prev => ({ 
        ...prev, 
        serviceTypes: err instanceof Error ? err.message : 'Failed to fetch service types' 
      }));
    } finally {
      setLoading(prev => ({ ...prev, serviceTypes: false }));
    }
  }, []);

  // Load data once on mount
  useEffect(() => {
    fetchServices();
    fetchServiceTypes();
  }, [fetchServices, fetchServiceTypes]);

  const isLoading = Object.values(loading).some(Boolean);
  const hasErrors = Object.values(errors).some(Boolean);
  const errorMessages = Object.values(errors).filter(Boolean);

  return {
    data,
    loading: {
      ...loading,
      any: isLoading
    },
    errors: {
      ...errors,
      any: hasErrors,
      messages: errorMessages
    }
  };
}

export function useAccountData() {
  const [data, setData] = useState({
    profile: null,
    transactions: null
  });
  const [loading, setLoading] = useState({
    profile: false,
    transactions: false
  });
  const [errors, setErrors] = useState({
    profile: null as string | null,
    transactions: null as string | null
  });

  const fetchProfile = useCallback(async () => {
    setLoading(prev => ({ ...prev, profile: true }));
    setErrors(prev => ({ ...prev, profile: null }));
    
    try {
      const response = await fetch('/api/account/profile', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch profile');
      const result = await response.json();
      setData(prev => ({ ...prev, profile: result }));
    } catch (err) {
      setErrors(prev => ({ 
        ...prev, 
        profile: err instanceof Error ? err.message : 'Failed to fetch profile' 
      }));
    } finally {
      setLoading(prev => ({ ...prev, profile: false }));
    }
  }, []);

  const fetchTransactions = useCallback(async () => {
    setLoading(prev => ({ ...prev, transactions: true }));
    setErrors(prev => ({ ...prev, transactions: null }));
    
    try {
      const response = await fetch('/api/account/transactions', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch transactions');
      const result = await response.json();
      setData(prev => ({ ...prev, transactions: result }));
    } catch (err) {
      setErrors(prev => ({ 
        ...prev, 
        transactions: err instanceof Error ? err.message : 'Failed to fetch transactions' 
      }));
    } finally {
      setLoading(prev => ({ ...prev, transactions: false }));
    }
  }, []);

  // Load data once on mount
  useEffect(() => {
    fetchProfile();
    fetchTransactions();
  }, [fetchProfile, fetchTransactions]);

  const isLoading = Object.values(loading).some(Boolean);
  const hasErrors = Object.values(errors).some(Boolean);
  const errorMessages = Object.values(errors).filter(Boolean);

  return {
    data,
    loading: {
      ...loading,
      any: isLoading
    },
    errors: {
      ...errors,
      any: hasErrors,
      messages: errorMessages
    }
  };
}
