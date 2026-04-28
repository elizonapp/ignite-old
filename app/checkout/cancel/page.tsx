'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { XCircleIcon, ArrowRightIcon } from '@heroicons/react/24/outline'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'

function CheckoutCancelContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [paymentId, setPaymentId] = useState<string | null>(null)

  useEffect(() => {
    const id = searchParams.get('paymentId')
    setPaymentId(id)
  }, [searchParams])

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center">
          <div className="bg-yellow-900/20 border border-yellow-700 rounded-lg p-8">
            <XCircleIcon className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-yellow-400 mb-4">Zahlung storniert</h1>
            <p className="text-yellow-300 mb-6">
              Ihre Zahlung wurde storniert. Ihrem Konto wurden keine Gebühren belastet.
            </p>
            
            {paymentId && (
              <div className="bg-gray-800 rounded-lg p-6 mb-6 text-left">
                <h2 className="text-xl font-semibold text-white mb-4">Zahlungsdetails</h2>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Zahlungs-ID:</span>
                    <span className="text-white font-mono">{paymentId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Status:</span>
                    <span className="text-yellow-400 font-semibold">Storniert</span>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <Link
                href="/checkout"
                className="inline-flex items-center px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-colors mr-4"
              >
                Erneut versuchen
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
        </div>
      </div>

      <Footer />
    </div>
  )
}

export default function CheckoutCancelPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    }>
      <CheckoutCancelContent />
    </Suspense>
  )
}
