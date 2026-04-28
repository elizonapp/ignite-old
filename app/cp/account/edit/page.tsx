"use client"

import React, { useState, useEffect } from "react";
import CPLayout from '@/app/cp/components/layout/CPLayout';
import Card from '@/app/cp/components/ui/Card';
import Button from '@/app/cp/components/ui/Button';
import { useCSRF } from "@/lib/hooks/useCSRF";
import { LoadingState } from "../../components/LoadingStates";
import { hashPasswordClient } from '@/lib/crypto-utils';
import { 
  UserIcon,
  EnvelopeIcon,
  ShieldCheckIcon,
  CurrencyEuroIcon,
  CalendarIcon,
  KeyIcon,
  CogIcon,
  CreditCardIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  MapPinIcon,
  StarIcon
} from '@heroicons/react/24/outline';
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation';
import Link from 'next/link';

interface UserProfile {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  role: string;
  balance: number;
  isEmailVerified: boolean;
  createdAt: string;
  twoFactor?: {
    isEnabled: boolean;
  } | null;
}

export default function EditAccountPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Edit states
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  
  // Form states
  const [emailForm, setEmailForm] = useState({ email: '' });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const { secureRequest } = useCSRF();

  // Fetch user profile data
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const response = await fetch('/api/account/profile', {
          credentials: 'include'
        });
        
        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
          setEmailForm({ email: data.user.email });
        } else {
          setError('Fehler beim Laden der Profil-Daten');
        }
      } catch (err) {
        setError('Netzwerkfehler aufgetreten');
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, []);

  // Handle email update
  const handleEmailUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      const response = await secureRequest('/api/account/profile', {
        method: 'PUT',
        body: JSON.stringify({ email: emailForm.email })
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        setIsEditingEmail(false);
        setSuccess('E-Mail erfolgreich aktualisiert');
      } else {
        const data = await response.json();
        setError(data.error || 'Fehler beim Aktualisieren der E-Mail');
      }
    } catch (err) {
      setError('Netzwerkfehler aufgetreten');
    }
  };

  // Handle password change
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('Neue Passwörter stimmen nicht überein');
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      setError('Passwort muss mindestens 8 Zeichen lang sein');
      return;
    }

    try {
      // Hash passwords client-side before sending to server
      const currentPasswordHash = await hashPasswordClient(passwordForm.currentPassword);
      const newPasswordHash = await hashPasswordClient(passwordForm.newPassword);
      
      const response = await secureRequest('/api/account/profile', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: currentPasswordHash,
          newPassword: newPasswordHash
        })
      });

      if (response.ok) {
        setIsChangingPassword(false);
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setSuccess('Passwort erfolgreich geändert');
      } else {
        const data = await response.json();
        setError(data.error || 'Fehler beim Ändern des Passworts');
      }
    } catch (err) {
      setError('Netzwerkfehler aufgetreten');
    }
  };

  const sidebarItems = GeneralNavigation();
  const quickActions = GeneralQuickActions();


  if (loading) {
    return (
      <CPLayout
        title="Profil bearbeiten"
        description="Bearbeiten Sie Ihre Kontoinformationen"
        sidebarItems={sidebarItems}
        quickActions={quickActions}
      >
        <div className="flex justify-center items-center py-12">
          <LoadingState message="Profil-Daten werden geladen..." />
        </div>
      </CPLayout>
    );
  }
    
  return (
    <CPLayout
      title="Profil bearbeiten"
      description="Bearbeiten Sie Ihre Kontoinformationen und Sicherheitseinstellungen"
      sidebarItems={sidebarItems}
      quickActions={quickActions}
    >
      <div className="space-y-8">
        {/* Success/Error Messages */}
        {success && (
          <div className="bg-green-900/20 border border-green-700/50 rounded-lg p-4">
            <p className="text-green-400 text-sm">{success}</p>
          </div>
        )}
        {error && (
          <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {/* Email */}
        <Card>
          <div className="flex items-center gap-3 mb-6">
            <EnvelopeIcon className="w-6 h-6 text-indigo-400" />
            <h3 className="text-xl font-semibold text-gray-100">E-Mail-Adresse</h3>
          </div>
          
          {!isEditingEmail ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-200">{user?.email}</p>
                {!user?.isEmailVerified && (
                  <p className="text-amber-400 text-sm mt-1">⚠️ E-Mail nicht verifiziert</p>
                )}
              </div>
              <Button 
                onClick={() => setIsEditingEmail(true)}
                variant="secondary"
                icon={EnvelopeIcon}
              >
                E-Mail ändern
              </Button>
            </div>
          ) : (
            <form onSubmit={handleEmailUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Neue E-Mail-Adresse</label>
                <input
                  type="email"
                  value={emailForm.email}
                  onChange={(e) => setEmailForm({ email: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                  placeholder="Neue E-Mail-Adresse"
                  required
                />
              </div>
              <div className="flex gap-3">
                <Button type="submit" variant="primary">
                  Speichern
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setIsEditingEmail(false);
                    setEmailForm({ email: user?.email || '' });
                  }}
                  variant="outline"
                >
                  Abbrechen
                </Button>
              </div>
            </form>
          )}
        </Card>

        {/* Password */}
        <Card>
          <div className="flex items-center gap-3 mb-6">
            <KeyIcon className="w-6 h-6 text-indigo-400" />
            <h3 className="text-xl font-semibold text-gray-100">Passwort</h3>
          </div>
          
          {!isChangingPassword ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-200">************</p>
                <p className="text-gray-400 text-sm">Passwort sicher ändern</p>
              </div>
              <Button 
                onClick={() => setIsChangingPassword(true)}
                variant="secondary"
                icon={KeyIcon}
              >
                Passwort ändern
              </Button>
            </div>
          ) : (
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Aktuelles Passwort</label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                  placeholder="Aktuelles Passwort"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Neues Passwort</label>
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                  placeholder="Neues Passwort (min. 8 Zeichen)"
                  required
                  minLength={8}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Passwort bestätigen</label>
                <input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                  placeholder="Passwort bestätigen"
                  required
                />
              </div>
              <div className="flex gap-3">
                <Button type="submit" variant="primary">
                  Passwort ändern
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setIsChangingPassword(false);
                    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                  }}
                  variant="outline"
                >
                  Abbrechen
                </Button>
              </div>
            </form>
          )}
        </Card>

        {/* 2FA */}
        <Card>
          <div className="flex items-center gap-3 mb-6">
            <ShieldCheckIcon className="w-6 h-6 text-indigo-400" />
            <h3 className="text-xl font-semibold text-gray-100">Zwei-Faktor-Authentifizierung</h3>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-200">
                {user?.twoFactor?.isEnabled ? (
                  <span className="text-green-400">✓ Aktiviert</span>
                ) : (
                  "Nicht aktiviert"
                )}
              </p>
              <p className="text-gray-400 text-sm">Zusätzliche Sicherheit für Ihr Konto</p>
            </div>
            <Button 
              onClick={() => {
                setError('2FA-Funktionalität ist noch nicht implementiert');
              }}
              variant="secondary"
              icon={ShieldCheckIcon}
            >
              {user?.twoFactor?.isEnabled ? '2FA verwalten' : '2FA aktivieren'}
            </Button>
          </div>
        </Card>

        {/* Quick Actions */}
        <Card>
          <div className="flex items-center gap-3 mb-6">
            <CogIcon className="w-6 h-6 text-indigo-400" />
            <h3 className="text-xl font-semibold text-gray-100">Weitere Aktionen</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link href="/cp/account/addfund">
              <Button variant="outline" icon={CreditCardIcon} fullWidth>
                Guthaben aufladen
              </Button>
            </Link>
            <Button 
              onClick={() => {
                window.location.href = 'mailto:support@elizon.de';
              }}
              variant="ghost"
              icon={EnvelopeIcon}
              fullWidth
            >
              Support kontaktieren
            </Button>
          </div>
        </Card>
      </div>
    </CPLayout>
  );
}