"use client";

import { useState } from 'react';
import { ShoppingCartIcon } from '@heroicons/react/24/outline';
import { useCartContext } from '../CartProvider';
import CartModal from './CartModal';

interface CartIconProps {
  className?: string;
  showText?: boolean;
}

export default function CartIcon({ className = "", showText = true }: CartIconProps) {
  const { cart } = useCartContext();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className={`relative inline-flex items-center gap-2 text-sm font-medium text-gray-200 hover:text-indigo-400 transition-colors duration-200 px-3 py-2 rounded-lg hover:bg-gray-800/30 ${className}`}
      >
        <ShoppingCartIcon className="w-5 h-5" />
        {showText && <span>Warenkorb</span>}
        {cart.itemCount > 0 && (
          <span className="absolute -top-2 -right-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-500 rounded-full">
            {cart.itemCount}
          </span>
        )}
      </button>

      <CartModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
