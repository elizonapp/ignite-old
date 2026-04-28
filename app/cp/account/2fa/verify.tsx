'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function TwoFactorVerifyPage() {
  const [code, setCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      // This will be used by the login flow
      // The actual verification happens in the login API endpoint
      router.push(`/cp/login?code=${code}`)
    } catch (error) {
      setError('Netzwerkfehler. Bitte versuchen Sie es erneut.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6)
    setCode(value)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-bold text-gray-100">
            Zwei-Faktor-Authentifizierung
          </h2>
          <p className="mt-2 text-center text-sm text-gray-400">
            Geben Sie den 6-stelligen Code aus Ihrer Authentifizierungs-App ein
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="code" className="block text-sm font-medium text-gray-300">
              Authentifizierungscode
            </label>
            <div className="mt-1">
              <input
                id="code"
                name="code"
                type="text"
                required
                value={code}
                onChange={handleInputChange}
                className="appearance-none relative block w-full px-3 py-2 border border-gray-600 bg-gray-700/50 placeholder-gray-400 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm text-center text-2xl tracking-widest"
                placeholder="000000"
                maxLength={6}
                autoComplete="one-time-code"
              />
            </div>
            <p className="mt-2 text-xs text-gray-500 text-center">
              Geben Sie den 6-stelligen Code aus Ihrer Authentifizierungs-App ein
            </p>
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading || code.length !== 6}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Verifizieren...' : 'Verifizieren'}
            </button>
          </div>

          <div className="text-center space-y-2">
            <p className="text-sm text-gray-400">
              Haben Sie keinen Zugriff auf Ihre Authentifizierungs-App?
            </p>
            <button
              type="button"
              className="font-medium text-indigo-400 hover:text-indigo-300"
              onClick={() => {
                // TODO: Implement backup code verification
                alert('Backup-Code-Verifizierung noch nicht implementiert')
              }}
            >
              Backup-Code verwenden
            </button>
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={() => router.push('/cp/login')}
              className="font-medium text-indigo-400 hover:text-indigo-300"
            >
              Zurück zur Anmeldung
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}