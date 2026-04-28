"use client";

import { useState } from "react";
import { 
  XMarkIcon, 
  StarIcon, 
  ExclamationTriangleIcon,
  CheckCircleIcon,
  CurrencyEuroIcon,
  ClockIcon,
  GiftIcon,
  BanknotesIcon,
  ShieldCheckIcon
} from "@heroicons/react/24/outline";

interface AffiliateRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: any) => void;
  hasActiveCode?: boolean;
}

export default function AffiliateRequestModal({
  isOpen,
  onClose,
  onSuccess,
  hasActiveCode = false
}: AffiliateRequestModalProps) {
  const [requestType, setRequestType] = useState<'NEW_CODE' | 'QUOTE_ADJUSTMENT'>(
    hasActiveCode ? 'QUOTE_ADJUSTMENT' : 'NEW_CODE'
  );
  const [requestedPercentage, setRequestedPercentage] = useState<number>(5);
  const [message, setMessage] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (requestType === 'NEW_CODE' && !termsAccepted) {
      alert('Bitte akzeptieren Sie die Geschäftsbedingungen, um fortzufahren');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/affiliate/requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requestType,
          requestedPercentage: requestType === 'QUOTE_ADJUSTMENT' ? requestedPercentage : undefined,
          message,
          termsAccepted
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Anfrage fehlgeschlagen: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        onSuccess(data);
        handleClose();
      } else {
        throw new Error(data.error || 'Anfrage fehlgeschlagen');
      }
    } catch (err) {
      console.error('Error submitting affiliate request:', err)
      alert(err instanceof Error ? err.message : 'Einreichung der Partneranfrage fehlgeschlagen');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setRequestType('NEW_CODE');
    setRequestedPercentage(5);
    setMessage('');
    setTermsAccepted(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="w-full max-w-4xl max-h-[90vh] bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-2xl overflow-hidden border border-gray-700 shadow-2xl backdrop-blur-sm flex flex-col">
      {/* Header mit Gradient */}
      <div className="bg-gradient-to-r from-purple-600/20 via-blue-600/20 to-indigo-600/20 border-b border-gray-700/50 p-4 flex-shrink-0">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-xl border border-purple-500/30">
              <StarIcon className="w-8 h-8 text-purple-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Partnerprogramm-Anfrage</h2>
              <p className="text-gray-300 text-sm">Treten Sie unserem Partnerprogramm bei und verdienen Sie Provisionen</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-all duration-200"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div className="flex flex-col flex-1 overflow-y-auto">
        <form id="affiliate-form" onSubmit={handleSubmit} className="p-3 space-y-2">
          {/* Request Type Selection */}
          <div className="bg-gradient-to-r from-gray-800/50 to-gray-700/50 backdrop-blur-sm border border-gray-600/50 rounded-xl p-2">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
              Anfragetyp auswählen
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className={`group cursor-pointer p-6 rounded-xl border-2 transition-all duration-200 ${
                hasActiveCode 
                  ? 'border-gray-600 bg-gray-700/30 opacity-50 cursor-not-allowed'
                  : requestType === 'NEW_CODE' 
                    ? 'border-purple-500 bg-purple-500/10 shadow-lg shadow-purple-500/20' 
                    : 'border-gray-600 hover:border-purple-500/50 hover:bg-gray-700/30'
              }`}>
                <input
                  type="radio"
                  name="requestType"
                  value="NEW_CODE"
                  checked={requestType === 'NEW_CODE'}
                  onChange={() => !hasActiveCode && setRequestType('NEW_CODE')}
                  disabled={hasActiveCode}
                  className="sr-only"
                />
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-lg ${
                    requestType === 'NEW_CODE' 
                      ? 'bg-purple-500/20 text-purple-400' 
                      : 'bg-gray-600 text-gray-400 group-hover:bg-purple-500/10 group-hover:text-purple-400'
                  }`}>
                    <GiftIcon className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-white text-lg mb-2">Neuer Partner-Code</div>
                    <div className="text-gray-300 text-sm leading-relaxed">
                      Fordern Sie einen neuen Partner-Code an, um mit dem Verdienen von Provisionen zu beginnen
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
                      <CheckCircleIcon className="w-4 h-4" />
                      <span>Für neue Partner</span>
                    </div>
                    {hasActiveCode && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-red-400 bg-red-900/20 p-2 rounded">
                        <ExclamationTriangleIcon className="w-4 h-4" />
                        <span>Bereits ein aktiver Code vorhanden</span>
                      </div>
                    )}
                  </div>
                </div>
              </label>
              
              <label className={`group cursor-pointer p-6 rounded-xl border-2 transition-all duration-200 ${
                requestType === 'QUOTE_ADJUSTMENT' 
                  ? 'border-purple-500 bg-purple-500/10 shadow-lg shadow-purple-500/20' 
                  : 'border-gray-600 hover:border-purple-500/50 hover:bg-gray-700/30'
              }`}>
                <input
                  type="radio"
                  name="requestType"
                  value="QUOTE_ADJUSTMENT"
                  checked={requestType === 'QUOTE_ADJUSTMENT'}
                  onChange={() => setRequestType('QUOTE_ADJUSTMENT')}
                  className="sr-only"
                />
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-lg ${
                    requestType === 'QUOTE_ADJUSTMENT' 
                      ? 'bg-purple-500/20 text-purple-400' 
                      : 'bg-gray-600 text-gray-400 group-hover:bg-purple-500/10 group-hover:text-purple-400'
                  }`}>
                    <CurrencyEuroIcon className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-white text-lg mb-2">Provisionsanpassung</div>
                    <div className="text-gray-300 text-sm leading-relaxed">
                      Fordern Sie eine Anpassung Ihrer aktuellen Provisionsrate an
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
                      <ClockIcon className="w-4 h-4" />
                      <span>14-Tage-Abkühlzeit</span>
                    </div>
                  </div>
                </div>
              </label>
            </div>
          </div>

          {requestType === 'QUOTE_ADJUSTMENT' && (
            <div className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 backdrop-blur-sm border border-blue-600/50 rounded-xl p-2">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                Provisionsrate anpassen
              </h3>
              <div className="max-w-md">
                <label className="block text-sm font-semibold text-gray-300 mb-3">
                  Gewünschter Prozentsatz
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    max="75"
                    value={requestedPercentage}
                    onChange={(e) => setRequestedPercentage(parseInt(e.target.value) || 1)}
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white text-lg font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                    required
                  />
                  <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 font-semibold">%</div>
                </div>
                <div className="mt-4 p-4 bg-blue-800/20 rounded-lg border border-blue-700/30">
                  <div className="flex items-center gap-2 text-blue-300 text-sm">
                    <ShieldCheckIcon className="w-4 h-4" />
                    <span>Diese Rate gilt für beide Provisionstypen (einmalig & wiederkehrend)</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Message */}
          <div className="bg-gradient-to-r from-gray-800/50 to-gray-700/50 backdrop-blur-sm border border-gray-600/50 rounded-xl p-2">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              Nachricht {requestType === 'QUOTE_ADJUSTMENT' ? '(Erforderlich)' : '(Optional)'}
            </h3>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={requestType === 'QUOTE_ADJUSTMENT' 
                ? "Bitte erklären Sie, warum Sie eine Ratenanpassung anfordern und welche Leistungen Sie erbringen..." 
                : "Zusätzliche Informationen über Ihre Marketingstrategien oder Fragen zum Partnerprogramm..."}
              rows={5}
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white resize-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all"
              required={requestType === 'QUOTE_ADJUSTMENT'}
            />
            <div className="mt-3 text-xs text-gray-400">
              {requestType === 'QUOTE_ADJUSTMENT' 
                ? "Detaillierte Begründungen erhöhen die Chancen auf eine Genehmigung" 
                : "Hilfreiche Informationen für eine schnelle Bearbeitung"}
            </div>
          </div>

          {requestType === 'NEW_CODE' && (
            <>
              {/* Terms and Conditions */}
              <div className="bg-gradient-to-r from-amber-900/30 to-orange-900/30 backdrop-blur-sm border border-amber-600/50 rounded-xl p-2">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-amber-500/20 rounded-xl">
                    <ExclamationTriangleIcon className="w-6 h-6 text-amber-400" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-amber-200 text-xl mb-3">Wichtige rechtliche Anforderungen</h4>
                    <p className="text-amber-300 mb-4 leading-relaxed">
                      Durch die Teilnahme an unserem Partnerprogramm erkennen Sie die folgenden Bedingungen an und stimmen ihnen zu:
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        "Sie müssen mindestens 18 Jahre alt sein",
                        "Sie müssen in Deutschland wohnhaft sein", 
                        "Sie müssen ein deutsches Bankkonto für Auszahlungen haben",
                        "Sie sind dafür verantwortlich, einen Steuerberater bezüglich finanzieller Auswirkungen zu konsultieren",
                        "Sie können Ihren eigenen Partner-Code nicht für Käufe verwenden",
                        "Partner-Codes sind nur für die Verwendung durch andere beschränkt"
                      ].map((term, index) => (
                        <div key={index} className="flex items-start gap-3 p-3 bg-amber-800/20 rounded-lg">
                          <div className="w-2 h-2 bg-amber-400 rounded-full mt-2 flex-shrink-0"></div>
                          <span className="text-amber-200 text-sm">{term}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Terms Acceptance */}
              <div className="bg-gradient-to-r from-gray-800/50 to-gray-700/50 backdrop-blur-sm border border-gray-600/50 rounded-xl p-2">
                <label className={`flex items-start gap-4 cursor-pointer p-4 rounded-xl border-2 transition-all duration-200 ${
                  termsAccepted 
                    ? 'border-green-500 bg-green-500/10 shadow-lg shadow-green-500/20' 
                    : 'border-gray-600 hover:border-green-500/50 hover:bg-gray-700/30'
                }`}>
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-1 w-5 h-5 text-green-600 rounded"
                  />
                  <div className="flex-1">
                    <div className="font-bold text-white text-lg mb-2">Ich akzeptiere die Geschäftsbedingungen</div>
                    <div className="text-gray-300">
                      Ich bestätige, dass ich alle oben genannten Anforderungen erfülle und den Partnerprogramm-Bedingungen zustimme
                    </div>
                  </div>
                </label>
              </div>

              {/* Affiliate Information */}
              <div className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 backdrop-blur-sm border border-blue-600/50 rounded-xl p-2">
                <h4 className="font-bold text-blue-200 text-xl mb-4 flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                  Partnerprogramm-Vorteile
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { title: "Einmalige Provision", desc: "Verdienen Sie 1-75% bei Erstbestellungen", icon: CurrencyEuroIcon },
                    { title: "Wiederkehrende Provision", desc: "Verdienen Sie 1-75% bei Verlängerungen & Erweiterungen", icon: ClockIcon },
                    { title: "Mindestauszahlung", desc: "€25,00 via IBAN-Überweisung", icon: BanknotesIcon },
                    { title: "Zahlungsabwicklung", desc: "Nach Bestelllieferung", icon: CheckCircleIcon }
                  ].map((benefit, index) => (
                    <div key={index} className="bg-blue-800/20 p-4 rounded-lg border border-blue-700/30">
                      <div className="flex items-center gap-3 mb-2">
                        <benefit.icon className="w-5 h-5 text-blue-400" />
                        <div className="font-semibold text-blue-200">{benefit.title}</div>
                      </div>
                      <div className="text-blue-300 text-sm">{benefit.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

        </form>
        
        {/* Actions - Fixed at bottom */}
        <div className="bg-gradient-to-r from-gray-800/50 to-gray-700/50 backdrop-blur-sm border-t border-gray-700/50 p-2 flex-shrink-0">
          <div className="flex flex-col sm:flex-row justify-end gap-4">
            <button
              type="button"
              onClick={handleClose}
              className="px-6 py-2 text-gray-300 hover:text-white hover:bg-gray-700/50 rounded-lg font-semibold transition-all duration-200 order-2 sm:order-1"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              form="affiliate-form"
              disabled={loading || (requestType === 'NEW_CODE' && !termsAccepted)}
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-lg font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed order-1 sm:order-2"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Wird eingereicht...
                </div>
              ) : (
                `${requestType === 'NEW_CODE' ? 'Anfrage' : 'Provisionsanpassung'} Einreichen`
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}