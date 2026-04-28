"use client";

import { useState, useEffect } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { adminApiClient } from "@/lib/hooks/admin-api-client";

interface Product {
  id: string;
  name: string;
  type: 'VPS' | 'DEDICATED' | 'ADDON';
  category: string;
  description: string;
  basePrice: number;
  configuration: string | object; // Kann JSON string oder object sein
  features: string | string[]; // Kann JSON string oder array sein
  status: 'ACTIVE' | 'INACTIVE' | 'SOLD_OUT';
  createdAt: string;
  updatedAt: string;
}

interface NewDedicatedEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData: Product | null;
}

export default function NewDedicatedEditModal({
  isOpen,
  onClose,
  onSuccess,
  initialData
}: NewDedicatedEditModalProps) {
  const [productData, setProductData] = useState<Product>({
    id: '',
    name: '',
    type: 'DEDICATED',
    category: 'Essential',
    description: '',
    basePrice: 89.99,
    configuration: {},
    features: [],
    status: 'ACTIVE',
    createdAt: '',
    updatedAt: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Parse configuration und features sicher
  const parseConfiguration = (config: string | object): object => {
    if (typeof config === 'string') {
      try {
        return JSON.parse(config);
      } catch {
        return {};
      }
    }
    return config || {};
  };

  const parseFeatures = (features: string | string[]): string[] => {
    if (typeof features === 'string') {
      try {
        return JSON.parse(features);
      } catch {
        return [];
      }
    }
    return features || [];
  };

  useEffect(() => {
    if (initialData) {
      const safeInitialData = {
        ...initialData,
        configuration: parseConfiguration(initialData.configuration),
        features: parseFeatures(initialData.features)
      };
      setProductData(safeInitialData);
    }
  }, [initialData]);

  const handleSubmit = async () => {
    if (!productData.name.trim() || !productData.description.trim()) {
      setError('Bitte füllen Sie alle erforderlichen Felder aus');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const updateData = {
        id: productData.id,
        name: productData.name,
        type: productData.type,
        category: productData.category,
        description: productData.description,
        basePrice: productData.basePrice,
        configuration: typeof productData.configuration === 'object' 
          ? productData.configuration 
          : JSON.parse(productData.configuration as string),
        features: Array.isArray(productData.features) 
          ? productData.features 
          : JSON.parse(productData.features as string),
        status: productData.status
      };

      console.log('Updating product with data:', updateData);

      const response = await adminApiClient.put('/admin/products', updateData);
      
      if (response.status >= 200 && response.status < 300) {
        onSuccess();
        onClose();
      } else {
        console.error('Update failed:', response.error);
        setError(response.error || 'Fehler beim Aktualisieren des Produkts');
      }
    } catch (error) {
      console.error('Update error:', error);
      setError('Fehler beim Aktualisieren des Produkts');
    } finally {
      setLoading(false);
    }
  };

  const updateConfiguration = (key: string, value: any) => {
    setProductData(prev => ({
      ...prev,
      configuration: {
        ...parseConfiguration(prev.configuration),
        [key]: value
      }
    }));
  };

  const updateFeature = (index: number, value: string) => {
    const features = parseFeatures(productData.features);
    const newFeatures = [...features];
    newFeatures[index] = value;
    setProductData(prev => ({
      ...prev,
      features: newFeatures
    }));
  };

  const addFeature = () => {
    const features = parseFeatures(productData.features);
    setProductData(prev => ({
      ...prev,
      features: [...features, 'Neue Funktion']
    }));
  };

  const removeFeature = (index: number) => {
    const features = parseFeatures(productData.features);
    setProductData(prev => ({
      ...prev,
      features: features.filter((_, i) => i !== index)
    }));
  };

  const config: any = parseConfiguration(productData.configuration);
  const features = parseFeatures(productData.features);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-xl font-semibold text-gray-100">
            Dedicated Server bearbeiten
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {error && (
            <div className="bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {/* Grundlegende Informationen */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-100">Grundlegende Informationen</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={productData.name}
                  onChange={(e) => setProductData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Server Name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Kategorie
                </label>
                <select
                  value={productData.category}
                  onChange={(e) => setProductData(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Essential">Essential</option>
                  <option value="Professional">Professional</option>
                  <option value="Enterprise">Enterprise</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Grundpreis (€/Monat) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={productData.basePrice}
                  onChange={(e) => setProductData(prev => ({ ...prev, basePrice: parseFloat(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Status
                </label>
                <select
                  value={productData.status}
                  onChange={(e) => setProductData(prev => ({ ...prev, status: e.target.value as any }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ACTIVE">Aktiv</option>
                  <option value="INACTIVE">Inaktiv</option>
                  <option value="SOLD_OUT">Ausverkauft</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Beschreibung *
              </label>
              <textarea
                value={productData.description}
                onChange={(e) => setProductData(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Beschreibung des Servers"
              />
            </div>
          </div>

          {/* Konfiguration */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-100">Server-Konfiguration</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* CPU */}
              <div className="bg-gray-700/50 p-4 rounded-lg">
                <h4 className="text-md font-medium text-gray-200 mb-3">CPU</h4>
                <div className="space-y-2">
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Modell</label>
                    <input
                      type="text"
                      value={config.cpu?.model || ''}
                      onChange={(e) => updateConfiguration('cpu', { ...config.cpu, model: e.target.value })}
                      className="w-full px-2 py-1 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Kerne</label>
                    <input
                      type="number"
                      value={config.cpu?.cores || ''}
                      onChange={(e) => updateConfiguration('cpu', { ...config.cpu, cores: parseInt(e.target.value) || 0 })}
                      className="w-full px-2 py-1 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Threads</label>
                    <input
                      type="number"
                      value={config.cpu?.threads || ''}
                      onChange={(e) => updateConfiguration('cpu', { ...config.cpu, threads: parseInt(e.target.value) || 0 })}
                      className="w-full px-2 py-1 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Frequenz</label>
                    <input
                      type="text"
                      value={config.cpu?.frequency || ''}
                      onChange={(e) => updateConfiguration('cpu', { ...config.cpu, frequency: e.target.value })}
                      className="w-full px-2 py-1 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* RAM */}
              <div className="bg-gray-700/50 p-4 rounded-lg">
                <h4 className="text-md font-medium text-gray-200 mb-3">RAM</h4>
                <div className="space-y-2">
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Größe (GB)</label>
                    <input
                      type="number"
                      value={config.ram?.size || ''}
                      onChange={(e) => updateConfiguration('ram', { ...config.ram, size: parseInt(e.target.value) || 0 })}
                      className="w-full px-2 py-1 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Typ</label>
                    <select
                      value={config.ram?.type || ''}
                      onChange={(e) => updateConfiguration('ram', { ...config.ram, type: e.target.value })}
                      className="w-full px-2 py-1 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    >
                      <option value="">Wählen...</option>
                      <option value="DDR4">DDR4</option>
                      <option value="DDR5">DDR5</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Geschwindigkeit</label>
                    <input
                      type="text"
                      value={config.ram?.speed || ''}
                      onChange={(e) => updateConfiguration('ram', { ...config.ram, speed: e.target.value })}
                      className="w-full px-2 py-1 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                      placeholder="z.B. 2400 MHz"
                    />
                  </div>
                </div>
              </div>

              {/* Storage */}
              <div className="bg-gray-700/50 p-4 rounded-lg">
                <h4 className="text-md font-medium text-gray-200 mb-3">Storage</h4>
                <div className="space-y-2">
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Typ</label>
                    <select
                      value={config.storage?.type || ''}
                      onChange={(e) => updateConfiguration('storage', { ...config.storage, type: e.target.value })}
                      className="w-full px-2 py-1 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    >
                      <option value="">Wählen...</option>
                      <option value="SSD">SSD</option>
                      <option value="NVMe">NVMe</option>
                      <option value="HDD">HDD</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Größe (GB)</label>
                    <input
                      type="number"
                      value={config.storage?.size || ''}
                      onChange={(e) => updateConfiguration('storage', { ...config.storage, size: parseInt(e.target.value) || 0 })}
                      className="w-full px-2 py-1 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">RAID</label>
                    <select
                      value={config.storage?.raid || ''}
                      onChange={(e) => updateConfiguration('storage', { ...config.storage, raid: e.target.value })}
                      className="w-full px-2 py-1 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    >
                      <option value="">Wählen...</option>
                      <option value="RAID 0">RAID 0</option>
                      <option value="RAID 1">RAID 1</option>
                      <option value="RAID 5">RAID 5</option>
                      <option value="RAID 10">RAID 10</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-100">Features</h3>
            
            <div className="space-y-2">
              {features.map((feature, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={feature}
                    onChange={(e) => updateFeature(index, e.target.value)}
                    className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => removeFeature(index)}
                    className="px-3 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                  >
                    Entfernen
                  </button>
                </div>
              ))}
              
              <button
                onClick={addFeature}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
              >
                Feature hinzufügen
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-300 hover:text-gray-100 transition-colors"
          >
            Abbrechen
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Speichern...' : 'Speichern'}
          </button>
        </div>
      </div>
    </div>
  );
}
