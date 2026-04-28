'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { ApiResponse } from './api-client';

export interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Custom hook for managing API requests with loading and error states
 */
export function useApi<T>(
  apiCall: () => Promise<ApiResponse<T>>,
  dependencies: any[] = []
): UseApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);
  const apiCallRef = useRef(apiCall);
  const dependenciesRef = useRef(dependencies);

  // Update refs when values change
  useEffect(() => {
    apiCallRef.current = apiCall;
  }, [apiCall]);

  useEffect(() => {
    dependenciesRef.current = dependencies;
  }, [dependencies]);

  const fetchData = useCallback(async () => {
    if (!isMountedRef.current) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await apiCallRef.current();
      
      if (!isMountedRef.current) return;
      
      if (response.error) {
        setError(response.error);
        setData(null);
      } else {
        setData(response.data || null);
        setError(null);
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      setError(err instanceof Error ? err.message : 'An error occurred');
      setData(null);
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, []); // Stable dependency array

  useEffect(() => {
    fetchData();
  }, [fetchData, ...dependencies]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  return {
    data,
    loading,
    error,
    refetch: fetchData,
  };
}

/**
 * Hook for API mutations (POST, PUT, DELETE)
 */
export function useApiMutation<T, P = any>() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<T | null>(null);

  const mutate = useCallback(async (
    apiCall: (params: P) => Promise<ApiResponse<T>>,
    params: P
  ): Promise<{ success: boolean; data?: T; error?: string }> => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiCall(params);
      
      if (response.error) {
        setError(response.error);
        return { success: false, error: response.error };
      } else {
        setData(response.data || null);
        return { success: true, data: response.data };
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    mutate,
    loading,
    error,
    data,
    reset: () => {
      setLoading(false);
      setError(null);
      setData(null);
    },
  };
}

/**
 * Hook for client-side user session management
 */
export function useUser() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const checkAuth = useCallback(async () => {
    if (!isMountedRef.current) return;
    
    setLoading(true);
    
    try {
      const response = await fetch('/api/account/profile', {
        credentials: 'include',
      });
      
      if (!isMountedRef.current) return;
      
      if (response.ok) {
        const userData = await response.json();
        setUser(userData.user || userData);
        setError(null);
      } else if (response.status === 401) {
        // 401 is expected when session is invalid/expired - don't set error
        setUser(null);
        setError(null);
      } else {
        // Other error codes indicate a real problem
        setUser(null);
        setError(`Authentication check failed: ${response.status}`);
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      setUser(null);
      setError('Failed to check authentication');
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Listen for storage events (for cross-tab login/logout sync)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'auth_change') {
        checkAuth();
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [checkAuth]);

  // Listen for focus events to refresh auth state
  useEffect(() => {
    const handleFocus = () => {
      // Always check auth on focus to verify session is still valid
      checkAuth();
    };
    
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [checkAuth]);

  const login = useCallback(async (email: string, password: string, twoFactorCode?: string) => {
    if (!isMountedRef.current) return { success: false, error: 'Component unmounted' };
    
    try {
      setLoading(true);
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, twoFactorCode }),
      });

      const data = await response.json();
      
      if (!isMountedRef.current) return { success: false, error: 'Component unmounted' };
      
      if (response.ok) {
        setUser(data.user);
        setError(null);
        
        // Trigger auth change event for cross-tab sync
        window.localStorage.setItem('auth_change', Date.now().toString());
        window.localStorage.removeItem('auth_change');
        
        return { success: true };
      } else {
        setError(data.error || 'Login failed');
        return { success: false, error: data.error };
      }
    } catch (err) {
      if (!isMountedRef.current) return { success: false, error: 'Component unmounted' };
      const errorMessage = 'Network error';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      
      // Trigger auth change event for cross-tab sync
      window.localStorage.setItem('auth_change', Date.now().toString());
      window.localStorage.removeItem('auth_change');
      
      if (isMountedRef.current) {
        setUser(null);
        setError(null);
      }
    } catch (err) {
      // Even if logout fails, clear local state
      if (isMountedRef.current) {
        setUser(null);
      }
    }
  }, []);

  const refreshUser = useCallback(() => {
    checkAuth();
  }, [checkAuth]);

  return {
    user,
    loading,
    error,
    login,
    logout,
    refreshUser,
    checkAuth,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'ADMIN',
  };
}

