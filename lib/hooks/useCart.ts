"use client";

import { useState, useEffect, useCallback } from 'react';

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  type: 'VPS' | 'DEDICATED' | 'ADDON';
  price: number;
  setupFee: number;
  totalCost: number;
  configuration: any;
  quantity: number;
  pricingBreakdown?: {
    basePrice: number;
    ramCost: number;
    cpuCost: number;
    storageCost: number;
    ipv4Cost: number;
    ipv4SetupFee: number;
    virtualizationSurcharge: number;
    internetSpeedCost?: number;
  };
  createdAt: string;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  setupFees: number;
  total: number;
  totalWithSetup: number;
  itemCount: number;
  discount?: {
    id: string;
    code: string;
    type: 'PERCENTAGE' | 'FIXED_AMOUNT';
    value: number;
    description?: string;
    discountAmount: number;
  };
}

export interface CartNotification {
  show: boolean;
  message: string;
  type: 'success' | 'error' | 'info';
}

export function useCart() {
  const [cart, setCart] = useState<Cart>({
    items: [],
    subtotal: 0,
    setupFees: 0,
    total: 0,
    totalWithSetup: 0,
    itemCount: 0
  });
  
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<CartNotification>({
    show: false,
    message: '',
    type: 'success'
  });

  // Load cart from API on mount
  const loadCart = useCallback(async () => {
    try {
      const response = await fetch('/api/cart/v2');
      const data = await response.json();
      if (data.success) {
        setCart(data.cart);
        // Clear localStorage to ensure server data is always used
        localStorage.removeItem('cart');
      }
    } catch (error) {
      console.error('Fehler beim Laden des Warenkorbs von der API:', error);
      setCart({
        items: [],
        subtotal: 0,
        setupFees: 0,
        total: 0,
        totalWithSetup: 0,
        itemCount: 0
      });
    }
  }, []);

  // Refresh cart from server
  const refreshCart = useCallback(async () => {
    try {
      const response = await fetch('/api/cart/v2');
      const data = await response.json();
      if (data.success) {
        setCart(data.cart);
      }
    } catch (error) {
      console.error('Fehler beim Aktualisieren des Warenkorbs vom Server:', error);
    }
  }, []);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  // Listen for cart changes from other components
  useEffect(() => {
    const handleCartUpdate = () => {
      // Refresh cart when other components update it
      refreshCart();
    };

    // Listen for custom cart update events
    window.addEventListener('cartUpdated', handleCartUpdate);
    
    // Also listen for storage events (if other tabs update cart)
    window.addEventListener('storage', (e) => {
      if (e.key === 'cart-data') {
        handleCartUpdate();
      }
    });

    // Listen for focus events to refresh cart when user returns to tab
    const handleFocus = () => {
      refreshCart();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate);
      window.removeEventListener('storage', handleCartUpdate);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshCart]);

  // Note: We don't save to localStorage anymore - always use server data

  // Calculate cart totals
  const calculateTotals = useCallback((items: CartItem[]) => {
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const setupFees = items.reduce((sum, item) => sum + (item.setupFee * item.quantity), 0);
    const total = subtotal;
    const totalWithSetup = subtotal + setupFees;
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    return { subtotal, setupFees, total, totalWithSetup, itemCount };
  }, []);

  // Show notification
  const showNotification = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification(prev => ({ ...prev, show: false }));
    }, 3000);
  }, []);

  // Add item to cart
  const addItem = useCallback(async (item: Omit<CartItem, 'id' | 'createdAt'>) => {
    setLoading(true);
    try {
      // Send to server first
      const response = await fetch('/api/cart/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId: item.productId,
          name: item.name,
          type: item.type,
          configuration: item.configuration,
          quantity: item.quantity
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Fehler beim Hinzufügen des Artikels zum Warenkorb');
      }

      // Update local state with server response
      if (data.success && data.cart) {
        setCart(data.cart);
        showNotification(data.message || `${item.name} zum Warenkorb hinzugefügt`, 'success');
        return true;
      } else {
        throw new Error('Server gab success: false zurück');
      }
    } catch (error) {
      console.error('Fehler beim Hinzufügen des Artikels zum Warenkorb:', error);
      showNotification('Fehler beim Hinzufügen des Artikels zum Warenkorb', 'error');
      return false;
    } finally {
      setLoading(false);
    }
  }, [showNotification]);

  // Remove item from cart
  const removeItem = useCallback(async (itemId: string) => {
    try {
      const response = await fetch(`/api/cart/v2?itemId=${itemId}`, {
        method: 'DELETE',
      });

      const data = await response.json();
      
      if (data.success && data.cart) {
        setCart(data.cart);
        showNotification('Artikel aus dem Warenkorb entfernt', 'info');
      }
    } catch (error) {
      console.error('Fehler beim Entfernen des Artikels aus dem Warenkorb:', error);
    }
  }, [showNotification]);

  // Update item quantity
  const updateQuantity = useCallback(async (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      await removeItem(itemId);
      return;
    }

    try {
      const response = await fetch('/api/cart/v2', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemId,
          quantity
        }),
      });

      const data = await response.json();
      
      if (data.success && data.cart) {
        setCart(data.cart);
      }
    } catch (error) {
      console.error('Fehler beim Aktualisieren der Artikelmenge:', error);
    }
  }, [removeItem]);

  // Clear cart
  const clearCart = useCallback(async () => {
    try {
      const response = await fetch('/api/cart/v2?clear=true', {
        method: 'DELETE',
      });

      const data = await response.json();
      
      if (data.success && data.cart) {
        setCart(data.cart);
        showNotification('Warenkorb geleert', 'info');
      }
    } catch (error) {
      console.error('Fehler beim Leeren des Warenkorbs:', error);
    }
  }, [showNotification]);

  // Apply discount
  const applyDiscount = useCallback((discountCode: string) => {
    // This would typically call an API to validate and apply discount
    // For now, we'll just show a placeholder
    showNotification(`Rabattcode ${discountCode} angewendet`, 'success');
  }, [showNotification]);

  // Remove discount
  const removeDiscount = useCallback(() => {
    setCart(prevCart => ({
      ...prevCart,
      discount: undefined
    }));
    showNotification('Rabatt entfernt', 'info');
  }, [showNotification]);

  // Trigger cart update event for other components
  const triggerCartUpdate = useCallback(() => {
    window.dispatchEvent(new CustomEvent('cartUpdated'));
  }, []);

  return {
    cart,
    loading,
    notification,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    refreshCart,
    applyDiscount,
    removeDiscount,
    showNotification,
    triggerCartUpdate
  };
}