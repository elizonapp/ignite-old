"use client";

import React from 'react';
import CPLayout from '@/app/cp/components/layout/CPLayout';
import StatCard from '@/app/cp/components/ui/StatCard';
import Card from '@/app/cp/components/ui/Card';
import StatusIndicator from '@/app/cp/components/ui/StatusIndicator';
import Button from '@/app/cp/components/ui/Button';
import { useAccountData } from '@/app/cp/hooks/usePageData';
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
  StarIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation';
import Link from 'next/link';

export default function AccountPage() {
  const { data, loading, errors } = useAccountData();
  const [downloadingGDPR, setDownloadingGDPR] = React.useState(false);

  const profile = (data?.profile as any)?.user;
  const transactions = data?.transactions;

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'Nie';
    try {
      return new Date(dateString).toLocaleDateString('de-DE', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return 'Unbekannt';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  const handleDownloadGDPR = async () => {
    try {
      setDownloadingGDPR(true);
      const response = await fetch('/api/account/download-gdpr');
      
      if (!response.ok) {
        throw new Error('Download fehlgeschlagen');
      }

      // Get the blob from response
      const blob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gdpr-export-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('GDPR Download Error:', error);
      alert('Fehler beim Herunterladen der Daten. Bitte versuchen Sie es später erneut.');
    } finally {
      setDownloadingGDPR(false);
    }
  };

  const sidebarItems = GeneralNavigation();
  const quickActions = GeneralQuickActions();


  return (
    <CPLayout
      title="Konto"
      description="Verwalten Sie Ihre Kontoinformationen, Guthaben und Sicherheitseinstellungen"
      sidebarItems={sidebarItems}
      quickActions={quickActions}
    >
      <div className="space-y-8">
        {/* Error Display */}
        {errors.any && (
          <div className="bg-red-900/20 border border-red-700/50 rounded-2xl p-6">
            <h3 className="text-red-400 font-semibold mb-2">Fehler beim Laden der Daten</h3>
            {errors.messages.map((error, index) => (
              <p key={index} className="text-red-300 text-sm">{error}</p>
            ))}
          </div>
        )}

        {/* Account Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Guthaben"
            value={loading.any ? '...' : formatCurrency(profile?.balance || 0)}
            subtitle="Verfügbares Guthaben"
            icon={CurrencyEuroIcon}
            color="green"
            loading={loading.any}
            error={!!errors.any}
          />
          
          <StatCard
            title="E-Mail Status"
            value={loading.any ? '...' : (profile?.isEmailVerified ? 'Verifiziert' : 'Nicht verifiziert')}
            subtitle="E-Mail-Verifizierung"
            icon={EnvelopeIcon}
            color={profile?.isEmailVerified ? 'green' : 'yellow'}
            loading={loading.any}
            error={!!errors.any}
          />
          
          <StatCard
            title="Konto Status"
            value={loading.any ? '...' : (profile?.isActive ? 'Aktiv' : 'Inaktiv')}
            subtitle="Kontostatus"
            icon={ShieldCheckIcon}
            color={profile?.isActive ? 'green' : 'red'}
            loading={loading.any}
            error={!!errors.any}
          />
        </div>

        {/* Account Type Upgrade Banner - Only for PERSONAL accounts */}
        {!loading.any && profile?.accountType === 'PERSONAL' && (
          <Card>
            <div className="bg-gradient-to-r from-indigo-900/40 to-purple-900/40 rounded-xl p-6 border border-indigo-600/30">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <StarIcon className="w-8 h-8 text-indigo-400" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">
                    Upgrade zu einem Unternehmenskonto
                  </h3>
                  <p className="text-gray-300 text-sm mb-4">
                    Erweitern Sie Ihr Konto zu einem Unternehmenskonto und erhalten Sie Zugriff auf erweiterte Funktionen:
                  </p>
                  <ul className="text-gray-300 text-sm space-y-2 mb-4">
                    <li className="flex items-center gap-2">
                      <CheckCircleIcon className="w-4 h-4 text-green-400 flex-shrink-0" />
                      <span>Firmenadressen mit USt-ID hinterlegen</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircleIcon className="w-4 h-4 text-green-400 flex-shrink-0" />
                      <span>Kein Guthabenlimit für Direktzahlungen</span>
                    </li>
                  </ul>
                  <Link href="/cp/account/upgrade">
                    <Button variant="primary" icon={StarIcon}>
                      Jetzt Upgrade beantragen
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Account Information */}
        <Card>
          <div className="flex items-center gap-3 mb-6">
            <UserIcon className="w-6 h-6 text-indigo-400" />
            <h3 className="text-xl font-semibold text-gray-100">Kontoinformationen</h3>
          </div>

          {loading.any ? (
            <div className="space-y-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-4 bg-gray-700 rounded w-1/4 mb-2"></div>
                  <div className="h-8 bg-gray-700 rounded"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">E-Mail-Adresse</label>
                  <div className="flex items-center gap-3">
                    <span className="text-gray-200">{profile?.email || 'Nicht verfügbar'}</span>
                    <StatusIndicator 
                      status={profile?.isEmailVerified ? 'verified' : 'unverified'} 
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Name</label>
                  <span className="text-gray-200">
                    {profile?.firstName && profile?.lastName 
                      ? `${profile.firstName} ${profile.lastName}`
                      : 'Nicht angegeben'
                    }
                  </span>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Kontotyp</label>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-200">
                      {profile?.accountType === 'BUSINESS' ? 'Unternehmenskonto' : 'Privatkonto'}
                    </span>
                    {profile?.accountType === 'PERSONAL' && (
                      <Link href="/cp/account/upgrade" className="text-indigo-400 hover:text-indigo-300 text-xs underline">
                        Upgraden
                      </Link>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Benutzerrolle</label>
                  <span className="text-gray-200 capitalize">{profile?.role || 'Benutzer'}</span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Konto erstellt</label>
                  <span className="text-gray-200">{formatDate(profile?.createdAt)}</span>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Letzter Login</label>
                  <span className="text-gray-200">{formatDate(profile?.lastLogin)}</span>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Passwort geändert</label>
                  <span className="text-gray-200">{formatDate(profile?.lastPasswordChange)}</span>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Account Actions */}
        <Card>
          <div className="flex items-center gap-3 mb-6">
            <CogIcon className="w-6 h-6 text-indigo-400" />
            <h3 className="text-xl font-semibold text-gray-100">Kontoaktionen</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link href="/cp/account/addfund">
              <Button variant="primary" icon={CreditCardIcon} fullWidth>
                Guthaben aufladen
              </Button>
            </Link>
            
            <Link href="/cp/account/edit">
              <Button variant="secondary" icon={UserIcon} fullWidth>
                Profil bearbeiten
              </Button>
            </Link>
            
            <Link href="/cp/account/password-reset">
              <Button variant="outline" icon={KeyIcon} fullWidth>
                Passwort ändern
              </Button>
            </Link>
            
            <Link href="/cp/account/addresses">
              <Button variant="outline" icon={MapPinIcon} fullWidth>
                Adressen verwalten
              </Button>
            </Link>
            
            {profile?.accountType === 'PERSONAL' && (
              <Link href="/cp/account/upgrade">
                <Button variant="outline" icon={StarIcon} fullWidth>
                  Zu Unternehmenskonto upgraden
                </Button>
              </Link>
            )}
            
            <Button 
              variant="ghost" 
              icon={DocumentTextIcon} 
              fullWidth
              onClick={handleDownloadGDPR}
              disabled={downloadingGDPR}
            >
              {downloadingGDPR ? 'Wird heruntergeladen...' : 'Daten herunterladen'}
            </Button>
          </div>

          {/* Danger Zone */}
          <div className="mt-8 pt-6 border-t border-gray-700/50">
            <div className="flex items-center gap-3 mb-4">
              <ExclamationTriangleIcon className="w-5 h-5 text-red-400" />
              <h4 className="text-lg font-semibold text-red-400">Gefahrenbereich</h4>
            </div>
            <p className="text-gray-400 text-sm mb-4">
              Diese Aktionen sind irreversibel und können nicht rückgängig gemacht werden.
            </p>
            <Link href="/cp/account/delete">
              <Button variant="danger" fullWidth>
                Konto löschen
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </CPLayout>
  );
}