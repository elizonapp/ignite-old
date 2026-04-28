'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Transition } from '@headlessui/react';
import { ShoppingCartIcon, TrashIcon, PlusIcon, MinusIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { useCartContext } from './CartProvider';

export default function CartDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const { cart, updateQuantity, removeItem, refreshCart } = useCartContext();
  
  const itemCount = cart.itemCount;
  

  const handleQuantityChange = async (itemId: string, currentQuantity: number, change: number) => {
    const newQuantity = Math.max(0, currentQuantity + change);
    if (newQuantity === 0) {
      await removeItem(itemId);
    } else {
      await updateQuantity(itemId, newQuantity);
    }
  };

  return (
    <div className="relative">
      <button
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        className="relative flex items-center gap-2 text-sm font-semibold text-gray-200 hover:text-indigo-400 transition-colors duration-200 px-3 py-2 rounded-lg hover:bg-gray-800/30"
      >
        <ShoppingCartIcon className="w-5 h-5" />
        <span className="hidden sm:inline">Warenkorb</span>
        {itemCount > 0 && (
          <span className="absolute -top-2 -right-2 bg-indigo-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
            {itemCount}
          </span>
        )}
      </button>
      <div
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        className="absolute right-0 top-full pt-2 z-50"
      >
        <Transition
          show={isOpen}
          enter="transition-all duration-200 ease-out"
          enterFrom="transform opacity-0 scale-95 translate-y-2"
          enterTo="transform opacity-100 scale-100 translate-y-0"
          leave="transition-all duration-150 ease-in"
          leaveFrom="transform opacity-100 scale-100 translate-y-0"
          leaveTo="transform opacity-0 scale-95 translate-y-2"
        >
          <div className="bg-gray-800 border border-gray-700 rounded-lg shadow-2xl w-[28rem] max-h-[32rem] flex flex-col backdrop-blur-sm">
            {cart.items.length === 0 ? (
              <div className="p-6 text-center">
                <ShoppingCartIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-400 text-sm">Ihr Warenkorb ist leer</p>
                <p className="text-gray-500 text-xs mt-1">Fügen Sie Artikel hinzu, um zu beginnen</p>
              </div>
            ) : (
              <>
                <div className="p-4 border-b border-gray-700 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-100">
                      Warenkorb ({itemCount} Artikel)
                    </h3>
                    <button
                      onClick={refreshCart}
                      className="p-2 text-gray-400 hover:text-gray-200 hover:bg-gray-700 rounded-lg transition-colors"
                      title="Warenkorb aktualisieren"
                    >
                      <ArrowPathIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                <div className="flex-1 overflow-y-auto min-h-0">
                  {cart.items.map((item) => (
                    <div key={item.id} className="p-4 border-b border-gray-700/50 last:border-b-0">
                      <div className="space-y-3">
                        {/* Header with title and controls */}
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-medium text-gray-100">
                              {item.type === 'VPS' ? 'VPS Server' : 'Dedizierter Server'}
                            </h4>
                            <p className="text-xs text-gray-400 mt-1">
                              {item.configuration.cpuFamily?.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) || 'Unbekannte CPU'}
                            </p>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1 bg-gray-700 rounded">
                              <button
                                onClick={() => handleQuantityChange(item.id, item.quantity, -1)}
                                className="p-1.5 hover:bg-gray-600 rounded-l text-gray-300 hover:text-white transition-colors"
                              >
                                <MinusIcon className="w-3 h-3" />
                              </button>
                              <span className="px-3 py-1.5 text-sm text-gray-100 min-w-[2rem] text-center">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => handleQuantityChange(item.id, item.quantity, 1)}
                                disabled={item.type === 'DEDICATED'}
                                className="p-1.5 hover:bg-gray-600 rounded-r text-gray-300 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-gray-700"
                                title={item.type === 'DEDICATED' ? 'Die Anzahl dedizierter Server kann nicht erhöht werden' : ''}
                              >
                                <PlusIcon className="w-3 h-3" />
                              </button>
                            </div>
                            
                            <button
                              onClick={() => removeItem(item.id)}
                              className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded transition-colors"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Configuration Details */}
                        <div className="bg-gray-700/30 rounded-lg p-3 space-y-2">
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="flex justify-between">
                              <span className="text-gray-400">RAM:</span>
                              <span className="text-gray-200">{item.configuration.ram}GB</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">CPU:</span>
                              <span className="text-gray-200">{item.configuration.cpu} vCPU</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">Speicher:</span>
                              <span className="text-gray-200">{item.configuration.storage}GB</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">IPv4:</span>
                              <span className="text-gray-200">{item.configuration.ipv4Count}x</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">OS:</span>
                              <span className="text-gray-200 truncate" title={item.configuration.template}>
                                {item.configuration.template || 'Benutzerdefiniert'}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">Typ:</span>
                              <span className="text-gray-200">
                                {item.type === 'DEDICATED' 
                                  ? 'Dedicated Server' 
                                  : (item.configuration.virtualization || 'LXC')
                                }
                              </span>
                            </div>
                          </div>
                          {item.configuration.datacenter && (
                            <div className="flex justify-between text-xs pt-1 border-t border-gray-600">
                              <span className="text-gray-400">Standort:</span>
                              <span className="text-gray-200">{item.configuration.datacenter}</span>
                            </div>
                          )}
                        </div>

                        {/* Pricing */}
                        <div className="flex justify-between items-center">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-indigo-400">
                                €{(item.price || 0).toFixed(2)}/Monat
                              </span>
                              {item.setupFee > 0 && (
                                <span className="text-xs text-orange-400">
                                  +€{item.setupFee.toFixed(2)} Einrichtung
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500">
                              Gesamt: €{(item.totalCost || 0).toFixed(2)} erster Monat
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="p-4 bg-gray-900/50 border-t border-gray-700 flex-shrink-0">
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-300">Monatlich:</span>
                      <span className="text-sm font-semibold text-indigo-400">
                        €{(cart.total || 0).toFixed(2)}
                      </span>
                    </div>
                    {cart.setupFees > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-gray-300">Einrichtung:</span>
                        <span className="text-sm font-semibold text-orange-400">
                          €{cart.setupFees.toFixed(2)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between items-center border-t border-gray-600 pt-2">
                      <span className="text-base font-bold text-gray-100">Gesamt:</span>
                      <span className="text-lg font-bold text-indigo-400">
                        €{(cart.totalWithSetup || 0).toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 text-center">
                      Erster Monat: €{(cart.totalWithSetup || 0).toFixed(2)} • Dann: €{(cart.total || 0).toFixed(2)}/Monat
                    </p>
                  </div>
                  
                  <Link
                    href="/checkout"
                    className="block w-full bg-indigo-600 hover:bg-indigo-700 text-white text-center px-4 py-2 rounded-lg font-semibold transition-colors"
                    onClick={() => setIsOpen(false)}
                  >
                    Zur Kasse
                  </Link>
                </div>
              </>
            )}
          </div>
        </Transition>
      </div>
    </div>
  );
}