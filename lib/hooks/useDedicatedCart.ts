"use client";

import { useState, useCallback } from 'react';
import { CartService, CartData } from '@/lib/services/cartService';

interface DedicatedCartItem {
  productId: string;
  name: string;
  configuration: {
    cpuFamily: string;
    ram: number;
    cpu: number;
    storage: number;
    template: string;
    ipv4Count: number;
    datacenter: string;
    internetSpeed?: number;
  };
}

interface DedicatedCartResponse {
  success: boolean;
  message?: string;
  error?: string;
  item?: any;
  cart?: any;
}

export function useDedicatedCart() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addToCart = useCallback(async (item: DedicatedCartItem): Promise<{ success: boolean; error?: string }> => {
    setLoading(true);
    setError(null);
    try {
      // Validate cart item data
      const cartData: CartData = {
        productId: item.productId,
        name: item.name,
        type: 'DEDICATED',
        configuration: item.configuration,
        quantity: 1
      };

      const validation = CartService.validateCartItem(cartData);
      if (!validation.isValid) {
        const errorMsg = validation.errors.join(', ');
        console.error('Warenkorb-Validierung fehlgeschlagen:', validation.errors);
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }

      // Log warnings if any
      if (validation.warnings.length > 0) {
        console.warn('Warenkorb-Validierungswarnungen:', validation.warnings);
      }

      // Transform data for API
      const apiData = CartService.transformForAPI(cartData);

      const response = await fetch('/api/cart/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(apiData),
      });

      const data: DedicatedCartResponse = await response.json();
      
      if (!response.ok) {
        const errorMsg = data.error || 'Fehler beim Hinzufügen des Artikels zum Warenkorb';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }

      // Trigger cart update event for other components
      if (data.success) {
        window.dispatchEvent(new CustomEvent('cartUpdated'));
      }

      return { success: data.success };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Fehler beim Hinzufügen des Dedicated Servers zum Warenkorb';
      console.error('Fehler beim Hinzufügen des Dedicated Servers zum Warenkorb:', error);
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    addToCart,
    loading,
    error
  };
}
