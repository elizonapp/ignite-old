"use client";

import { useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { adminApiClient } from "@/lib/hooks/admin-api-client";

interface VPSProductData {
  name: string;
  category: string;
  description: string;
  basePrice: number;
  features: string[];
  configuration: {
    cpu: {
      min: number;
      max: number;
      default: number;
      pricePerCore: number;
    };
    ram: {
      min: number;
      max: number;
      default: number;
      pricePerGB: number;
    };
    storage: {
      min: number;
      max: number;
      default: number;
      pricePer10GB: number;
      type: string;
    };
    network: {
      bandwidth: string;
      includedTraffic: number;
      pricePerGB: number;
      ipv4Addresses: number;
      ipv6Support: boolean;
    };
    locations: string[];
    virtualization: string;
    backups: {
      available: boolean;
      pricePerGB: number;
    };
    monitoring: {
      included: boolean;
      premium: boolean;
      premiumPrice: number;
    };
  };
  status: 'ACTIVE' | 'INACTIVE';
}

interface CreateVPSProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (product: any) => void;
}

export default function CreateVPSProductModal({
  isOpen,
  onClose,
  onSuccess
}: CreateVPSProductModalProps) {
  const [productData, setProductData] = useState<VPSProductData>({
    name: '',
    category: 'Basic',
    description: '',
    basePrice: 0,
    features: [],
    configuration: {
      cpu: {
        min: 1,
        max: 1,
        default: 1,
        pricePerCore: 0
      },
      ram: {
        min: 1,
        max: 1,
        default: 1,
        pricePerGB: 0
      },
      storage: {
        min: 10,
        max: 10,
        default: 10,
        pricePer10GB: 0,
        type: 'SSD'
      },
      network: {
        bandwidth: '100 Mbps',
        includedTraffic: 0,
        pricePerGB: 0,
        ipv4Addresses: 1,
        ipv6Support: false
      },
      locations: [],
      virtualization: 'KVM',
      backups: {
        available: false,
        pricePerGB: 0
      },
      monitoring: {
        included: false,
        premium: false,
        premiumPrice: 0
      }
    },
    status: 'ACTIVE'
  });
  
  const [currentFeature, setCurrentFeature] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [loading, setLoading] = useState(false);
  const availableLocations: string[] = [];

  const addFeature = () => {
    if (currentFeature.trim() && !productData.features.includes(currentFeature.trim())) {
      setProductData({
        ...productData,
        features: [...productData.features, currentFeature.trim()]
      });
      setCurrentFeature('');
    }
  };

  const removeFeature = (index: number) => {
    setProductData({
      ...productData,
      features: productData.features.filter((_, i) => i !== index)
    });
  };

  const addLocation = () => {
    if (currentLocation.trim() && !productData.configuration.locations.includes(currentLocation.trim())) {
      setProductData({
        ...productData,
        configuration: {
          ...productData.configuration,
          locations: [...productData.configuration.locations, currentLocation.trim()]
        }
      });
      setCurrentLocation('');
    }
  };

  const removeLocation = (index: number) => {
    setProductData({
      ...productData,
      configuration: {
        ...productData.configuration,
        locations: productData.configuration.locations.filter((_, i) => i !== index)
      }
    });
  };

  const handleSubmit = async () => {
    if (!productData.name.trim() || !productData.description.trim()) {
      alert('Bitte füllen Sie alle erforderlichen Felder aus');
      return;
    }

    setLoading(true);
    try {
      // Transform the nested configuration structure to the flat structure expected by the VPS calculator
      const flatConfiguration = {
        // VPS Calculator specific fields
        minRam: productData.configuration.ram.min,
        maxRam: productData.configuration.ram.max,
        minCpu: productData.configuration.cpu.min,
        maxCpu: productData.configuration.cpu.max,
        minStorage: productData.configuration.storage.min,
        maxStorage: productData.configuration.storage.max,
        storageStep: 10, // 10GB increments
        includedRam: productData.configuration.ram.default,
        includedCpu: productData.configuration.cpu.default,
        includedStorage: productData.configuration.storage.default,
        // Keep the original nested structure for advanced configuration
        cpu: productData.configuration.cpu,
        ram: productData.configuration.ram,
        storage: productData.configuration.storage,
        network: productData.configuration.network,
        locations: productData.configuration.locations,
        virtualization: productData.configuration.virtualization,
        backups: productData.configuration.backups,
        monitoring: productData.configuration.monitoring
      };

      const response = await adminApiClient.createProduct({
        name: productData.name,
        type: 'VPS',
        category: productData.category,
        description: productData.description,
        basePrice: productData.basePrice,
        configuration: flatConfiguration,
        features: productData.features,
        status: productData.status
      });

      if (response.error) {
        throw new Error(response.error);
      }

      onSuccess((response.data as any)?.product);
      handleClose();
    } catch (error) {
      console.error('Create VPS product error:', error);
      alert(`Erstellen des VPS-Produkts fehlgeschlagen: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setProductData({
      name: '',
      category: 'Basic',
      description: '',
      basePrice: 0,
      features: [],
      configuration: {
        cpu: {
          min: 1,
          max: 1,
          default: 1,
          pricePerCore: 0
        },
        ram: {
          min: 1,
          max: 1,
          default: 1,
          pricePerGB: 0
        },
        storage: {
          min: 10,
          max: 10,
          default: 10,
          pricePer10GB: 0,
          type: 'SSD'
        },
        network: {
          bandwidth: '100 Mbps',
          includedTraffic: 0,
          pricePerGB: 0,
          ipv4Addresses: 1,
          ipv6Support: false
        },
        locations: [],
        virtualization: 'KVM',
        backups: {
          available: false,
          pricePerGB: 0
        },
        monitoring: {
          included: false,
          premium: false,
          premiumPrice: 0
        }
      },
      status: 'ACTIVE'
    });
    setCurrentFeature('');
    setCurrentLocation('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-semibold text-gray-100">VPS-Produkt erstellen</h2>
            <button
              onClick={handleClose}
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
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Produktname *
                </label>
                <input
                  type="text"
                  value={productData.name}
                  onChange={(e) => setProductData({...productData, name: e.target.value})}
                  placeholder="z.B. VPS Basic Intel"
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Kategorie</label>
                <select
                  value={productData.category}
                  onChange={(e) => setProductData({...productData, category: e.target.value})}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                >
                  <option value="Basic">Basis</option>
                  <option value="Standard">Standard</option>
                  <option value="Premium">Premium</option>
                  <option value="Enterprise">Enterprise</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Beschreibung *
                </label>
                <textarea
                  value={productData.description}
                  onChange={(e) => setProductData({...productData, description: e.target.value})}
                  placeholder="Beschreiben Sie dieses VPS-Produkt..."
                  rows={3}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Grundpreis (€/Monat)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={productData.basePrice}
                  onChange={(e) => setProductData({...productData, basePrice: parseFloat(e.target.value) || 0})}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                <select
                  value={productData.status}
                  onChange={(e) => setProductData({...productData, status: e.target.value as 'ACTIVE' | 'INACTIVE'})}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                >
                  <option value="ACTIVE">Aktiv</option>
                  <option value="INACTIVE">Inaktiv</option>
                </select>
              </div>
            </div>
          </div>

          {/* CPU Configuration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">CPU-Konfiguration</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Min. Kerne</label>
                <input
                  type="number"
                  min="1"
                  value={productData.configuration.cpu.min}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      cpu: { ...productData.configuration.cpu, min: parseInt(e.target.value) || 1 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Max. Kerne</label>
                <input
                  type="number"
                  min="1"
                  value={productData.configuration.cpu.max}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      cpu: { ...productData.configuration.cpu, max: parseInt(e.target.value) || 1 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Standard-Kerne</label>
                <input
                  type="number"
                  min="1"
                  value={productData.configuration.cpu.default}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      cpu: { ...productData.configuration.cpu, default: parseInt(e.target.value) || 1 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Preis pro Kern (€)</label>
                <input
                  type="number"
                  step="0.01"
                  value={productData.configuration.cpu.pricePerCore}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      cpu: { ...productData.configuration.cpu, pricePerCore: parseFloat(e.target.value) || 0 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
            </div>
          </div>

          {/* RAM Configuration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">RAM-Konfiguration</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Min. RAM (GB)</label>
                <input
                  type="number"
                  min="1"
                  value={productData.configuration.ram.min}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      ram: { ...productData.configuration.ram, min: parseInt(e.target.value) || 1 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Max. RAM (GB)</label>
                <input
                  type="number"
                  min="1"
                  value={productData.configuration.ram.max}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      ram: { ...productData.configuration.ram, max: parseInt(e.target.value) || 1 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Standard-RAM (GB)</label>
                <input
                  type="number"
                  min="1"
                  value={productData.configuration.ram.default}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      ram: { ...productData.configuration.ram, default: parseInt(e.target.value) || 1 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Preis pro GB (€)</label>
                <input
                  type="number"
                  step="0.01"
                  value={productData.configuration.ram.pricePerGB}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      ram: { ...productData.configuration.ram, pricePerGB: parseFloat(e.target.value) || 0 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
            </div>
          </div>

          {/* Storage Configuration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Speicher-Konfiguration</h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Min. Speicher (GB)</label>
                <input
                  type="number"
                  min="10"
                  value={productData.configuration.storage.min}
                  onChange={(e) => {
                    const newMin = parseInt(e.target.value) || 10;
                    if (newMin > productData.configuration.storage.max) {
                      alert('Mindestspeicher kann nicht größer als Maximalspeicher sein');
                      return;
                    }
                    setProductData({
                      ...productData,
                      configuration: {
                        ...productData.configuration,
                        storage: { 
                          ...productData.configuration.storage, 
                          min: newMin,
                          default: Math.max(newMin, productData.configuration.storage.default) // Auto-adjust default if needed
                        }
                      }
                    });
                  }}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Max. Speicher (GB)</label>
                <input
                  type="number"
                  min="10"
                  value={productData.configuration.storage.max}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      storage: { ...productData.configuration.storage, max: parseInt(e.target.value) || 10 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Standard-Speicher (GB)</label>
                <input
                  type="number"
                  min="10"
                  value={productData.configuration.storage.default}
                  onChange={(e) => {
                    const newDefault = parseInt(e.target.value) || 10;
                    if (newDefault < productData.configuration.storage.min) {
                      alert('Standard-Speicher kann nicht kleiner als Mindestspeicher sein');
                      return;
                    }
                    setProductData({
                      ...productData,
                      configuration: {
                        ...productData.configuration,
                        storage: { ...productData.configuration.storage, default: newDefault }
                      }
                    });
                  }}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Preis pro 10GB (€)</label>
                <input
                  type="number"
                  step="0.01"
                  value={productData.configuration.storage.pricePer10GB}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      storage: { ...productData.configuration.storage, pricePer10GB: parseFloat(e.target.value) || 0 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Speichertyp</label>
                <select
                  value={productData.configuration.storage.type}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      storage: { ...productData.configuration.storage, type: e.target.value }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                >
                  <option value="SSD">SSD</option>
                  <option value="NVMe">NVMe SSD</option>
                  <option value="HDD">HDD</option>
                </select>
              </div>
            </div>
          </div>

          {/* Network Configuration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Netzwerk-Konfiguration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Bandbreite</label>
                <select
                  value={productData.configuration.network.bandwidth}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      network: { ...productData.configuration.network, bandwidth: e.target.value }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                >
                  <option value="100 Mbps">100 Mbps</option>
                  <option value="1 Gbps">1 Gbps</option>
                  <option value="10 Gbps">10 Gbps</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Enthaltener Traffic (GB)</label>
                <input
                  type="number"
                  value={productData.configuration.network.includedTraffic}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      network: { ...productData.configuration.network, includedTraffic: parseInt(e.target.value) || 0 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Preis pro GB (€)</label>
                <input
                  type="number"
                  step="0.001"
                  value={productData.configuration.network.pricePerGB}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      network: { ...productData.configuration.network, pricePerGB: parseFloat(e.target.value) || 0 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">IPv4-Adressen</label>
                <select
                  value={productData.configuration.network.ipv4Addresses}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      network: { ...productData.configuration.network, ipv4Addresses: parseInt(e.target.value) }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                >
                  <option value={1}>1 IPv4</option>
                </select>
                <p className="text-xs text-gray-400 mt-1">Auf eine IPv4-Adresse festgelegt</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">IPv6-Unterstützung</label>
                <select
                  value={productData.configuration.network.ipv6Support ? 'true' : 'false'}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      network: { ...productData.configuration.network, ipv6Support: e.target.value === 'true' }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                >
                  <option value="true">Aktiviert</option>
                  <option value="false">Deaktiviert</option>
                </select>
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Features</h3>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={currentFeature}
                onChange={(e) => setCurrentFeature(e.target.value)}
                placeholder="Feature hinzufügen..."
                className="flex-1 px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                onKeyPress={(e) => e.key === 'Enter' && addFeature()}
              />
              <button
                onClick={addFeature}
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded"
              >
                Hinzufügen
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {productData.features.map((feature, index) => (
                <span
                  key={index}
                  className="bg-blue-900/50 text-blue-200 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                >
                  {feature}
                  <button
                    onClick={() => removeFeature(index)}
                    className="text-blue-300 hover:text-blue-100"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Locations */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Verfügbare Standorte</h3>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">Standort hinzufügen</label>
              <div className="flex gap-2">
                <select
                  value={currentLocation}
                  onChange={(e) => setCurrentLocation(e.target.value)}
                  className="flex-1 px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                >
                  <option value="">Standort auswählen...</option>
                  {availableLocations.map((location) => (
                    <option 
                      key={location} 
                      value={location}
                      disabled={productData.configuration.locations.includes(location)}
                    >
                      {location}
                    </option>
                  ))}
                </select>
                <button
                  onClick={addLocation}
                  disabled={!currentLocation || productData.configuration.locations.includes(currentLocation)}
                  className="bg-green-600 hover:bg-green-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-4 py-2 rounded transition-colors"
                >
                  Hinzufügen
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {productData.configuration.locations.map((location, index) => (
                <span
                  key={index}
                  className="bg-green-900/50 text-green-200 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                >
                  {location}
                  <button
                    onClick={() => removeLocation(index)}
                    className="text-green-300 hover:text-green-100"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-700 flex justify-end gap-3">
          <button
            onClick={handleClose}
            disabled={loading}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white rounded-lg font-semibold transition-colors"
          >
            Abbrechen
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !productData.name.trim() || !productData.description.trim()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg font-semibold transition-colors"
          >
            {loading ? 'Wird erstellt...' : 'VPS-Produkt erstellen'}
          </button>
        </div>
      </div>
    </div>
  );
}