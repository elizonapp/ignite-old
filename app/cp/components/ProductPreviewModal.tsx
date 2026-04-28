"use client";

import { useState } from "react";
import { XMarkIcon, CheckIcon, EyeIcon } from "@heroicons/react/24/outline";
import { Product } from "@/lib/types/products";

interface ProductPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  product: Product | null;
  action: 'create' | 'edit' | 'delete';
}

export default function ProductPreviewModal({
  isOpen,
  onClose,
  onConfirm,
  product,
  action
}: ProductPreviewModalProps) {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm();
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !product) return null;

  const getActionText = () => {
    switch (action) {
      case 'create': return 'Produkt erstellen';
      case 'edit': return 'Änderungen speichern';
      case 'delete': return 'Produkt löschen';
      default: return 'Bestätigen';
    }
  };

  const getActionColor = () => {
    switch (action) {
      case 'create': return 'from-green-600 to-blue-600 hover:from-green-500 hover:to-blue-500';
      case 'edit': return 'from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500';
      case 'delete': return 'from-red-600 to-red-700 hover:from-red-500 hover:to-red-600';
      default: return 'from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500';
    }
  };

  const parseConfiguration = (configString: string) => {
    try {
      return JSON.parse(configString);
    } catch {
      return {};
    }
  };

  const parseFeatures = (features: string[] | string) => {
    if (Array.isArray(features)) {
      return features;
    }
    try {
      return JSON.parse(features);
    } catch {
      return [];
    }
  };

  const config = parseConfiguration(product.configuration);
  const features = parseFeatures(product.features);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <EyeIcon className="w-6 h-6 text-blue-400" />
              <div>
                <h2 className="text-2xl font-semibold text-gray-100">
                  Vorschau: Überprüfen Sie, ob alles korrekt ist
                </h2>
                <p className="text-gray-400">Produktdetails vor dem {action === 'create' ? 'Erstellen' : action === 'edit' ? 'Bearbeiten' : 'Löschen'} überprüfen</p>
              </div>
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
          {/* Basic Information */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Grundinformationen</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Produktname</label>
                <div className="text-gray-100 font-medium">{product.name}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Kategorie</label>
                <div className="text-gray-100">{product.category}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Typ</label>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                  product.type === 'VPS' ? 'bg-blue-100 text-blue-800' :
                  product.type === 'DEDICATED' ? 'bg-purple-100 text-purple-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {product.type}
                </span>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Status</label>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                  product.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                  product.status === 'INACTIVE' ? 'bg-gray-100 text-gray-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {product.status}
                </span>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-1">Beschreibung</label>
                <div className="text-gray-100 bg-gray-600/50 p-3 rounded">{product.description}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Grundpreis</label>
                <div className="text-gray-100 font-medium text-lg">€{(product.basePrice || 0).toFixed(2)}/Monat</div>
              </div>
            </div>
          </div>

          {/* Configuration */}
          {product.type === 'VPS' && config.cpu && (
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-100 mb-4">VPS-Konfiguration</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* CPU Configuration */}
                {config.cpu && (
                  <div className="bg-gray-600/50 p-3 rounded">
                    <h4 className="font-medium text-gray-200 mb-2">CPU-Konfiguration</h4>
                    <div className="space-y-1 text-sm text-gray-300">
                      <div>Min. Kerne: <span className="text-gray-100">{config.cpu.min}</span></div>
                      <div>Max. Kerne: <span className="text-gray-100">{config.cpu.max}</span></div>
                      <div>Standard: <span className="text-gray-100">{config.cpu.default}</span></div>
                      <div>Preis/Kern: <span className="text-gray-100">€{config.cpu.pricePerCore?.toFixed(2)}</span></div>
                    </div>
                  </div>
                )}

                {/* RAM Configuration */}
                {config.ram && (
                  <div className="bg-gray-600/50 p-3 rounded">
                    <h4 className="font-medium text-gray-200 mb-2">RAM-Konfiguration</h4>
                    <div className="space-y-1 text-sm text-gray-300">
                      <div>Min. RAM: <span className="text-gray-100">{config.ram.min} GB</span></div>
                      <div>Max. RAM: <span className="text-gray-100">{config.ram.max} GB</span></div>
                      <div>Standard: <span className="text-gray-100">{config.ram.default} GB</span></div>
                      <div>Preis/GB: <span className="text-gray-100">€{config.ram.pricePerGB?.toFixed(2)}</span></div>
                    </div>
                  </div>
                )}

                {/* Storage Configuration */}
                {config.storage && (
                  <div className="bg-gray-600/50 p-3 rounded">
                    <h4 className="font-medium text-gray-200 mb-2">Speicher-Konfiguration</h4>
                    <div className="space-y-1 text-sm text-gray-300">
                      <div>Min. Speicher: <span className="text-gray-100">{config.storage.min} GB</span></div>
                      <div>Max. Speicher: <span className="text-gray-100">{config.storage.max} GB</span></div>
                      <div>Standard: <span className="text-gray-100">{config.storage.default} GB</span></div>
                      <div>Preis/10GB: <span className="text-gray-100">€{config.storage.pricePer10GB?.toFixed(2)}</span></div>
                      <div>Typ: <span className="text-gray-100">{config.storage.type}</span></div>
                    </div>
                  </div>
                )}
              </div>

              {/* Network & Additional Features */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                {config.network && (
                  <div className="bg-gray-600/50 p-3 rounded">
                    <h4 className="font-medium text-gray-200 mb-2">Netzwerk</h4>
                    <div className="space-y-1 text-sm text-gray-300">
                      <div>Bandbreite: <span className="text-gray-100">{config.network.bandwidth}</span></div>
                      <div>Traffic: <span className="text-gray-100">{config.network.includedTraffic} GB</span></div>
                      <div>Extra/GB: <span className="text-gray-100">€{config.network.pricePerGB?.toFixed(2)}</span></div>
                    </div>
                  </div>
                )}

                <div className="bg-gray-600/50 p-3 rounded">
                  <h4 className="font-medium text-gray-200 mb-2">Zusätzliche Optionen</h4>
                  <div className="space-y-1 text-sm text-gray-300">
                    <div>Virtualisierung: <span className="text-gray-100">{config.virtualization}</span></div>
                    {config.backups && (
                      <div>Backups: <span className="text-gray-100">€{config.backups.pricePerGB?.toFixed(2)}/GB</span></div>
                    )}
                    {config.monitoring?.premium && (
                      <div>Premium-Monitoring: <span className="text-gray-100">€{config.monitoring.premiumPrice?.toFixed(2)}</span></div>
                    )}
                  </div>
                </div>
              </div>

              {/* Locations */}
              {config.locations && config.locations.length > 0 && (
                <div className="bg-gray-600/50 p-3 rounded mt-4">
                  <h4 className="font-medium text-gray-200 mb-2">Verfügbare Standorte</h4>
                  <div className="flex flex-wrap gap-2">
                    {config.locations.map((location: string, index: number) => (
                      <span key={index} className="px-2 py-1 bg-blue-600/30 text-blue-200 text-xs rounded-full">
                        {location}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Features */}
          {features.length > 0 && (
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-100 mb-4">Features</h3>
              <div className="flex flex-wrap gap-2">
                {features.map((feature: string, index: number) => (
                  <span key={index} className="px-3 py-1 bg-green-600/30 text-green-200 text-sm rounded-full">
                    ✓ {feature}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Pricing Information */}
          {product.cpuFamily && (
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-100 mb-4">Preisinformationen</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">CPU-Familie</label>
                  <div className="text-gray-100">{product.cpuFamily}</div>
                </div>
                {product.cpuPricePerVCore && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">CPU-Preis/vCore</label>
                    <div className="text-gray-100">€{(product.cpuPricePerVCore || 0).toFixed(2)}</div>
                  </div>
                )}
                {product.ramPricePerGB && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">RAM-Preis/GB</label>
                    <div className="text-gray-100">€{(product.ramPricePerGB || 0).toFixed(2)}</div>
                  </div>
                )}
                {product.storagePricePer10GB && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Speicher-Preis/10GB</label>
                    <div className="text-gray-100">€{(product.storagePricePer10GB || 0).toFixed(2)}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Warning for Delete Action */}
          {action === 'delete' && (
            <div className="bg-red-900/30 border border-red-700 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-red-300">
                <div className="w-5 h-5 rounded-full bg-red-600 flex items-center justify-center text-white text-xs font-bold">!</div>
                <div>
                  <h4 className="font-medium">Warnung: Diese Aktion kann nicht rückgängig gemacht werden</h4>
                  <p className="text-sm text-red-400 mt-1">
                    Das Löschen dieses Produkts entfernt es dauerhaft aus dem System. 
                    Bestehende Services, die dieses Produkt verwenden, werden nicht beeinträchtigt, aber es können keine neuen Services erstellt werden.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 p-6 pt-0">
          <button
            onClick={onClose}
            className="px-6 py-2 text-gray-300 hover:text-gray-100 transition-colors"
          >
            Abbrechen
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className={`px-6 py-2 bg-gradient-to-r ${getActionColor()} text-white rounded-lg font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2`}
          >
            {loading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              <CheckIcon className="w-4 h-4" />
            )}
            {loading ? `${getActionText()}...` : getActionText()}
          </button>
        </div>
      </div>
    </div>
  );
}