"use client";

import { Fragment, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { 
  XMarkIcon, 
  ShoppingCartIcon, 
  TrashIcon,
  MinusIcon,
  PlusIcon,
  CurrencyEuroIcon
} from '@heroicons/react/24/outline';
import { useCart, CartItem } from '@/lib/hooks/useCart';
import Link from 'next/link';

interface CartModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CartModal({ isOpen, onClose }: CartModalProps) {
  const { cart, updateQuantity, removeItem, clearCart } = useCart();
  const [updating, setUpdating] = useState<string | null>(null);

  const handleQuantityChange = async (itemId: string, newQuantity: number) => {
    setUpdating(itemId);
    await updateQuantity(itemId, newQuantity);
    setUpdating(null);
  };

  const handleRemoveItem = async (itemId: string) => {
    setUpdating(itemId);
    await removeItem(itemId);
    setUpdating(null);
  };

  const handleClearCart = async () => {
    if (confirm('Sind Sie sicher, dass Sie Ihren Warenkorb leeren möchten?')) {
      await clearCart();
    }
  };

  return (
    <Transition.Root show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-in-out duration-500"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in-out duration-500"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
              <Transition.Child
                as={Fragment}
                enter="transform transition ease-in-out duration-500 sm:duration-700"
                enterFrom="translate-x-full"
                enterTo="translate-x-0"
                leave="transform transition ease-in-out duration-500 sm:duration-700"
                leaveFrom="translate-x-0"
                leaveTo="translate-x-full"
              >
                <Dialog.Panel className="pointer-events-auto w-screen max-w-md">
                  <div className="flex h-full flex-col overflow-y-scroll bg-gray-900 shadow-xl">
                    <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
                      <div className="flex items-start justify-between">
                        <Dialog.Title className="text-lg font-medium text-gray-100">
                          Warenkorb
                        </Dialog.Title>
                        <div className="ml-3 flex h-7 items-center">
                          <button
                            type="button"
                            className="-m-2 p-2 text-gray-400 hover:text-gray-500"
                            onClick={onClose}
                          >
                            <span className="sr-only">Panel schließen</span>
                            <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-8">
                        <div className="flow-root">
                          {cart.items.length === 0 ? (
                            <div className="text-center py-12">
                              <ShoppingCartIcon className="mx-auto h-12 w-12 text-gray-400" />
                              <h3 className="mt-2 text-sm font-medium text-gray-100">Ihr Warenkorb ist leer</h3>
                              <p className="mt-1 text-sm text-gray-500">
                                Beginnen Sie damit, Produkte zu Ihrem Warenkorb hinzuzufügen.
                              </p>
                            </div>
                          ) : (
                            <ul role="list" className="-my-6 divide-y divide-gray-700">
                              {cart.items.map((item) => (
                                <li key={item.id} className="flex py-6">
                                  <div className="ml-4 flex flex-1 flex-col">
                                    <div>
                                      <div className="flex justify-between text-base font-medium text-gray-100">
                                        <h3>{item.name}</h3>
                                        <p className="ml-4">
                                          €{(item.price * item.quantity).toFixed(2)}
                                        </p>
                                      </div>
                                      <p className="mt-1 text-sm text-gray-500">
                                        {item.type} • {item.configuration?.cpuFamily || 'N/A'}
                                      </p>
                                      {item.setupFee > 0 && (
                                        <p className="mt-1 text-sm text-orange-400">
                                          +€{item.setupFee.toFixed(2)} Einrichtungsgebühr
                                        </p>
                                      )}
                                    </div>
                                    <div className="mt-4 flex flex-1 items-end justify-between text-sm">
                                      <div className="flex items-center space-x-2">
                                        <button
                                          onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                                          disabled={updating === item.id}
                                          className="p-1 rounded-full bg-gray-700 hover:bg-gray-600 disabled:opacity-50"
                                        >
                                          <MinusIcon className="h-4 w-4 text-gray-300" />
                                        </button>
                                        <span className="text-gray-300 min-w-[2rem] text-center">
                                          {updating === item.id ? '...' : item.quantity}
                                        </span>
                                        <button
                                          onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                                          disabled={updating === item.id || item.type === 'DEDICATED'}
                                          className="p-1 rounded-full bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                          title={item.type === 'DEDICATED' ? 'Die Anzahl dedizierter Server kann nicht erhöht werden' : ''}
                                        >
                                          <PlusIcon className="h-4 w-4 text-gray-300" />
                                        </button>
                                      </div>

                                      <div className="flex">
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveItem(item.id)}
                                          disabled={updating === item.id}
                                          className="font-medium text-red-400 hover:text-red-300 disabled:opacity-50"
                                        >
                                          <TrashIcon className="h-4 w-4" />
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>

                    {cart.items.length > 0 && (
                      <div className="border-t border-gray-700 px-4 py-6 sm:px-6">
                        <div className="space-y-4">
                          <div className="flex justify-between text-base font-medium text-gray-100">
                            <span>Zwischensumme</span>
                            <span>€{cart.subtotal.toFixed(2)}</span>
                          </div>
                          {cart.setupFees > 0 && (
                            <div className="flex justify-between text-base font-medium text-orange-400">
                              <span>Einrichtungsgebühren</span>
                              <span>€{cart.setupFees.toFixed(2)}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-lg font-bold text-gray-100">
                            <span>Gesamt</span>
                            <span>€{(cart.totalWithSetup || 0).toFixed(2)}</span>
                          </div>
                          <p className="text-sm text-gray-500">
                            Monatlich: €{(cart.total || 0).toFixed(2)} • Einrichtung: €{(cart.setupFees || 0).toFixed(2)}
                          </p>
                        </div>
                        <div className="mt-6 space-y-3">
                          <Link
                            href="/checkout"
                            className="flex w-full items-center justify-center rounded-md border border-transparent bg-blue-600 px-6 py-3 text-base font-medium text-white shadow-sm hover:bg-blue-700"
                            onClick={onClose}
                          >
                            <CurrencyEuroIcon className="mr-2 h-5 w-5" />
                            Zur Kasse
                          </Link>
                          <button
                            onClick={handleClearCart}
                            className="flex w-full items-center justify-center rounded-md border border-gray-300 bg-transparent px-6 py-3 text-base font-medium text-gray-300 shadow-sm hover:bg-gray-800"
                          >
                            <TrashIcon className="mr-2 h-5 w-5" />
                            Warenkorb leeren
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  );
}
