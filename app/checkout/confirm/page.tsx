'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { CheckIcon, ArrowLeftIcon, CreditCardIcon } from '@heroicons/react/24/outline'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'

interface CartItem {
  id: string
  productId: string
  name: string
  type: 'VPS' | 'DEDICATED'
  price: number
  configuration: any
  quantity: number
}

interface Cart {
  items: CartItem[]
  total: number
  discount?: {
    code: string
    amount: number
  }
}

interface BillingInfo {
  firstName: string
  lastName: string
  email: string
  company?: string
  address: string
  city: string
  postalCode: string
  country: string
  vatNumber?: string
}

interface CheckoutData {
  cart: Cart
  billingInfo: BillingInfo
}

export default function CheckoutConfirmPage() {
  const router = useRouter()
  const [checkoutData, setCheckoutData] = useState<CheckoutData | null>(null)
  const [processing, setProcessing] = useState(false)
  const [orderComplete, setOrderComplete] = useState(false)
  const [orderNumber, setOrderNumber] = useState('')

  useEffect(() => {
    const data = sessionStorage.getItem('checkoutData')
    if (!data) {
      router.push('/checkout')
      return
    }
    
    try {
      setCheckoutData(JSON.parse(data))
    } catch (error) {
      console.error('Failed to parse checkout data:', error)
      router.push('/checkout')
    }
  }, [router])

  const processOrder = async () => {
    if (!checkoutData) return
    
    setProcessing(true)
    
    try {
      // Create services and invoices for each cart item
      const serviceResults = []
      
      for (const item of checkoutData.cart.items) {
        const response = await fetch('/api/services', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            productId: item.productId,
            name: item.name,
            configuration: item.configuration
          })
        })
        
        if (!response.ok) {
          throw new Error(`Failed to create service: ${item.name}`)
        }
        
        const result = await response.json()
        serviceResults.push(result)
      }
      
      // Clear cart
      await fetch('/api/cart', { method: 'DELETE' })
      
      // Generate order number and show success
      const mockOrderNumber = `ORD-${Date.now()}`
      setOrderNumber(mockOrderNumber)
      setOrderComplete(true)
      
      // Clear checkout data
      sessionStorage.removeItem('checkoutData')
      
    } catch (error) {
      console.error('Order processing failed:', error)
      alert(`Order failed: ${error instanceof Error ? error.message : 'Please try again.'}`)
    } finally {
      setProcessing(false)
    }
  }

  if (!checkoutData) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">Wird geladen...</div>
      </div>
    )
  }

  if (orderComplete) {
    return (
      <div className="min-h-screen bg-gray-900 text-white">
        <Navbar />
        
        {/* Success Message */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckIcon className="h-8 w-8 text-white" />
            </div>
            
            <h1 className="text-3xl font-bold mb-4">Bestellung bestätigt!</h1>
            <p className="text-gray-300 mb-2">Ihre Bestellung wurde eingereicht und eine Rechnung wurde erstellt.</p>
            <p className="text-lg font-semibold text-indigo-400 mb-2">Bestellung #{orderNumber}</p>
            <p className="text-amber-300 mb-8">Status: Zahlung ausstehend</p>
            
            <div className="bg-gray-800 rounded-lg p-6 mb-8">
              <h2 className="text-xl font-bold mb-4">Was kommt als nächstes?</h2>
              <div className="space-y-3 text-left">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">1</div>
                  <div>
                    <p className="font-medium">Rechnung erstellt</p>
                    <p className="text-gray-400 text-sm">Eine Rechnung wurde für Ihre Bestellung erstellt und wartet auf Zahlung.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">2</div>
                  <div>
                    <p className="font-medium">Guthaben zu Ihrem Konto hinzufügen</p>
                    <p className="text-gray-400 text-sm">Gehen Sie zu Ihrem Control Panel, um Guthaben hinzuzufügen (mindestens €5,00), um die Rechnung zu bezahlen.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">3</div>
                  <div>
                    <p className="font-medium">E-Mail-Bestätigung</p>
                    <p className="text-gray-400 text-sm">Sie erhalten eine Bestätigungs-E-Mail mit Bestelldetails an {checkoutData.billingInfo.email}</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">4</div>
                  <div>
                    <p className="font-medium">Service-Aktivierung</p>
                    <p className="text-gray-400 text-sm">Services werden automatisch aktiviert, nachdem die Rechnungszahlung eingegangen ist.</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex justify-center space-x-4">
              <Link
                href="/cp/account/addfund"
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-lg font-semibold transition-colors"
              >
                Guthaben hinzufügen, um Rechnung zu bezahlen
              </Link>
              <Link
                href="/cp"
                className="px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg font-semibold transition-colors"
              >
                Zum Control Panel
              </Link>
            </div>
          </div>
        </div>
        
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <Navbar />
      
      {/* Page Header */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <Link
            href="/checkout"
            className="inline-flex items-center text-gray-400 hover:text-white transition-colors mb-4"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Zurück zum Checkout
          </Link>
          <div className="flex items-center">
            <CreditCardIcon className="h-8 w-8 mr-3 text-indigo-400" />
            <h1 className="text-3xl font-bold">Bestellbestätigung</h1>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Order Summary */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-6">Bestellübersicht</h2>
            
            <div className="space-y-4 mb-6">
              {checkoutData.cart.items.map((item) => (
                <div key={item.id} className="flex justify-between items-center py-2 border-b border-gray-700">
                  <div>
                    <h3 className="font-semibold">{item.name}</h3>
                    <p className="text-gray-400 text-sm">{item.type} × {item.quantity}</p>
                  </div>
                  <span className="font-semibold">€{(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>

            {/* Dedicated Server Notice */}
            {checkoutData.cart.items.some(item => item.type === 'DEDICATED') && (
              <div className="bg-amber-900/30 border border-amber-500/50 rounded-lg p-4 mb-6">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <div className="w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center">
                      <span className="text-amber-900 text-sm font-bold">!</span>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-amber-300 mb-2">Wichtig: Dedizierter Server-Abonnement</h4>
                    <div className="text-amber-200 text-sm space-y-1">
                      <p>• <strong>Dauerhaftes Abonnement</strong>, das sich automatisch alle 30 Tage verlängert</p>
                      <p>• Muss <strong>mindestens 7 Tage vorher</strong> gekündigt werden, um den nächsten Abrechnungszyklus zu vermeiden</p>
                      <p>• Service bleibt bis zum Ende der aktuellen Abrechnungsperiode nach Kündigung aktiv</p>
                      <p>• Zahlungserinnerungen und Inkassoverfahren gelten für überfällige Rechnungen</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {checkoutData.cart.discount && (
              <div className="flex justify-between items-center py-2 border-b border-gray-700 text-green-400">
                <span>Rabatt ({checkoutData.cart.discount.code})</span>
                <span>-€{checkoutData.cart.discount.amount.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between items-center text-xl font-bold pt-4">
              <span>Gesamt:</span>
              <span>€{(checkoutData.cart.total || 0).toFixed(2)}</span>
            </div>

            {/* Billing Information Summary */}
            <div className="mt-8">
              <h3 className="text-lg font-bold mb-4">Rechnungsadresse</h3>
              <div className="text-gray-300 space-y-1">
                <p>{checkoutData.billingInfo.firstName} {checkoutData.billingInfo.lastName}</p>
                {checkoutData.billingInfo.company && <p>{checkoutData.billingInfo.company}</p>}
                <p>{checkoutData.billingInfo.address}</p>
                <p>{checkoutData.billingInfo.postalCode} {checkoutData.billingInfo.city}</p>
                <p>{checkoutData.billingInfo.country}</p>
                <p>{checkoutData.billingInfo.email}</p>
                {checkoutData.billingInfo.vatNumber && <p>USt-IdNr.: {checkoutData.billingInfo.vatNumber}</p>}
              </div>
            </div>
          </div>

          {/* Order Process Information */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-6">Bestellprozess</h2>
            
            <div className="space-y-4 mb-6">
              <div className="bg-blue-900/30 border border-blue-500/50 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                      <span className="text-blue-900 text-sm font-bold">i</span>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-blue-300 mb-2">Rechnungsbasierter Zahlungsprozess</h4>
                    <div className="text-blue-200 text-sm space-y-1">
                      <p>• Eine Rechnung wird für Ihre Bestellung erstellt</p>
                      <p>• Sie erhalten eine E-Mail mit Bestellbestätigung und Status &quot;Zahlung ausstehend&quot;</p>
                      <p>• Services werden nach Zahlungseingang bereitgestellt</p>
                      <p>• Sie müssen Guthaben zu Ihrem Konto hinzufügen, um Rechnungen zu bezahlen</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="bg-amber-900/30 border border-amber-500/50 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <div className="w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center">
                      <span className="text-amber-900 text-sm font-bold">!</span>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-amber-300 mb-2">Zahlungsanforderungen</h4>
                    <div className="text-amber-200 text-sm space-y-1">
                      <p>• Direkte Zahlung beim Checkout ist nicht verfügbar</p>
                      <p>• Sie müssen zuerst Guthaben zu Ihrem Konto hinzufügen (mindestens €5,00)</p>
                      <p>• Guthaben kann nur in €0,10-Schritten hinzugefügt werden</p>
                      <p>• Alle hinzugefügten Guthaben sind nicht erstattungsfähig</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-700 rounded-lg p-4 mb-6">
              <div className="flex items-center space-x-2 text-sm text-gray-300">
                <CheckIcon className="h-4 w-4 text-green-400 flex-shrink-0" />
                <span>Rechnung wird sofort nach Bestellbestätigung erstellt</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-300 mt-1">
                <CheckIcon className="h-4 w-4 text-green-400 flex-shrink-0" />
                <span>E-Mail-Bestätigung wird mit Bestelldetails gesendet</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-between items-center">
              <Link
                href="/checkout"
                className="flex items-center text-gray-400 hover:text-white transition-colors"
              >
                <ArrowLeftIcon className="h-4 w-4 mr-2" />
                Zurück zum Checkout
              </Link>
              
              <button
                onClick={processOrder}
                disabled={processing}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 rounded-lg font-semibold transition-colors flex items-center space-x-2"
              >
                {processing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Wird verarbeitet...</span>
                  </>
                ) : (
                  <>
                    <CheckIcon className="h-4 w-4" />
                    <span>Rechnung erstellen & Bestellung bestätigen</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  )
}