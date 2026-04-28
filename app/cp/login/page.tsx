'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { useUser } from '@/lib/hooks';
import { hashPasswordClient } from '@/lib/crypto-utils';

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showTwoFactor, setShowTwoFactor] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useUser();
  const isMountedRef = useRef(true);
  const redirectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      // Read the current value at cleanup time, not at setup time
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current);
        redirectTimeoutRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    // Check for success/error messages from URL params
    const verified = searchParams.get('verified');
    const urlError = searchParams.get('error');
    
    if (verified === 'true') {
      setSuccessMessage('E-Mail erfolgreich verifiziert! Sie können sich jetzt in Ihr Konto einloggen.');
    } else if (urlError) {
      // Map error codes to user-friendly messages
      const errorMessages: Record<string, string> = {
        'verification_failed': 'E-Mail-Verifizierung fehlgeschlagen. Bitte versuchen Sie es erneut oder kontaktieren Sie den Support.',
        'missing_token': 'Verifizierungs-Token fehlt. Bitte verwenden Sie den Link aus Ihrer E-Mail.',
        'invalid_token': 'Ungültiger Verifizierungs-Token. Bitte fordern Sie einen neuen Link an.',
        'invalid_token_type': 'Ungültiger Token-Typ. Bitte verwenden Sie den richtigen Verifizierungslink.',
        'token_expired': 'Der Verifizierungs-Link ist abgelaufen. Bitte fordern Sie einen neuen Link an.'
      };
      setError(errorMessages[urlError] || 'Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.');
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMountedRef.current) return;
    
    setError('');
    setIsLoading(true);

    try {
      // Hash password client-side before sending to server
      // This ensures the server never sees the plaintext password
      const passwordHash = await hashPasswordClient(password);
      
      console.log('[LOGIN DEBUG] Client-side hash created:', {
        originalLength: password.length,
        hashLength: passwordHash.length,
        hashPreview: passwordHash.substring(0, 10) + '...'
      });
      
      const result = await login(email, passwordHash, twoFactorCode || undefined);
      
      if (!isMountedRef.current) return;
      
      if (result.success) {
        // Redirect immediately - router.push handles the transition
        router.push('/cp');
      } else {
        if (result.error?.includes('2FA') || result.error?.includes('two-factor')) {
          setShowTwoFactor(true);
          setError('Bitte geben Sie Ihren Zwei-Faktor-Authentifizierungscode ein.');
        } else {
          setError(result.error || 'Anmeldung fehlgeschlagen');
        }
        setIsLoading(false);
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      setError('Ein unerwarteter Fehler ist aufgetreten');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <div className="flex justify-center">
            <Link href="/">
              <Image
                className="h-12 w-auto"
                src="/logo.svg"
                alt="Elizon"
                width={48}
                height={48}
              />
            </Link>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-100">
            In Ihr Konto einloggen
          </h2>
          <p className="mt-2 text-center text-sm text-gray-400">
            Oder{' '}
            <Link href="/" className="font-medium text-indigo-400 hover:text-indigo-300">
              zurück zur Startseite
            </Link>
          </p>
        </div>

        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-8 border border-gray-700/50 shadow-2xl">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {successMessage && (
              <div className="bg-green-900/20 border border-green-700/50 rounded-lg p-4">
                <p className="text-green-400 text-sm">{successMessage}</p>
              </div>
            )}
            
            {error && (
              <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300">
                E-Mail-Adresse
              </label>
              <div className="mt-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="appearance-none relative block w-full px-3 py-2 border border-gray-600 bg-gray-700/50 placeholder-gray-400 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm"
                  placeholder="Geben Sie Ihre E-Mail ein"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-300">
                Passwort
              </label>
              <div className="mt-1 relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="appearance-none relative block w-full px-3 py-2 pr-10 border border-gray-600 bg-gray-700/50 placeholder-gray-400 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm"
                  placeholder="Geben Sie Ihr Passwort ein"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-5 w-5 text-gray-400" />
                  ) : (
                    <EyeIcon className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            {showTwoFactor && (
              <div>
                <label htmlFor="twoFactorCode" className="block text-sm font-medium text-gray-300">
                  Zwei-Faktor-Authentifizierungscode
                </label>
                <div className="mt-1">
                  <input
                    id="twoFactorCode"
                    name="twoFactorCode"
                    type="text"
                    required
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value)}
                    className="appearance-none relative block w-full px-3 py-2 border border-gray-600 bg-gray-700/50 placeholder-gray-400 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm"
                    placeholder="6-stelliger Code eingeben"
                    maxLength={6}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="text-sm">
                <Link
                  href="/cp/password-reset"
                  className="font-medium text-indigo-400 hover:text-indigo-300"
                >
                  Passwort vergessen?
                </Link>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <div className="animate-spin -ml-1 mr-3 h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                    Anmeldung läuft...
                  </div>
                ) : (
                  'Anmelden'
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-400">
            Noch kein Konto?{' '}
            <Link href="/cp/signup" className="font-medium text-indigo-400 hover:text-indigo-300">
              Konto erstellen
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="animate-spin h-8 w-8 border-2 border-indigo-600 border-t-transparent rounded-full"></div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}