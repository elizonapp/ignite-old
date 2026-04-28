"use client"

import React, { useState } from "react";
import { CreditCardIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useCSRF } from "@/lib/hooks/useCSRF";
import Image from 'next/image';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  onSuccess?: (paymentData: any) => void;
  onError?: (error: string) => void;
  title?: string;
  description?: string;
  paymentType?: 'balance' | 'checkout'; // Neue Eigenschaft
  cart?: any; // Für Checkout-Zahlungen
  billingInfo?: any; // Für Checkout-Zahlungen
}

export default function PaymentModal({ 
  isOpen, 
  onClose, 
  amount, 
  onSuccess, 
  onError,
  title = "Zahlung",
  description = "Wählen Sie Ihre bevorzugte Zahlungsmethode.",
  paymentType = 'balance', // Standard für Guthaben-Aufladungen
  cart,
  billingInfo
}: PaymentModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<string>("mollie");
  const [isLoading, setIsLoading] = useState(false);
  const { secureRequest } = useCSRF();

  if (!isOpen) return null;

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setIsLoading(true);
    
    try {
      // Wähle die richtige API-Route basierend auf dem Zahlungstyp
      const apiRoute = paymentType === 'balance' ? 'balance' : 'create'
      
      // Erstelle Zahlung basierend auf ausgewählter Methode
      const response = await secureRequest(`/api/payments/${selectedMethod}/${apiRoute}`, {
        method: 'POST',
        body: JSON.stringify({
          amount: amount,
          description: paymentType === 'balance' ? `Guthaben-Aufladung: €${amount.toFixed(2)}` : undefined,
          cart: paymentType === 'checkout' ? cart : undefined,
          billingInfo: paymentType === 'checkout' ? billingInfo : undefined,
          returnUrl: '/cp/account/addfund?success=true',
          cancelUrl: '/cp/account/addfund?cancelled=true'
        })
      });

      const data = await response.json();

      if (data.success) {
        // Weiterleitung zur Zahlungsseite
        window.location.href = data.payment.checkoutUrl;
      } else {
        throw new Error(data.error || 'Zahlungserstellung fehlgeschlagen');
      }
    } catch (error) {
      console.error('Payment failed:', error);
      onError?.(error instanceof Error ? error.message : 'Ein unerwarteter Fehler ist aufgetreten');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <CreditCardIcon className="w-6 h-6 text-indigo-400" />
            <h3 className="text-xl font-semibold text-gray-100">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-300 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <p className="text-gray-400 text-sm mb-6">{description}</p>
          
          {/* Betrag Anzeige */}
          <div className="bg-indigo-900/20 border border-indigo-700 rounded-lg p-4 mb-6">
            <div className="text-center">
              <p className="text-gray-400 text-sm">Zu zahlender Betrag</p>
              <p className="text-2xl font-bold text-indigo-400">€{amount.toFixed(2)}</p>
            </div>
          </div>

          {/* Zahlungsformular */}
          <form onSubmit={handlePaymentSubmit} className="space-y-4">
            <div className="space-y-3">
              <label className="flex items-center p-4 border border-gray-600 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="mollie"
                  checked={selectedMethod === "mollie"}
                  onChange={(e) => setSelectedMethod(e.target.value)}
                  className="mr-3"
                />
                <div className="flex items-center w-full">
                  <div>
                    <Image className="w-16" style={{ objectFit: "contain" }} src="/mollie-logo.svg" alt="Mollie" width={16} height={16} />
                  </div>
                  <div className="flex-1" />
                  <div className="flex gap-2 flex-wrap justify-end">
                    <Image className="w-6" style={{ objectFit: "contain" }} src="/apple-pay.svg" alt="Apple Pay" width={10} height={10} />
                    <Image className="w-6" style={{ objectFit: "contain" }} src="/google-pay.svg" alt="Google Pay" width={10} height={10} />
                    <Image className="w-6" style={{ objectFit: "contain" }} src="/sepa.svg" alt="SEPA Überweisung" width={10} height={10} />
                    <Image className="w-6" style={{ objectFit: "contain" }} src="/mastercard.svg" alt="Mastercard" width={10} height={10} />
                    <Image className="w-6" style={{ objectFit: "contain" }} src="/visa.svg" alt="Visa" width={10} height={10} />
                    <Image className="w-6" style={{ objectFit: "contain" }} src="/paypal.svg" alt="PayPal" width={10} height={10} />
                    <Image className="w-6" style={{ objectFit: "contain" }} src="/paysafecard.svg" alt="Paysafecard" width={10} height={10} />
                  </div>
                </div>
              </label>
            </div>
            
            {/* Sicherheitshinweis */}
            <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-4">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-blue-400">Sichere Zahlung</h3>
                  <div className="mt-2 text-sm text-blue-300">
                    <p>Ihre Zahlung wird sicher von unseren vertrauenswürdigen Zahlungspartnern verarbeitet.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex justify-between pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
                disabled={isLoading}
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isLoading}
              >
                {isLoading ? 'Verarbeiten...' : `€${amount.toFixed(2)} bezahlen`}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
