"use client";

import { useState, useCallback } from 'react';
import { CartService, CartData } from '@/lib/services/cartService';

interface VPSCartItem {
  productId: string;
  name: string;
  configuration: {
    cpuFamily: string;
    ram: number;
    cpu: number;
    storage: number;
    template: string;
    virtualization: string;
    ipv4Count: number;
    datacenter: string;
  };
}

interface VPSCartResponse {
  success: boolean;
  message?: string;
  error?: string;
  item?: any;
  cart?: any;
}

export function useVPSCart() {
  const [loading, setLoading] = useState(false);

  const addToCart = useCallback(async (item: VPSCartItem): Promise<boolean> => {
    setLoading(true);
    try {
      // Validate cart item data
      const cartData: CartData = {
        productId: item.productId,
        name: item.name,
        type: 'VPS',
        configuration: item.configuration,
        quantity: 1
      };

      const validation = CartService.validateCartItem(cartData);
      if (!validation.isValid) {
        console.error('Warenkorb-Validierung fehlgeschlagen:', validation.errors);
        return false;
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

      const data: VPSCartResponse = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Fehler beim Hinzufügen des Artikels zum Warenkorb');
      }

      // Trigger cart update event for other components
      if (data.success) {
        window.dispatchEvent(new CustomEvent('cartUpdated'));
      }

      return data.success;
    } catch (error) {
      console.error('Fehler beim Hinzufügen des VPS zum Warenkorb:', error);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    addToCart,
    loading
  };
}