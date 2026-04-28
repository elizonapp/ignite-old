'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { CheckCircleIcon, ArrowRightIcon } from '@heroicons/react/24/outline'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'

interface PaymentStatus {
  id: string
  status: string
  amount: number
  currency: string
  description: string
  createdAt: string
  services: Array<{
    id: string
    name: string
    type: string
    status: string
  }>
}

function CheckoutSuccessContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    // Try different possible parameter names for payment ID
    let paymentId = searchParams.get('paymentId') || 
                    searchParams.get('id') || 
                    searchParams.get('payment_id') ||
                    searchParams.get('mollie_id') ||
                    searchParams.get('transaction_id')
    
    // If no payment ID in URL, try to get it from localStorage
    if (!paymentId) {
      paymentId = localStorage.getItem('lastPaymentId')
      if (paymentId) {
        console.log('Using payment ID from localStorage:', paymentId)
        // Clear the stored payment ID after use
        localStorage.removeItem('lastPaymentId')
      }
    }
    
    // Debug: Log all search parameters
    console.log('Success page search params:', Object.fromEntries(searchParams.entries()))
    console.log('Found payment ID:', paymentId)
    console.log('URL:', window.location.href)
    
    if (!paymentId) {
      setError('Keine Zahlungs-ID bereitgestellt. Bitte überprüfen Sie, ob Sie von einer gültigen Zahlung weitergeleitet wurden.')
      setLoading(false)
      return
    }

    // Set a timeout to prevent infinite loading
    const timeout = setTimeout(() => {
      if (loading) {
        setError('Zahlungsstatus konnte nicht abgerufen werden. Bitte versuchen Sie es später erneut oder kontaktieren Sie den Support.')
        setLoading(false)
      }
    }, 10000) // 10 second timeout

    fetchPaymentStatus(paymentId)
    
    return () => clearTimeout(timeout)
  }, [searchParams, loading])

  const fetchPaymentStatus = async (paymentId: string) => {
    try {
      // First, try to get payment info without provider to determine payment type
      console.log('Checking payment status for:', paymentId)
      const initialResponse = await fetch(`/api/payments/public-status?paymentId=${paymentId}`)
      const initialData = await initialResponse.json()
      
      console.log('Initial response:', initialData)
      
      if (initialData.success) {
        // Payment found, use the data directly
        setPaymentStatus(initialData.payment)
        
        // Clear cart if payment is successful
        if (initialData.payment.status === 'COMPLETED') {
          try {
            await fetch('/api/cart/v2?clear=true', { method: 'DELETE' })
            console.log('Cart cleared after successful payment')
          } catch (error) {
            console.error('Failed to clear cart:', error)
          }
        }
      } else {
        // If that didn't work, try to determine payment provider by checking all endpoints
        const providers = ['mollie']
        let data: any = null
        let success = false

        for (const provider of providers) {
          try {
            // Try the public status endpoint with provider
            console.log(`Checking ${provider} status for payment ${paymentId}`)
            const response = await fetch(`/api/payments/public-status?paymentId=${paymentId}&provider=${provider}`)
            console.log(`${provider} response status:`, response.status)
            data = await response.json()
            console.log(`${provider} response data:`, data)
            
            if (data.success) {
              success = true
              break
            }
          } catch (error) {
            console.log(`Failed to check ${provider} status:`, error)
            continue
          }
        }

        if (success && data) {
          setPaymentStatus(data.payment)
          
          // Clear cart if payment is successful
          if (data.payment.status === 'COMPLETED') {
            try {
              await fetch('/api/cart/v2?clear=true', { method: 'DELETE' })
              console.log('Cart cleared after successful payment')
            } catch (error) {
              console.error('Failed to clear cart:', error)
            }
          }
        } else {
          console.error('Payment status check failed:', data)
          setError(data?.error || 'Fehler beim Abrufen des Zahlungsstatus')
        }
      }
    } catch (error) {
      console.error('Failed to fetch payment status:', error)
      setError('Fehler beim Abrufen des Zahlungsstatus')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Zahlungsstatus wird überprüft...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <div className="bg-red-900/20 border border-red-700 rounded-lg p-8">
              <h1 className="text-2xl font-bold text-red-400 mb-4">Zahlungsfehler</h1>
              <p className="text-red-300 mb-6">{error}</p>
              <div className="space-y-4">
                <Link
                  href="/checkout"
                  className="inline-flex items-center px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors mr-4"
                >
                  Erneut versuchen
                </Link>
                <Link
                  href="/cp"
                  className="inline-flex items-center px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
                >
                  Zum Control Panel
                </Link>
              </div>
              <div className="mt-4 text-xs text-gray-500">
                <p>Debug: URL Parameter vorhanden: {searchParams.toString() || 'Keine'}</p>
              </div>
              <div className="mt-6 text-sm text-gray-400">
                <p>Falls das Problem weiterhin besteht, kontaktieren Sie bitte den Support.</p>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  const isPaymentSuccessful = paymentStatus?.status === 'COMPLETED'
  const isPaymentPending = paymentStatus?.status === 'PENDING'
  const isPaymentFailed = paymentStatus?.status === 'FAILED'

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center">
          {isPaymentSuccessful && (
            <div className="bg-green-900/20 border border-green-700 rounded-lg p-8">
              <CheckCircleIcon className="w-16 h-16 text-green-400 mx-auto mb-4" />
              <h1 className="text-3xl font-bold text-green-400 mb-4">Zahlung erfolgreich!</h1>
              <p className="text-green-300 mb-6">
                Ihre Zahlung wurde erfolgreich verarbeitet. Ihre Services werden eingerichtet.
              </p>
              
              <div className="bg-gray-800 rounded-lg p-6 mb-6 text-left">
                <h2 className="text-xl font-semibold text-white mb-4">Bestelldetails</h2>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Bestell-ID:</span>
                    <span className="text-white font-mono">{paymentStatus.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Betrag:</span>
                    <span className="text-white">€{paymentStatus.amount.toFixed(2)} {paymentStatus.currency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Status:</span>
                    <span className="text-green-400 font-semibold">Abgeschlossen</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Datum:</span>
                    <span className="text-white">
                      {new Date(paymentStatus.createdAt).toLocaleDateString('de-DE', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-800 rounded-lg p-6 mb-6 text-left">
                <h2 className="text-xl font-semibold text-white mb-4">Services</h2>
                <div className="space-y-3">
                  {paymentStatus.services.map((service) => (
                    <div key={service.id} className="flex justify-between items-center py-2 border-b border-gray-700 last:border-b-0">
                      <div>
                        <p className="text-white font-medium">{service.name}</p>
                        <p className="text-sm text-gray-400 capitalize">{service.type.toLowerCase()}</p>
                      </div>
                      <span className={`font-semibold ${
                        service.type === 'DEDICATED' 
                          ? 'text-yellow-400' 
                          : 'text-green-400'
                      }`}>
                        {service.type === 'DEDICATED' ? 'Ausstehend' : 'Aktiv'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <Link
                  href="/cp"
                  className="inline-flex items-center px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-colors mr-4"
                >
                  Zum Control Panel
                  <ArrowRightIcon className="w-4 h-4 ml-2" />
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
                >
                  Zurück zur Startseite
                </Link>
              </div>
            </div>
          )}

          {isPaymentPending && (
            <div className="bg-yellow-900/20 border border-yellow-700 rounded-lg p-8">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-yellow-400 mx-auto mb-4"></div>
              <h1 className="text-3xl font-bold text-yellow-400 mb-4">Zahlung ausstehend</h1>
              <p className="text-yellow-300 mb-6">
                Ihre Zahlung wird verarbeitet. Bitte warten Sie einen Moment und aktualisieren Sie die Seite.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="inline-flex items-center px-6 py-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-semibold transition-colors"
              >
                Status aktualisieren
              </button>
            </div>
          )}

          {isPaymentFailed && (
            <div className="bg-red-900/20 border border-red-700 rounded-lg p-8">
              <h1 className="text-3xl font-bold text-red-400 mb-4">Zahlung fehlgeschlagen</h1>
              <p className="text-red-300 mb-6">
                Leider konnte Ihre Zahlung nicht verarbeitet werden. Bitte versuchen Sie es erneut oder kontaktieren Sie den Support.
              </p>
              <div className="space-y-4">
                <Link
                  href="/checkout"
                  className="inline-flex items-center px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors mr-4"
                >
                  Erneut versuchen
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
                >
                  Support kontaktieren
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  )
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    }>
      <CheckoutSuccessContent />
    </Suspense>
  )
}
