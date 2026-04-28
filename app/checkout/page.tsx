'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  ArrowLeftIcon, 
  ShoppingCartIcon, 
  TrashIcon, 
  PlusIcon, 
  MinusIcon,
  CheckIcon,
  UserIcon,
  CreditCardIcon,
  DocumentTextIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import AddressSelector from '../components/AddressSelector'
import { useCSRF } from '@/lib/hooks/useCSRF'
import Image from 'next/image'

interface CartItem {
  id: string
  productId: string
  name: string
  type: 'VPS' | 'DEDICATED'
  price: number
  setupFee: number
  totalCost: number
  configuration: any
  quantity: number
  pricingBreakdown?: {
    basePrice: number
    ramCost: number
    cpuCost: number
    storageCost: number
    ipv4Cost: number
    ipv4SetupFee: number
    virtualizationSurcharge: number
    internetSpeedCost?: number
  }
  createdAt: string
}

interface Cart {
  items: CartItem[]
  subtotal: number
  setupFees: number
  total: number
  totalWithSetup: number
  itemCount: number
  discount?: {
    id: string
    code: string
    type: 'PERCENTAGE' | 'FIXED_AMOUNT'
    value: number
    description?: string
    discountAmount: number
  }
}

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  company?: string
  balance: number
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

interface Address {
  id?: string
  firstName: string
  lastName: string
  company?: string
  address: string
  city: string
  postalCode: string
  country: string
  vatNumber?: string
  isDefault?: boolean
}

type CheckoutStep = 'login' | 'review' | 'billing' | 'payment' | 'confirmation'

const steps = [
  { id: 'login', name: 'Konto', icon: UserIcon, description: 'Anmelden oder Konto erstellen' },
  { id: 'review', name: 'Überprüfung', icon: ShoppingCartIcon, description: 'Bestellung überprüfen' },
  { id: 'billing', name: 'Rechnungsdaten', icon: DocumentTextIcon, description: 'Rechnungsinformationen' },
  { id: 'payment', name: 'Zahlung', icon: CreditCardIcon, description: 'Zahlungsmethode' },
  { id: 'confirmation', name: 'Bestätigung', icon: CheckCircleIcon, description: 'Bestellbestätigung' }
]

