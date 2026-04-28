'use client';

import { useState, useEffect } from 'react';
import { Transition } from '@headlessui/react';
import { CheckCircleIcon, XMarkIcon } from '@heroicons/react/24/outline';

interface CartNotificationProps {
  show: boolean;
  message: string;
  onClose: () => void;
  autoClose?: boolean;
  duration?: number;
}

export default function CartNotification({ 
  show, 
  message, 
  onClose, 
  autoClose = true, 
  duration = 4000 
}: CartNotificationProps) {
  useEffect(() => {
    if (show && autoClose) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [show, autoClose, duration, onClose]);

  return (
    <div className="fixed bottom-4 right-4 z-50 pointer-events-none">
      <Transition
        show={show}
        enter="transition-all duration-300 ease-out"
        enterFrom="transform translate-y-full opacity-0 scale-95"
        enterTo="transform translate-y-0 opacity-100 scale-100"
        leave="transition-all duration-300 ease-in"
        leaveFrom="transform translate-y-0 opacity-100 scale-100"
        leaveTo="transform translate-y-full opacity-0 scale-95"
      >
        <div className="bg-green-900/90 border border-green-700/50 rounded-lg px-4 py-3 shadow-2xl backdrop-blur-sm pointer-events-auto max-w-sm">
          <div className="flex items-center gap-3">
            <CheckCircleIcon className="w-6 h-6 text-green-400 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-green-100">
                Added to Cart
              </p>
              <p className="text-xs text-green-200 mt-1">
                {message}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-green-300 hover:text-green-100 transition-colors"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </Transition>
    </div>
  );
}