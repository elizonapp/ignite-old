'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '@/lib/hooks'
import Image from 'next/image'

interface TwoFactorSetupData {
  qrCode: string
  secret: string
  backupCodes: string[]
}

export default function TwoFactorSetupPage() {
  const [setupData, setSetupData] = useState<TwoFactorSetupData | null>(null)
  const [verificationCode, setVerificationCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [showBackupCodes, setShowBackupCodes] = useState(false)
  
  const router = useRouter()
  const { user } = useUser()

  useEffect(() => {
    if (!user) {
      router.push('/cp/login')
      return
    }
    setupTwoFactor()
  }, [user, router])

  const setupTwoFactor = async () => {
    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/2fa/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include'
      })

      const data = await response.json()

      if (response.ok) {
        setSetupData(data.data)
      } else {
        setError(data.error || '2FA-Einrichtung fehlgeschlagen')
      }
    } catch (error) {
      setError('Netzwerkfehler. Bitte versuchen Sie es erneut.')
    } finally {
      setIsLoading(false)
    }
  }

  const verifyAndEnable = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsVerifying(true)
    setError('')

    try {
      const response = await fetch('/api/auth/2fa/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: verificationCode }),
        credentials: 'include'
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(true)
        setShowBackupCodes(true)
        // Refresh user data would happen here if needed
      } else {
        setError(data.error || 'Ungültiger Bestätigungscode')
      }
    } catch (error) {
      setError('Netzwerkfehler. Bitte versuchen Sie es erneut.')
    } finally {
      setIsVerifying(false)
    }
  }

  const copyBackupCodes = () => {
    if (setupData?.backupCodes) {
      navigator.clipboard.writeText(setupData.backupCodes.join('\n'))
    }
  }

  const downloadBackupCodes = () => {
    if (setupData?.backupCodes) {
      const element = document.createElement('a')
      const file = new Blob([setupData.backupCodes.join('\n')], { type: 'text/plain' })
      element.href = URL.createObjectURL(file)
      element.download = 'elizon-2fa-backup-codes.txt'
      document.body.appendChild(element)
      element.click()
      document.body.removeChild(element)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mx-auto"></div>
          <p className="mt-4 text-gray-400">2FA wird eingerichtet...</p>
        </div>
      </div>
    )
  }

  if (success && showBackupCodes) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 text-green-400">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="mt-6 text-3xl font-bold text-gray-100">
              2FA erfolgreich aktiviert!
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              Speichern Sie Ihre Backup-Codes an einem sicheren Ort
            </p>
          </div>

          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Backup-Codes</h3>
            <div className="bg-gray-900 p-4 rounded font-mono text-sm text-gray-300">
              {setupData?.backupCodes?.map((code, index) => (
                <div key={index} className="py-1">{code}</div>
              ))}
            </div>
            <div className="mt-4 flex space-x-3">
              <button
                onClick={copyBackupCodes}
                className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-lg hover:bg-gray-600 text-sm"
              >
                Codes kopieren
              </button>
              <button
                onClick={downloadBackupCodes}
                className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm"
              >
                Herunterladen
              </button>
            </div>
            <p className="mt-3 text-xs text-gray-500">
              Speichern Sie diese Codes sicher. Sie können sie verwenden, um auf Ihr Konto zuzugreifen, wenn Sie Ihr Authenticator-Gerät verlieren.
            </p>
          </div>

          <div className="text-center">
            <button
              onClick={() => router.push('/cp/account')}
              className="font-medium text-indigo-400 hover:text-indigo-300"
            >
              Zum Konto weiterleiten
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-bold text-gray-100">
            Zwei-Faktor-Authentifizierung einrichten
          </h2>
          <p className="mt-2 text-center text-sm text-gray-400">
            Sichern Sie Ihr Konto mit einer zusätzlichen Schutzebene
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {setupData && (
          <div className="space-y-6">
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-lg font-medium text-gray-100 mb-4">Schritt 1: QR-Code scannen</h3>
              <div className="flex justify-center mb-4">
                <Image 
                  src={setupData.qrCode} 
                  alt="2FA QR Code" 
                  width={200}
                  height={200}
                  className="border-4 border-white rounded-lg"
                />
              </div>
              <p className="text-sm text-gray-400 text-center">
                Scannen Sie diesen QR-Code mit Ihrer Authenticator-App (Google Authenticator, Authy, etc.)
              </p>
            </div>

            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-lg font-medium text-gray-100 mb-4">Manuelle Einrichtung</h3>
              <p className="text-sm text-gray-400 mb-2">
                If you can&apos;t scan the QR code, enter this secret key manually:
              </p>
              <div className="bg-gray-900 p-3 rounded font-mono text-sm text-gray-300 break-all">
                {setupData.secret}
              </div>
            </div>

            <form onSubmit={verifyAndEnable} className="space-y-4">
              <div>
                <label htmlFor="verificationCode" className="block text-sm font-medium text-gray-300">
                  Step 2: Enter Verification Code
                </label>
                <div className="mt-1">
                  <input
                    id="verificationCode"
                    name="verificationCode"
                    type="text"
                    required
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    className="appearance-none relative block w-full px-3 py-2 border border-gray-600 bg-gray-700/50 placeholder-gray-400 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm text-center"
                    placeholder="Enter 6-digit code"
                    maxLength={6}
                    pattern="[0-9]{6}"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Enter the 6-digit code from your authenticator app
                </p>
              </div>

              <button
                type="submit"
                disabled={isVerifying || verificationCode.length !== 6}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isVerifying ? 'Verifying...' : 'Enable 2FA'}
              </button>
            </form>
          </div>
        )}

        <div className="text-center">
          <button
            onClick={() => router.push('/cp/account')}
            className="font-medium text-indigo-400 hover:text-indigo-300"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}