"use client";

import { useState } from "react";
import { XMarkIcon, CheckCircleIcon } from "@heroicons/react/24/outline";

interface DedicatedServerFulfillmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  serviceId: string;
  serviceName: string;
}

interface FulfillmentData {
  rackNumber: string;
  unitPosition: string;
  unitHeight: string;
  ipAddress: string;
  serverUsername: string;
  serverPassword: string;
  notes: string;
}

export default function DedicatedServerFulfillmentModal({
  isOpen,
  onClose,
  onSuccess,
  serviceId,
  serviceName
}: DedicatedServerFulfillmentModalProps) {
  const [fulfillmentData, setFulfillmentData] = useState<FulfillmentData>({
    rackNumber: '',
    unitPosition: '',
    unitHeight: '',
    ipAddress: '',
    serverUsername: '',
    serverPassword: '',
    notes: ''
  });
  const [fulfilling, setFulfilling] = useState(false);

  const handleInputChange = (field: keyof FulfillmentData, value: string) => {
    setFulfillmentData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFulfill = async () => {
    // Validate required fields
    if (!fulfillmentData.rackNumber || !fulfillmentData.unitPosition || 
        !fulfillmentData.unitHeight || !fulfillmentData.ipAddress || 
        !fulfillmentData.serverUsername || !fulfillmentData.serverPassword) {
      alert('Bitte füllen Sie alle erforderlichen Felder aus');
      return;
    }

    try {
      setFulfilling(true);
      
      const response = await fetch(`/api/admin/services/${serviceId}/fulfill`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(fulfillmentData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Fulfillment fehlgeschlagen');
      }

      const result = await response.json();
      console.log('Service fulfilled successfully:', result);
      
      onSuccess();
      onClose();
      
      // Reset form
      setFulfillmentData({
        rackNumber: '',
        unitPosition: '',
        unitHeight: '',
        ipAddress: '',
        serverUsername: '',
        serverPassword: '',
        notes: ''
      });
      
    } catch (err) {
      console.error('Fulfillment error:', err);
      alert(`Fulfillment fehlgeschlagen: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`);
    } finally {
      setFulfilling(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-2xl w-full max-w-2xl max-h-[95vh] overflow-y-auto border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-semibold text-gray-100">
                Dedicated Server Fulfillment
              </h2>
              <p className="text-gray-400 mt-1">
                Server-Konfiguration für {serviceName}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-300 p-2"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Physical Location */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Physische Position</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Rack-Nummer *
                </label>
                <input
                  type="text"
                  value={fulfillmentData.rackNumber}
                  onChange={(e) => handleInputChange('rackNumber', e.target.value)}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="z.B. R01"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Unit-Position *
                </label>
                <input
                  type="text"
                  value={fulfillmentData.unitPosition}
                  onChange={(e) => handleInputChange('unitPosition', e.target.value)}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="z.B. U15"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Unit-Höhe *
                </label>
                <input
                  type="text"
                  value={fulfillmentData.unitHeight}
                  onChange={(e) => handleInputChange('unitHeight', e.target.value)}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="z.B. 2U"
                />
              </div>
            </div>
          </div>

          {/* Network Configuration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Netzwerk-Konfiguration</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  IP-Adresse *
                </label>
                <input
                  type="text"
                  value={fulfillmentData.ipAddress}
                  onChange={(e) => handleInputChange('ipAddress', e.target.value)}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="z.B. 192.168.1.100"
                />
              </div>
            </div>
          </div>

          {/* Server Access */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Server-Zugang</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Benutzername *
                </label>
                <input
                  type="text"
                  value={fulfillmentData.serverUsername}
                  onChange={(e) => handleInputChange('serverUsername', e.target.value)}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="z.B. root"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Passwort *
                </label>
                <input
                  type="password"
                  value={fulfillmentData.serverPassword}
                  onChange={(e) => handleInputChange('serverPassword', e.target.value)}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Starkes Passwort eingeben"
                />
              </div>
            </div>
          </div>

          {/* Additional Notes */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Zusätzliche Notizen</h3>
            <textarea
              value={fulfillmentData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              rows={4}
              className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Zusätzliche Informationen, Spezifikationen oder Anmerkungen..."
            />
          </div>

          {/* Important Notice */}
          <div className="bg-blue-900/20 border border-blue-700/50 p-4 rounded-lg">
            <div className="flex items-start gap-3">
              <CheckCircleIcon className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="text-sm font-medium text-blue-300 mb-1">Wichtiger Hinweis</h4>
                <p className="text-sm text-gray-300">
                  Nach dem Fulfillment wird automatisch eine E-Mail mit den Server-Details an den Kunden gesendet. 
                  Stellen Sie sicher, dass alle Informationen korrekt sind.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-700 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={fulfilling}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white rounded-lg font-semibold transition-colors"
          >
            Abbrechen
          </button>
          <button
            onClick={handleFulfill}
            disabled={fulfilling}
            className="px-4 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white rounded-lg font-semibold transition-colors flex items-center gap-2"
          >
            {fulfilling ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Wird erfüllt...
              </>
            ) : (
              <>
                <CheckCircleIcon className="w-4 h-4" />
                Server erfüllen
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
