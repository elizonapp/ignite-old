'use client';

import { useState, useEffect } from 'react';
import { 
  CurrencyDollarIcon, 
  ChartBarIcon, 
  ClockIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

interface PriceAdjustmentSettings {
  personalAdjustment: number;
  businessAdjustment: number;
}

interface PriceAdjustmentLog {
  id: string;
  accountType: 'PERSONAL' | 'BUSINESS';
  adjustmentType: 'INCREASE' | 'DECREASE' | 'RESET';
  oldPercentage: number;
  newPercentage: number;
  changedAt: string;
  reason?: string;
  user: {
    email: string;
    firstName?: string;
    lastName?: string;
  };
}

export default function PriceAdjustmentsPage() {
  const [settings, setSettings] = useState<PriceAdjustmentSettings>({
    personalAdjustment: 0,
    businessAdjustment: 0
  });
  const [history, setHistory] = useState<PriceAdjustmentLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    loadPriceAdjustmentData();
  }, []);

  const loadPriceAdjustmentData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/price-adjustments');
      if (response.ok) {
        const data = await response.json();
        setSettings(data.settings);
        setHistory(data.history);
      } else {
        setError('Fehler beim Laden der Preisanpassungsdaten');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Laden der Daten');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const response = await fetch('/api/admin/price-adjustments', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalAdjustment: settings.personalAdjustment,
          businessAdjustment: settings.businessAdjustment,
          reason: reason || undefined
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Preisanpassungen erfolgreich aktualisiert!');
        await loadPriceAdjustmentData();
        setReason('');
      } else {
        setError(data.error || 'Fehler beim Speichern der Preisanpassungen');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Speichern der Preisanpassungen');
    } finally {
      setSaving(false);
    }
  };

  const handleResetToDefault = () => {
    setSettings({
      personalAdjustment: 0,
      businessAdjustment: 0
    });
    setReason('Zurücksetzen auf Standardwerte');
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

  const getAdjustmentTypeIcon = (type: string) => {
    switch (type) {
      case 'INCREASE':
        return <ArrowTrendingUpIcon className="h-5 w-5 text-green-500" />;
      case 'DECREASE':
        return <ArrowTrendingDownIcon className="h-5 w-5 text-red-500" />;
      case 'RESET':
        return <ArrowPathIcon className="h-5 w-5 text-blue-500" />;
      default:
        return <ClockIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  const getAdjustmentTypeLabel = (type: string) => {
    switch (type) {
      case 'INCREASE':
        return 'Erhöhung';
      case 'DECREASE':
        return 'Senkung';
      case 'RESET':
        return 'Zurücksetzen';
      default:
        return 'Unbekannt';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-700 rounded w-1/4 mb-6"></div>
            <div className="space-y-4">
              <div className="h-32 bg-gray-700 rounded"></div>
              <div className="h-32 bg-gray-700 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Preisanpassungen
          </h1>
          <p className="text-gray-400">
            Konfigurieren Sie prozentuale Preisanpassungen für verschiedene Kontotypen
          </p>
        </div>

        {error && (
          <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4 mb-6">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-green-900/20 border border-green-700/50 rounded-lg p-4 mb-6">
            <p className="text-green-400">{success}</p>
          </div>
        )}

        {/* Current Settings */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50 mb-8">
          <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
            <CurrencyDollarIcon className="h-6 w-6 mr-2" />
            Aktuelle Einstellungen
          </h2>

          <form onSubmit={handleSaveSettings} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Personal Adjustment */}
              <div>
                <label htmlFor="personalAdjustment" className="block text-sm font-medium text-gray-300 mb-2">
                  Preisanpassung Privatkunden (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    id="personalAdjustment"
                    value={settings.personalAdjustment}
                    onChange={(e) => setSettings(prev => ({ 
                      ...prev, 
                      personalAdjustment: parseFloat(e.target.value) || 0 
                    }))}
                    min="-100"
                    max="1000"
                    step="0.1"
                    className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="0.0"
                  />
                  <span className="absolute right-3 top-2 text-gray-400 text-sm">%</span>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Positiv = Aufschlag, Negativ = Rabatt
                </p>
              </div>

              {/* Business Adjustment */}
              <div>
                <label htmlFor="businessAdjustment" className="block text-sm font-medium text-gray-300 mb-2">
                  Preisanpassung Unternehmen (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    id="businessAdjustment"
                    value={settings.businessAdjustment}
                    onChange={(e) => setSettings(prev => ({ 
                      ...prev, 
                      businessAdjustment: parseFloat(e.target.value) || 0 
                    }))}
                    min="-100"
                    max="1000"
                    step="0.1"
                    className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="0.0"
                  />
                  <span className="absolute right-3 top-2 text-gray-400 text-sm">%</span>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Positiv = Aufschlag, Negativ = Rabatt
                </p>
              </div>
            </div>

            {/* Reason */}
            <div>
              <label htmlFor="reason" className="block text-sm font-medium text-gray-300 mb-2">
                Grund für die Änderung (optional)
              </label>
              <input
                type="text"
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Grund für die Preisanpassung..."
              />
            </div>

            {/* Actions */}
            <div className="flex space-x-4">
              <button
                type="button"
                onClick={handleResetToDefault}
                className="px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700/50 transition-colors"
              >
                Zurücksetzen
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
              >
                {saving ? 'Wird gespeichert...' : 'Einstellungen speichern'}
              </button>
            </div>
          </form>
        </div>

        {/* History */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
          <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
            <ChartBarIcon className="h-6 w-6 mr-2" />
            Änderungshistorie
          </h2>

          {history.length === 0 ? (
            <div className="text-center py-8">
              <ClockIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-400">Keine Änderungen vorhanden</p>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((entry) => (
                <div key={entry.id} className="bg-gray-700/50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getAdjustmentTypeIcon(entry.adjustmentType)}
                      <div>
                        <h3 className="text-white font-medium">
                          {entry.accountType === 'PERSONAL' ? 'Privatkunden' : 'Unternehmen'} - {getAdjustmentTypeLabel(entry.adjustmentType)}
                        </h3>
                        <p className="text-sm text-gray-400">
                          {entry.oldPercentage}% → {entry.newPercentage}%
                        </p>
                        {entry.reason && (
                          <p className="text-xs text-gray-500 mt-1">
                            Grund: {entry.reason}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <p className="text-sm text-gray-300">
                        {entry.user.firstName && entry.user.lastName 
                          ? `${entry.user.firstName} ${entry.user.lastName}`
                          : entry.user.email
                        }
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDate(entry.changedAt)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Information */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50 mt-8">
          <h2 className="text-xl font-semibold text-white mb-4">Information</h2>
          <div className="text-sm text-gray-400 space-y-2">
            <p>• Preisanpassungen werden prozentual auf alle Produktpreise angewendet</p>
            <p>• Positive Werte = Aufschlag, Negative Werte = Rabatt</p>
            <p>• Änderungen werden sofort wirksam und protokolliert</p>
            <p>• Alle Änderungen werden in der Historie gespeichert</p>
            <p>• Benutzer sehen die angepassten Preise im Checkout</p>
          </div>
        </div>
      </div>
    </div>
  );
}