export default function CheckoutPage() {
  const router = useRouter()
  const { secureRequest } = useCSRF()
  const [currentStep, setCurrentStep] = useState<CheckoutStep>('login')
  const [cart, setCart] = useState<Cart>({ 
    items: [], 
    subtotal: 0, 
    setupFees: 0,
    total: 0, 
    totalWithSetup: 0,
    itemCount: 0
  })
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [billingInfo, setBillingInfo] = useState<BillingInfo>({
    firstName: '',
    lastName: '',
    email: '',
    company: '',
    address: '',
    city: '',
    postalCode: '',
    country: 'Germany',
    vatNumber: ''
  })
  const [discountCode, setDiscountCode] = useState('')
  const [discountLoading, setDiscountLoading] = useState(false)
  const [discountError, setDiscountError] = useState('')
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('')

  // Load user profile and cart on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load user profile
        const userResponse = await fetch('/api/account/profile')
        if (userResponse.ok) {
          const userData = await userResponse.json()
          if (userData.user) {
            console.log('Loaded user data:', userData.user)
            console.log('User balance:', userData.user.balance)
            setUser(userData.user)
            setBillingInfo(prev => ({
              ...prev,
              firstName: userData.user.firstName || '',
              lastName: userData.user.lastName || '',
              email: userData.user.email || ''
            }))
          }
        } else {
          console.error('Failed to load user profile:', userResponse.status)
        }

        // Load cart
        const cartResponse = await fetch('/api/cart/v2')
        if (cartResponse.ok) {
          const cartData = await cartResponse.json()
          if (cartData.success) {
            setCart(cartData.cart)
            // If cart is empty, redirect to home
            if (cartData.cart.items.length === 0) {
              router.push('/')
              return
            }
            // If user is logged in, skip login step
            if (userResponse.ok) {
              setCurrentStep('review')
            }
          }
        }
      } catch (error) {
        console.error('Failed to load data:', error)
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [router])

  // Auto-select payment method when user balance changes (only on initial load)
  useEffect(() => {
    if (!selectedPaymentMethod) {
      if (user && typeof user.balance === 'number' && user.balance >= (cart.totalWithSetup || cart.total)) {
        setSelectedPaymentMethod('balance')
        console.log('Auto-selected balance payment method')
      } else {
        setSelectedPaymentMethod('mollie')
        console.log('Auto-selected mollie payment method')
      }
    }
  }, [user, cart.totalWithSetup, cart.total, selectedPaymentMethod])

  const fetchCart = async () => {
    try {
      const response = await fetch('/api/cart/v2')
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setCart(data.cart)
        }
      }
    } catch (error) {
      console.error('Failed to fetch cart:', error)
    }
  }

  const updateCartItem = async (itemId: string, quantity: number) => {
    const item = cart.items.find(item => item.id === itemId)
    
    if (item && item.type === 'DEDICATED') {
      return
    }
    
    try {
      const response = await fetch('/api/cart/v2', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, quantity })
      })
      
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setCart(data.cart)
        }
      }
    } catch (error) {
      console.error('Failed to update cart:', error)
    }
  }

  const removeCartItem = (itemId: string) => {
    updateCartItem(itemId, 0)
  }

  const handleLogin = () => {
    // Redirect to login page
    router.push('/login?redirect=/checkout')
  }

  const handleRegister = () => {
    // Redirect to register page
    router.push('/register?redirect=/checkout')
  }

  const handleStepChange = (step: CheckoutStep) => {
    // Only allow going forward or back to previous steps
    const currentIndex = steps.findIndex(s => s.id === currentStep)
    const targetIndex = steps.findIndex(s => s.id === step)
    
    if (targetIndex <= currentIndex + 1) {
      setCurrentStep(step)
    }
  }

  const handleBillingSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Check if address is selected
    if (!selectedAddress) {
      alert('Bitte wählen Sie eine Adresse aus.')
      return
    }

    // Set selected address as default if no default is set
    try {
      const response = await fetch('/api/addresses')
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          const hasDefault = data.addresses.some((addr: any) => addr.isDefault)
          if (!hasDefault && selectedAddress.id) {
            // Set selected address as default
            await fetch(`/api/addresses/${selectedAddress.id}/default`, {
              method: 'POST'
            })
          }
        }
      }
    } catch (error) {
      console.error('Error setting default address:', error)
      // Continue anyway, this is not critical
    }
    
    setCurrentStep('payment')
  }

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setCurrentStep('confirmation')
  }

  const handlePlaceOrder = async () => {
    if (!user) {
      setCurrentStep('login')
      return
    }

    try {
      setLoading(true)
      
      console.log('Selected payment method:', selectedPaymentMethod)
      console.log('User balance:', user.balance)
      console.log('Cart total:', cart.totalWithSetup || cart.total)
      
      // Handle balance payment differently (no redirect needed)
      if (selectedPaymentMethod === 'balance') {
        const response = await secureRequest('/api/payments/balance/create', {
          method: 'POST',
          body: JSON.stringify({
            cart,
            billingInfo,
            discountCode: discountCode || null
          })
        })

        const data = await response.json()

        console.log('Balance payment response:', data)

        if (data.success) {
          // Store payment ID for success page
          if (data.paymentId) {
            localStorage.setItem('lastPaymentId', data.paymentId)
          }
          // Direct redirect to success page (no external payment needed)
          window.location.href = data.redirect || `/checkout/success?paymentId=${data.paymentId}`
        } else {
          console.error('Balance payment failed:', data)
          throw new Error(data.error || data.details || 'Zahlung mit Guthaben fehlgeschlagen')
        }
      } else {
        // Create payment based on selected method using secure request with CSRF token
        const response = await secureRequest(`/api/payments/${selectedPaymentMethod}/create`, {
          method: 'POST',
          body: JSON.stringify({
            cart,
            billingInfo,
            discountCode: discountCode || null,
            returnUrl: '/checkout/success',
            cancelUrl: '/checkout/cancel'
          })
        })

        const data = await response.json()

        if (data.success) {
          // Store payment ID for success page lookup
          if (data.paymentId) {
            localStorage.setItem('lastPaymentId', data.paymentId)
          }
          // Redirect to payment provider checkout
          window.location.href = data.payment.checkoutUrl
        } else {
          throw new Error(data.error || 'Payment creation failed')
        }
      }
    } catch (error) {
      console.error('Order processing failed:', error)
      alert(`Order failed: ${error instanceof Error ? error.message : 'Please try again.'}`)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Checkout wird geladen...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link 
            href="/" 
            className="inline-flex items-center text-gray-400 hover:text-gray-300 mb-4"
          >
            <ArrowLeftIcon className="w-4 h-4 mr-2" />
            Zurück zum Einkaufen
          </Link>
          <h1 className="text-3xl font-bold text-white">Checkout</h1>
          <p className="text-gray-400 mt-2">Vervollständigen Sie Ihre Bestellung in wenigen einfachen Schritten</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => {
              const isActive = step.id === currentStep
              const isCompleted = steps.findIndex(s => s.id === currentStep) > index
              const Icon = step.icon
              
              return (
                <div key={step.id} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <button
                      onClick={() => handleStepChange(step.id as CheckoutStep)}
                      disabled={!isActive && !isCompleted}
                      className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-colors ${
                        isCompleted
                          ? 'bg-green-600 border-green-600 text-white'
                          : isActive
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-gray-700 border-gray-600 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckIcon className="w-6 h-6" />
                      ) : (
                        <Icon className="w-6 h-6" />
                      )}
                    </button>
                    <div className="mt-2 text-center">
                      <p className={`text-sm font-medium ${
                        isActive ? 'text-indigo-400' : isCompleted ? 'text-green-400' : 'text-gray-500'
                      }`}>
                        {step.name}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">{step.description}</p>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-4 ${
                      isCompleted ? 'bg-green-600' : 'bg-gray-700'
                    }`} />
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {currentStep === 'login' && (
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-white mb-4">Konto erforderlich</h2>
                <p className="text-gray-400 mb-6">
                  Bitte melden Sie sich in Ihrem Konto an oder erstellen Sie ein neues, um mit Ihrer Bestellung fortzufahren.
                </p>
                <div className="space-y-4">
                  <button
                    onClick={handleLogin}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                  >
                    Anmelden
                  </button>
                  <button
                    onClick={handleRegister}
                    className="w-full bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                  >
                    Konto erstellen
                  </button>
                </div>
              </div>
            )}

            {currentStep === 'review' && (
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-white mb-4">Bestellung überprüfen</h2>
                <div className="space-y-4">
                  {cart.items.map((item) => (
                    <div key={item.id} className="border border-gray-700 rounded-lg p-4">
                      <div className="space-y-3">
                        {/* Header with title and controls */}
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="text-lg font-medium text-white">
                              {item.type === 'VPS' ? 'VPS Server' : 'Dedizierter Server'}
                            </h3>
                            <p className="text-sm text-gray-400">
                              {item.configuration.cpuFamily?.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) || 'Unbekannte CPU'}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => updateCartItem(item.id, item.quantity - 1)}
                              className="p-1 bg-gray-700 hover:bg-gray-600 rounded text-gray-300"
                            >
                              <MinusIcon className="w-4 h-4" />
                            </button>
                            <span className="w-8 text-center text-white">{item.quantity}</span>
                            <button
                              onClick={() => updateCartItem(item.id, item.quantity + 1)}
                              disabled={item.type === 'DEDICATED'}
                              className="p-1 bg-gray-700 hover:bg-gray-600 rounded text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-gray-700"
                              title={item.type === 'DEDICATED' ? 'Die Anzahl dedizierter Server kann nicht erhöht werden' : ''}
                            >
                              <PlusIcon className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => removeCartItem(item.id)}
                              className="p-1 text-red-400 hover:text-red-300 ml-2"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Configuration Details */}
                        <div className="bg-gray-700/30 rounded-lg p-3 space-y-2">
                          <div className="grid grid-cols-2 gap-2 text-sm">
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
                            <div className="flex justify-between text-sm pt-1 border-t border-gray-600">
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
                                <span className="text-sm text-orange-400">
                                  +€{item.setupFee.toFixed(2)} Einrichtung
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-500">
                              Gesamt: €{(item.totalCost || 0).toFixed(2)} erster Monat
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => setCurrentStep('billing')}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                  >
                    Weiter zu Rechnungsdaten
                  </button>
                </div>
              </div>
            )}

            {currentStep === 'billing' && (
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-white mb-4">Rechnungsinformationen</h2>
                <p className="text-gray-400 text-sm mb-6">
                  Wählen Sie eine Ihrer gespeicherten Adressen aus. Sie können Adressen in Ihren Profil-Einstellungen verwalten.
                </p>
                
                <AddressSelector
                  selectedAddress={selectedAddress}
                  onAddressSelect={(address) => {
                    setSelectedAddress(address)
                    setBillingInfo({
                      ...address,
                      email: '' // Address doesn't have email, so we set it to empty
                    })
                  }}
                  onAddressChange={(address) => {
                    setSelectedAddress(address)
                    setBillingInfo({
                      ...address,
                      email: '' // Address doesn't have email, so we set it to empty
                    })
                  }}
                  allowAddNew={true}
                  className="mb-6"
                />


                {/* Continue Button when address is selected */}
                {selectedAddress && (
                  <div className="flex justify-between pt-4">
                    <button
                      type="button"
                      onClick={() => setCurrentStep('review')}
                      className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
                    >
                      Zurück
                    </button>
                    <button
                      onClick={handleBillingSubmit}
                      className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-colors"
                    >
                      Weiter zur Zahlung
                    </button>
                  </div>
                )}
              </div>
            )}

            {currentStep === 'payment' && (
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-white mb-4">Zahlungsmethode</h2>
                <p className="text-gray-400 text-sm mb-6">
                  Wählen Sie Ihre bevorzugte Zahlungsmethode. Sie werden zu einer sicheren Zahlungsseite weitergeleitet, um Ihren Kauf abzuschließen.
                </p>
                
                {/* Debug Info */}
                {process.env.NODE_ENV === 'development' && (
                  <div className="bg-yellow-900/20 border border-yellow-600 rounded p-3 mb-4 text-xs">
                    <p className="text-yellow-400 font-bold mb-1">Debug Info:</p>
                    <p className="text-yellow-300">User Balance: €{user?.balance?.toFixed(2) ?? 'undefined'}</p>
                    <p className="text-yellow-300">Cart Total: €{(cart.totalWithSetup || cart.total).toFixed(2)}</p>
                    <p className="text-yellow-300">Balance available: {user && typeof user.balance === 'number' && user.balance >= (cart.totalWithSetup || cart.total) ? 'YES' : 'NO'}</p>
                    <p className="text-yellow-300">Selected method: {selectedPaymentMethod}</p>
                  </div>
                )}
                <form onSubmit={handlePaymentSubmit} className="space-y-4">
                  <div className="space-y-3">
                    {user && typeof user.balance === 'number' && user.balance >= (cart.totalWithSetup || cart.total) && (
                      <label className="flex items-center p-4 border border-gray-600 rounded-lg cursor-pointer hover:bg-gray-700">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="balance"
                          checked={selectedPaymentMethod === 'balance'}
                          onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                          className="mr-3"
                        />
                        <div className="flex-1">
                          <p className="text-white font-medium">Mit Guthaben bezahlen</p>
                          <p className="text-sm text-gray-400">
                            Verfügbares Guthaben: €{user.balance.toFixed(2)}
                          </p>
                        </div>
                      </label>
                    )}

                    <label className="flex items-center p-4 border border-gray-600 rounded-lg cursor-pointer hover:bg-gray-700">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="mollie"
                        checked={selectedPaymentMethod === 'mollie'}
                        onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                        className="mr-3"
                      />
                      <div className="flex items-center w-full">
                        <div>
                          <Image className="w-16" style={{ objectFit: "contain" }} src="mollie-logo.svg" alt="Mollie" width={16} height={16} />
                        </div>
                        <div className="flex-1" />
                        <div className="flex gap-2 flex-wrap justify-end">
                          <Image className="w-10" style={{ objectFit: "contain" }} src="apple-pay.svg" alt="Apple Pay" width={10} height={10} />
                          <Image className="w-10" style={{ objectFit: "contain" }} src="google-pay.svg" alt="Google Pay" width={10} height={10} />
                          <Image className="w-10" style={{ objectFit: "contain" }} src="sepa.svg" alt="SEPA Überweisung" width={10} height={10} />
                          <Image className="w-10" style={{ objectFit: "contain" }} src="mastercard.svg" alt="Mastercard" width={10} height={10} />
                          <Image className="w-10" style={{ objectFit: "contain" }} src="visa.svg" alt="Visa" width={10} height={10} />
                          <Image className="w-10" style={{ objectFit: "contain" }} src="paypal.svg" alt="PayPal" width={10} height={10} />
                          <Image className="w-10" style={{ objectFit: "contain" }} src="paysafecard.svg" alt="Paysafecard" width={10} height={10} />
                        </div>
                      </div>
                    </label>
                    
                    {user && typeof user.balance === 'number' && user.balance < (cart.totalWithSetup || cart.total) && (
                      <div className="p-4 border border-gray-600 rounded-lg bg-gray-800/50 opacity-60">
                        <div className="flex items-center">
                          <div className="w-6 h-6 mr-3 bg-gray-600 rounded flex items-center justify-center">
                            <span className="text-white text-xs font-bold">€</span>
                          </div>
                          <div className="flex-1">
                            <p className="text-gray-400 font-medium">Mit Guthaben bezahlen (nicht verfügbar)</p>
                            <p className="text-sm text-gray-500">
                              Verfügbares Guthaben: €{user.balance.toFixed(2)} - Benötigt: €{(cart.totalWithSetup || cart.total).toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  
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
                          <p>Ihre Zahlung wird sicher von unseren vertrauenswürdigen Zahlungspartnern verarbeitet. Wir unterstützen alle gängigen Zahlungsmethoden einschließlich:</p>
                          <ul className="mt-2 list-disc list-inside space-y-1">
                            <li>Kreditkarten (Visa, Mastercard, American Express)</li>
                            <li>iDEAL (Niederlande)</li>
                            <li>SEPA-Lastschrift</li>
                            <li>PayPal</li>
                            <li>Bancontact, Sofort und mehr</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between pt-4">
                    <button
                      type="button"
                      onClick={() => setCurrentStep('billing')}
                      className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
                    >
                      Zurück
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-colors"
                    >
                      Weiter zur Bestätigung
                    </button>
                  </div>
                </form>
              </div>
            )}

            {currentStep === 'confirmation' && (
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-white mb-4">Bestellbestätigung</h2>
                <div className="space-y-4">
                  <div className="bg-green-900/20 border border-green-700 rounded-lg p-4">
                    <div className="flex items-center">
                      <CheckCircleIcon className="w-6 h-6 text-green-400 mr-3" />
                      <div>
                        <h3 className="text-green-400 font-semibold">Bereit, Ihre Bestellung aufzugeben</h3>
                        <p className="text-green-300 text-sm">
                          Überprüfen Sie Ihre Bestelldetails und klicken Sie auf &quot;Bestellung aufgeben&quot;, um Ihren Kauf abzuschließen.
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <h3 className="text-lg font-medium text-white">Bestellübersicht</h3>
                    {cart.items.map((item) => (
                      <div key={item.id} className="flex justify-between items-center py-2 border-b border-gray-700">
                        <div>
                          <p className="text-white">{item.name}</p>
                          <p className="text-sm text-gray-400">Anzahl: {item.quantity}</p>
                        </div>
                        <p className="text-white font-medium">€{(item.totalCost || 0).toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="flex justify-between pt-6">
                    <button
                      onClick={() => setCurrentStep('payment')}
                      className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
                    >
                      Zurück
                    </button>
                    <button
                      onClick={handlePlaceOrder}
                      className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition-colors"
                    >
                      Bestellung aufgeben
                    </button>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-lg p-6 sticky top-8">
              <h3 className="text-lg font-semibold text-white mb-4">Bestellübersicht</h3>
              
              <div className="space-y-3">
                {cart.items.map((item) => (
                  <div key={item.id} className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="text-white text-sm">{item.name}</p>
                      <p className="text-gray-400 text-xs">Anzahl: {item.quantity}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-white text-sm">€{(item.totalCost || 0).toFixed(2)}</p>
                      <p className="text-gray-400 text-xs">erster Monat</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-700 pt-4 mt-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-300">Monatlicher Gesamtbetrag:</span>
                  <span className="text-white">€{(cart.total || 0).toFixed(2)}</span>
                </div>
                {cart.setupFees > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-300">Einrichtungsgebühren:</span>
                    <span className="text-orange-400">€{cart.setupFees.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-semibold border-t border-gray-600 pt-2">
                  <span className="text-white">Gesamt:</span>
                  <span className="text-indigo-400">€{(cart.totalWithSetup || 0).toFixed(2)}</span>
                </div>
                <p className="text-xs text-gray-500 text-center">
                  Erster Monat: €{(cart.totalWithSetup || 0).toFixed(2)} • Dann: €{(cart.total || 0).toFixed(2)}/Monat
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}