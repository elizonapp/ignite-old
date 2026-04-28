"use client";

import { useState, useEffect } from "react";
import { XMarkIcon, CogIcon } from "@heroicons/react/24/outline";

interface VPSEditData {
  cpuFamily: string;
  name: string;
  description: string;
  basePrice: number;
  ramPricePerGB: number;
  cpuPricePerVCore: number;
  storagePricePer10GB: number;
  // Min/Max Konfiguration
  minRam: number;
  maxRam: number;
  minCpu: number;
  maxCpu: number;
  minStorage: number;
  maxStorage: number;
  // Standardwerte
  defaultRam: number;
  defaultCpu: number;
  defaultStorage: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type { VPSEditData };

interface VPSEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: VPSEditData) => void;
  initialData: VPSEditData | null;
}

export default function VPSEditModal({
  isOpen,
  onClose,
  onSuccess,
  initialData
}: VPSEditModalProps) {
  const [vpsData, setVpsData] = useState<VPSEditData>({
    cpuFamily: '',
    name: '',
    description: '',
    basePrice: 0,
    ramPricePerGB: 0,
    cpuPricePerVCore: 0,
    storagePricePer10GB: 0,
    // Min/Max configuration
    minRam: 1,
    maxRam: 64,
    minCpu: 1,
    maxCpu: 16,
    minStorage: 10,
    maxStorage: 1000,
    // Default values
    defaultRam: 4,
    defaultCpu: 2,
    defaultStorage: 50,
    isActive: true,
    createdAt: '',
    updatedAt: ''
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialData) {
      setVpsData(initialData);
    }
  }, [initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    vpsData.defaultCpu = vpsData.minCpu;
    vpsData.defaultRam = vpsData.minRam;
    vpsData.defaultStorage = vpsData.minStorage;
    
    if (!vpsData.cpuFamily.trim() || !vpsData.name.trim()) {
      alert('Bitte füllen Sie alle Pflichtfelder aus');
      return;
    }

    if (vpsData.basePrice < 0 || vpsData.ramPricePerGB < 0 || vpsData.cpuPricePerVCore < 0 || vpsData.storagePricePer10GB < 0) {
      alert('Preise können nicht negativ sein');
      return;
    }

    // Min/Max Werte validieren
    if (vpsData.minRam > vpsData.maxRam) {
      alert('Mindest-RAM kann nicht größer als maximales RAM sein');
      return;
    }

    if (vpsData.minCpu > vpsData.maxCpu) {
      alert('Mindest-CPU kann nicht größer als maximale CPU sein');
      return;
    }

    if (vpsData.minStorage > vpsData.maxStorage) {
      alert('Mindestspeicher kann nicht größer als maximaler Speicher sein');
      return;
    }

    // Validieren, dass Mindestwerte nicht kleiner als enthaltene Beträge sind
    // Keine Validierung erforderlich, da enthaltene Werte automatisch auf Mindestwerte gesetzt werden

    setLoading(true);
    try {
      // Daten für die Preise-API strukturieren
      const pricingData = {
        cpuFamily: vpsData.cpuFamily,
        name: vpsData.name,
        description: vpsData.description,
        basePrice: vpsData.basePrice,
        ramPricePerGB: vpsData.ramPricePerGB,
        cpuPricePerVCore: vpsData.cpuPricePerVCore,
        storagePricePer10GB: vpsData.storagePricePer10GB,
        isActive: vpsData.isActive,
        // Min/Max Konfiguration im Konfigurationsfeld speichern
        configuration: {
          minRam: vpsData.minRam,
          maxRam: vpsData.maxRam,
          minCpu: vpsData.minCpu,
          maxCpu: vpsData.maxCpu,
          minStorage: vpsData.minStorage,
          maxStorage: vpsData.maxStorage,
          defaultRam: vpsData.defaultRam,
          defaultCpu: vpsData.defaultCpu,
          defaultStorage: vpsData.defaultStorage
        }
      };

      console.log('VPS-Preisdaten werden gesendet:', pricingData);

      const response = await fetch('/api/admin/pricing', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(pricingData),
      });
      if (!response.ok) {
        throw new Error(`Fehler beim Aktualisieren der VPS-Konfiguration: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        onSuccess(vpsData);
        handleClose();
      } else {
        throw new Error(data.error || 'Fehler beim Aktualisieren der VPS-Konfiguration');
      }
    } catch (err) {
      console.error('Fehler beim Aktualisieren der VPS-Konfiguration:', err);
      alert(err instanceof Error ? err.message : 'Fehler beim Aktualisieren der VPS-Konfiguration');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (initialData) {
      setVpsData(initialData);
    }
    onClose();
  };

  if (!isOpen || !initialData) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <CogIcon className="w-6 h-6 text-blue-400" />
              <div>
                <h2 className="text-2xl font-semibold text-gray-100">
                  VPS-Konfiguration bearbeiten
                </h2>
                <p className="text-gray-400">VPS-Preise und Konfigurationsdetails aktualisieren</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-300 p-2"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Grundlegende Informationen */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Grundlegende Informationen</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  CPU-Familie *
                </label>
                <input
                  type="text"
                  value={vpsData.cpuFamily}
                  onChange={(e) => setVpsData({...vpsData, cpuFamily: e.target.value})}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  placeholder="z.B. Intel Xeon E5-2690"
                  required
                  disabled // CPU Family should not be editable as it's the primary key
                />
                <p className="text-xs text-gray-400 mt-1">CPU-Familie kann nicht geändert werden</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Konfigurationsname *
                </label>
                <input
                  type="text"
                  value={vpsData.name}
                  onChange={(e) => setVpsData({...vpsData, name: e.target.value})}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  placeholder="z.B. Premium VPS"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Beschreibung
                </label>
                <textarea
                  value={vpsData.description}
                  onChange={(e) => setVpsData({...vpsData, description: e.target.value})}
                  placeholder="Beschreiben Sie diese VPS-Konfiguration..."
                  rows={3}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
            </div>
          </div>

          {/* Ressourcenlimits-Konfiguration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Ressourcenlimits</h3>
            
            {/* CPU-Konfiguration */}
            <div className="mb-6">
              <h4 className="text-md font-medium text-gray-200 mb-3">CPU-Konfiguration</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Mindest-CPU-Kerne
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={vpsData.maxCpu}
                    value={vpsData.minCpu}
                    onChange={(e) => {
                      const newMin = parseInt(e.target.value) || 1;
                      setVpsData({
                        ...vpsData, 
                        minCpu: newMin,
                        defaultCpu: newMin // Minimum is always included
                      });
                    }}
                    className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Maximale CPU-Kerne
                  </label>
                  <input
                    type="number"
                    min={vpsData.minCpu}
                    value={vpsData.maxCpu}
                    onChange={(e) => setVpsData({...vpsData, maxCpu: parseInt(e.target.value) || 1})}
                    className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  />
                </div>
              </div>
            </div>

            {/* RAM-Konfiguration */}
            <div className="mb-6">
              <h4 className="text-md font-medium text-gray-200 mb-3">RAM-Konfiguration</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Mindest-RAM (GB)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={vpsData.maxRam}
                    value={vpsData.minRam}
                    onChange={(e) => {
                      const newMin = parseInt(e.target.value) || 1;
                      setVpsData({
                        ...vpsData, 
                        minRam: newMin,
                        defaultRam: newMin // Minimum is always included
                      });
                    }}
                    className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Maximales RAM (GB)
                  </label>
                  <input
                    type="number"
                    min={vpsData.minRam}
                    value={vpsData.maxRam}
                    onChange={(e) => setVpsData({...vpsData, maxRam: parseInt(e.target.value) || 1})}
                    className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  />
                </div>
              </div>
            </div>

            {/* Speicher-Konfiguration */}
            <div>
              <h4 className="text-md font-medium text-gray-200 mb-3">Speicher-Konfiguration</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Mindestspeicher (GB)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={vpsData.maxStorage}
                    value={vpsData.minStorage}
                    onChange={(e) => {
                      const newMin = parseInt(e.target.value) || 1;
                      setVpsData({
                        ...vpsData, 
                        minStorage: newMin,
                        defaultStorage: newMin // Minimum is always included
                      });
                    }}
                    className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Maximaler Speicher (GB)
                  </label>
                  <input
                    type="number"
                    min={vpsData.minStorage}
                    value={vpsData.maxStorage}
                    onChange={(e) => setVpsData({...vpsData, maxStorage: parseInt(e.target.value) || 1})}
                    className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Preiskonfiguration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Preiskonfiguration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Grundpreis (€/Monat)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={vpsData.basePrice}
                  onChange={(e) => setVpsData({...vpsData, basePrice: parseFloat(e.target.value) || 0})}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  required
                />
                <p className="text-xs text-gray-400 mt-1">Grundpreis pro Monat für diese Konfiguration</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  RAM-Preis pro GB (€/Monat)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={vpsData.ramPricePerGB}
                  onChange={(e) => setVpsData({...vpsData, ramPricePerGB: parseFloat(e.target.value) || 0})}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  required
                />
                <p className="text-xs text-gray-400 mt-1">Zusätzliche Kosten pro GB RAM</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  CPU-Preis pro vCore (€/Monat)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={vpsData.cpuPricePerVCore}
                  onChange={(e) => setVpsData({...vpsData, cpuPricePerVCore: parseFloat(e.target.value) || 0})}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  required
                />
                <p className="text-xs text-gray-400 mt-1">Zusätzliche Kosten pro CPU-Kern</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Speicher-Preis pro 10GB (€/Monat)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={vpsData.storagePricePer10GB}
                  onChange={(e) => setVpsData({...vpsData, storagePricePer10GB: parseFloat(e.target.value) || 0})}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  required
                />
                <p className="text-xs text-gray-400 mt-1">Zusätzliche Kosten pro 10GB Speicher</p>
              </div>
            </div>
          </div>

          {/* Status-Konfiguration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Status</h3>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  checked={vpsData.isActive}
                  onChange={() => setVpsData({...vpsData, isActive: true})}
                  className="text-green-600"
                />
                <span className="text-gray-300">Aktiv</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  checked={!vpsData.isActive}
                  onChange={() => setVpsData({...vpsData, isActive: false})}
                  className="text-red-600"
                />
                <span className="text-gray-300">Inaktiv</span>
              </label>
            </div>
            <p className="text-xs text-gray-400 mt-2">
              Inaktive Konfigurationen sind nicht für neue Bestellungen verfügbar
            </p>
          </div>

          {/* Metadaten (schreibgeschützt) */}
          {vpsData.createdAt && (
            <div className="bg-gray-700/30 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-100 mb-4">Metadaten</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-400">
                <div>
                  <strong>Erstellt:</strong> {new Date(vpsData.createdAt).toLocaleString()}
                </div>
                <div>
                  <strong>Zuletzt aktualisiert:</strong> {new Date(vpsData.updatedAt).toLocaleString()}
                </div>
              </div>
            </div>
          )}

          {/* Aktionen */}
          <div className="flex justify-end gap-3 pt-6 border-t border-gray-700">
            <button
              type="button"
              onClick={handleClose}
              className="px-6 py-2 text-gray-300 hover:text-gray-100 transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white rounded-lg font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Wird aktualisiert...' : 'Konfiguration aktualisieren'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}