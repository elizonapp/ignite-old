'use client';

import { createContext, useContext, ReactNode } from 'react';
import { useCart, Cart } from '@/lib/hooks/useCart';

interface CartContextType {
  cart: Cart;
  loading: boolean;
  notification: any;
  addItem: (item: any) => Promise<boolean>;
  updateQuantity: (itemId: string, quantity: number) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
  refreshCart: () => Promise<void>;
  applyDiscount: (code: string) => void;
  removeDiscount: () => void;
  showNotification: (message: string, type: 'success' | 'error' | 'info') => void;
  triggerCartUpdate: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

interface CartProviderProps {
  children: ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
  const cartContext = useCart();

  return (
    <CartContext.Provider value={cartContext}>
      {children}
    </CartContext.Provider>
  );
}

export function useCartContext() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCartContext must be used within a CartProvider');
  }
  return context;
}