'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/lib/hooks';
import CPLayout from '@/app/cp/components/layout/CPLayout';
import Card from '@/app/cp/components/ui/Card';
import Button from '@/app/cp/components/ui/Button';
import { 
  ArrowUpCircleIcon, 
  ExclamationTriangleIcon, 
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  InformationCircleIcon,
  StarIcon
} from '@heroicons/react/24/outline';
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation';
import Link from 'next/link';
import UpgradeDocumentUpload from '@/app/cp/components/account/UpgradeDocumentUpload';

interface UpgradeInfo {
  canUpgrade: boolean;
  reason?: string;
  hasPendingRequest: boolean;
  currentAccountType: 'PERSONAL' | 'BUSINESS';
  upgradeRequest?: {
    id: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
    requestedAt: string;
    reviewedAt?: string;
    rejectionReason?: string;
    notes?: string;
  };
}

const STATUS_LABELS = {
  PENDING: { 
    label: 'Ausstehend', 
    color: 'text-yellow-400', 
    bgColor: 'bg-yellow-900/20',
    borderColor: 'border-yellow-600',
    icon: ClockIcon 
  },
  APPROVED: { 
    label: 'Genehmigt', 
    color: 'text-green-400', 
    bgColor: 'bg-green-900/20',
    borderColor: 'border-green-600',
    icon: CheckCircleIcon 
  },
  REJECTED: { 
    label: 'Abgelehnt', 
    color: 'text-red-400', 
    bgColor: 'bg-red-900/20',
    borderColor: 'border-red-600',
    icon: XCircleIcon 
  },
  CANCELLED: { 
    label: 'Storniert', 
    color: 'text-gray-400', 
    bgColor: 'bg-gray-800/20',
    borderColor: 'border-gray-600',
    icon: XCircleIcon 
  }
};

export default function AccountUpgradePage() {
  const { user } = useUser();
  const [upgradeInfo, setUpgradeInfo] = useState<UpgradeInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const sidebarItems = GeneralNavigation();
  const quickActions = GeneralQuickActions();

  useEffect(() => {
    loadUpgradeInfo();
  }, []);

  const loadUpgradeInfo = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/account/upgrade');
      if (response.ok) {
        const data = await response.json();
        setUpgradeInfo(data);
      } else {
        setError('Fehler beim Laden der Upgrade-Informationen');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Laden der Daten');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestUpgrade = async () => {
    try {
      setActionLoading(true);
      setError('');
      setSuccess('');

      const response = await fetch('/api/account/upgrade', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(data.message || 'Upgrade-Antrag erfolgreich eingereicht');
        await loadUpgradeInfo();
      } else {
        setError(data.error || 'Fehler beim Einreichen des Upgrade-Antrags');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Einreichen des Antrags');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelUpgrade = async () => {
    if (!confirm('Möchten Sie den Upgrade-Antrag wirklich stornieren?')) {
      return;
    }

    try {
      setActionLoading(true);
      setError('');
      setSuccess('');

      const response = await fetch('/api/account/upgrade', {
        method: 'DELETE',
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(data.message || 'Upgrade-Antrag erfolgreich storniert');
        await loadUpgradeInfo();
      } else {
        setError(data.error || 'Fehler beim Stornieren des Upgrade-Antrags');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Stornieren des Antrags');
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // If user already has business account (and no pending upgrade request)
  if (!loading && upgradeInfo?.currentAccountType === 'BUSINESS' && !upgradeInfo?.hasPendingRequest && !upgradeInfo?.upgradeRequest) {
    return (
      <CPLayout
        title="Konto-Upgrade"
        description="Upgrade zu einem Unternehmenskonto"
        sidebarItems={sidebarItems}
        quickActions={quickActions}
      >
        <Card>
          <div className="text-center py-8">
            <CheckCircleIcon className="mx-auto h-16 w-16 text-green-400 mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">
              Unternehmenskonto aktiv
            </h2>
            <p className="text-gray-400 mb-6">
              Ihr Konto ist bereits als Unternehmenskonto konfiguriert.
            </p>
            <Link href="/cp/account">
              <Button variant="primary">
                Zurück zum Konto
              </Button>
            </Link>
          </div>
        </Card>
      </CPLayout>
    );
  }

  return (
    <CPLayout
      title="Konto-Upgrade"
      description="Upgrade Ihres Kontos zu einem Unternehmenskonto"
      sidebarItems={sidebarItems}
      quickActions={quickActions}
    >
      <div className="space-y-6">
        {/* Error/Success Messages */}
        {error && (
          <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-green-900/20 border border-green-700/50 rounded-lg p-4">
            <p className="text-green-400">{success}</p>
          </div>
        )}

        {/* Current Status */}
        {!loading && upgradeInfo?.upgradeRequest && (
          <Card>
            <div className="flex items-center gap-3 mb-6">
              <StarIcon className="w-6 h-6 text-indigo-400" />
              <h3 className="text-xl font-semibold text-gray-100">Upgrade-Status</h3>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Status:</span>
                <div className="flex items-center space-x-2">
                  {(() => {
                    const statusInfo = STATUS_LABELS[upgradeInfo.upgradeRequest!.status];
                    const StatusIcon = statusInfo.icon;
                    return (
                      <>
                        <StatusIcon className={`h-5 w-5 ${statusInfo.color}`} />
                        <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full border ${statusInfo.bgColor} ${statusInfo.color} ${statusInfo.borderColor}`}>
                          {statusInfo.label}
                        </span>
                      </>
                    );
                  })()}
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Antragsdatum:</span>
                <span className="text-white">{formatDate(upgradeInfo.upgradeRequest.requestedAt)}</span>
              </div>
              
              {upgradeInfo.upgradeRequest.reviewedAt && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Bearbeitet am:</span>
                  <span className="text-white">{formatDate(upgradeInfo.upgradeRequest.reviewedAt)}</span>
                </div>
              )}
              
              {upgradeInfo.upgradeRequest.rejectionReason && (
                <div className="mt-4 p-4 bg-red-900/20 border border-red-700/50 rounded-lg">
                  <h4 className="text-red-400 font-medium mb-2">Ablehnungsgrund:</h4>
                  <p className="text-red-300 text-sm">{upgradeInfo.upgradeRequest.rejectionReason}</p>
                </div>
              )}
              
              {upgradeInfo.upgradeRequest.notes && (
                <div className="mt-4 p-4 bg-blue-900/20 border border-blue-700/50 rounded-lg">
                  <h4 className="text-blue-400 font-medium mb-2">Notizen:</h4>
                  <p className="text-blue-300 text-sm">{upgradeInfo.upgradeRequest.notes}</p>
                </div>
              )}
              
              {upgradeInfo.upgradeRequest.status === 'PENDING' && (
                <div className="mt-6">
                  <Button
                    variant="danger"
                    onClick={handleCancelUpgrade}
                    disabled={actionLoading}
                    fullWidth
                  >
                    {actionLoading ? 'Wird storniert...' : 'Antrag stornieren'}
                  </Button>
                </div>
              )}
              
              {upgradeInfo.upgradeRequest.status === 'REJECTED' && (
                <div className="mt-6">
                  <Button
                    variant="primary"
                    onClick={handleRequestUpgrade}
                    disabled={actionLoading}
                    icon={StarIcon}
                    fullWidth
                  >
                    {actionLoading ? 'Wird eingereicht...' : 'Neuen Antrag stellen'}
                  </Button>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Document Upload Section - Show for all cases except APPROVED and already BUSINESS */}
        {!loading && user && upgradeInfo && upgradeInfo.currentAccountType !== 'BUSINESS' && (
          <Card>
            <div className="flex items-center gap-3 mb-6">
              <StarIcon className="w-6 h-6 text-indigo-400" />
              <h3 className="text-xl font-semibold text-gray-100">Dokumente hochladen</h3>
            </div>
            <p className="text-gray-400 text-sm mb-4">
              {upgradeInfo?.upgradeRequest?.status === 'PENDING' ? 
                'Sie können weitere Dokumente zu Ihrer laufenden Anfrage hinzufügen.' :
                upgradeInfo?.upgradeRequest?.status === 'REJECTED' ?
                'Laden Sie neue oder überarbeitete Dokumente hoch und stellen Sie einen neuen Antrag.' :
                'Laden Sie bereits jetzt Ihre Dokumente hoch. Sie können den Antrag danach einreichen.'
              }
            </p>
            <UpgradeDocumentUpload userId={user.id} />
          </Card>
        )}

        {/* Upgrade Request Form - Show for new requests or when previous was rejected/cancelled */}
        {!loading && upgradeInfo?.canUpgrade && !upgradeInfo?.hasPendingRequest && (
          <>
            <Card>
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-600/20 mb-4">
                  <StarIcon className="w-8 h-8 text-indigo-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">
                  Unternehmenskonto beantragen
                </h2>
                <p className="text-gray-400">
                  Erweitern Sie Ihr Konto zu einem Unternehmenskonto für zusätzliche Funktionen
                </p>
              </div>

              {/* Warning */}
              <div className="bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-4 mb-6">
                <div className="flex items-start space-x-3">
                  <ExclamationTriangleIcon className="h-6 w-6 text-yellow-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="text-yellow-400 font-medium mb-2">Wichtiger Hinweis</h3>
                    <ul className="text-yellow-300 text-sm space-y-1">
                      <li>• Die Upgradierung ist einmalig und unumkehrbar</li>
                      <li>• Nach der Genehmigung können Sie nicht mehr zu einem Privatkonto zurückwechseln</li>
                      <li>• Bei Ablehnung können Sie einen neuen Antrag stellen</li>
                      <li>• Die Bearbeitung kann bis zu 2 Werktage dauern</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Benefits */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-white mb-4">Vorteile eines Unternehmenskontos:</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex items-center space-x-2">
                    <CheckCircleIcon className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-gray-300 text-sm">Firmenadressen mit USt-ID hinterlegen</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircleIcon className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-gray-300 text-sm">Kein Guthabenlimit für Direktzahlungen</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircleIcon className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-gray-300 text-sm">Geschäftsrechnungen und Dokumentation</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircleIcon className="h-5 w-5 text-green-400 flex-shrink-0" />
                    <span className="text-gray-300 text-sm">Rechtsansprüche für Unternehmen</span>
                  </div>
                </div>
              </div>

              <Button
                variant="primary"
                onClick={handleRequestUpgrade}
                disabled={actionLoading}
                icon={StarIcon}
                fullWidth
              >
                {actionLoading ? 'Wird eingereicht...' : 'Jetzt Unternehmenskonto beantragen'}
              </Button>
            </Card>

            {/* Information */}
            <Card>
              <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <InformationCircleIcon className="h-6 w-6 text-indigo-400" />
                Upgrade-Prozess
              </h3>
              <div className="text-sm text-gray-400 space-y-3">
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-xs font-bold">1</span>
                  <div>
                    <strong className="text-gray-300">Antrag einreichen:</strong> Ihr Antrag wird von unserem Team geprüft
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-xs font-bold">2</span>
                  <div>
                    <strong className="text-gray-300">Genehmigung:</strong> Nach der Genehmigung wird Ihr Kontotyp automatisch umgestellt
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-xs font-bold">3</span>
                  <div>
                    <strong className="text-gray-300">Funktionen:</strong> Sie erhalten sofort Zugriff auf alle Unternehmenskonto-Funktionen
                  </div>
                </div>
              </div>
            </Card>
          </>
        )}

        {/* Can't upgrade message */}
        {!loading && upgradeInfo && !upgradeInfo.canUpgrade && !upgradeInfo.upgradeRequest && (
          <Card>
            <div className="text-center py-8">
              <XCircleIcon className="mx-auto h-16 w-16 text-red-400 mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">
                Upgrade nicht verfügbar
              </h2>
              <p className="text-gray-400 mb-6">
                {upgradeInfo.reason || 'Sie können derzeit kein Upgrade beantragen'}
              </p>
              <Link href="/cp/account">
                <Button variant="secondary">
                  Zurück zum Konto
                </Button>
              </Link>
            </div>
          </Card>
        )}

        {/* Loading State */}
        {loading && (
          <Card>
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-700 rounded w-1/3"></div>
              <div className="h-32 bg-gray-700 rounded"></div>
              <div className="h-32 bg-gray-700 rounded"></div>
            </div>
          </Card>
        )}
      </div>
    </CPLayout>
  );
}
