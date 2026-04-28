"use client";

import { useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { adminApiClient } from "@/lib/hooks/admin-api-client";

interface DedicatedProductData {
  name: string;
  category: string;
  description: string;
  basePrice: number;
  setupFee: number;
  features: string[];
  configuration: {
    cpu: {
      model: string;
      cores: number;
      threads: number;
      frequency: string;
    };
    ram: {
      size: number;
      type: string;
      speed: string;
    };
    storage: {
      drives: Array<{
        type: string;
        size: number;
        quantity: number;
      }>;
      raid: string[];
    };
    network: {
      ports: Array<{
        speed: string;
        quantity: number;
      }>;
      includedTraffic: number;
      pricePerGB: number;
    };
    power: {
      consumption: number;
      redundancy: boolean;
    };
    management: {
      ipmi: boolean;
      kvm: boolean;
      rescue: boolean;
    };
    locations: string[];
    operatingSystems: string[];
  };
  status: 'ACTIVE' | 'INACTIVE';
}

interface CreateDedicatedProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (product: any) => void;
}

export default function CreateDedicatedProductModal({
  isOpen,
  onClose,
  onSuccess
}: CreateDedicatedProductModalProps) {
  const [productData, setProductData] = useState<DedicatedProductData>({
    name: '',
    category: 'Essential',
    description: '',
    basePrice: 89.99,
    setupFee: 0,
    features: ['IPMI Access', 'Full Root Access', '24/7 Support', 'DDoS Protection'],
    configuration: {
      cpu: {
        model: 'Intel Xeon E5-2690',
        cores: 8,
        threads: 16,
        frequency: '2.9 GHz'
      },
      ram: {
        size: 32,
        type: 'DDR4',
        speed: '2400 MHz'
      },
      storage: {
        drives: [
          {
            type: 'SSD',
            size: 1000,
            quantity: 2
          }
        ],
        raid: ['RAID 0', 'RAID 1', 'RAID 5', 'RAID 10']
      },
      network: {
        ports: [
          {
            speed: '1 Gbps',
            quantity: 1
          }
        ],
        includedTraffic: 10000, // GB
        pricePerGB: 0.01
      },
      power: {
        consumption: 350, // Watts
        redundancy: true
      },
      management: {
        ipmi: true,
        kvm: true,
        rescue: true
      },
      locations: ['Frankfurt', 'Amsterdam', 'New York'],
      operatingSystems: ['Ubuntu', 'Debian', 'CentOS', 'Windows Server']
    },
    status: 'ACTIVE'
  });

  const [currentFeature, setCurrentFeature] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [currentOS, setCurrentOS] = useState('');
  const [loading, setLoading] = useState(false);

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

  const addOS = () => {
    if (currentOS.trim() && !productData.configuration.operatingSystems.includes(currentOS.trim())) {
      setProductData({
        ...productData,
        configuration: {
          ...productData.configuration,
          operatingSystems: [...productData.configuration.operatingSystems, currentOS.trim()]
        }
      });
      setCurrentOS('');
    }
  };

  const removeOS = (index: number) => {
    setProductData({
      ...productData,
      configuration: {
        ...productData.configuration,
        operatingSystems: productData.configuration.operatingSystems.filter((_, i) => i !== index)
      }
    });
  };

  const addStorageDrive = () => {
    setProductData({
      ...productData,
      configuration: {
        ...productData.configuration,
        storage: {
          ...productData.configuration.storage,
          drives: [
            ...productData.configuration.storage.drives,
            { type: 'SSD', size: 1000, quantity: 1 }
          ]
        }
      }
    });
  };

  const removeStorageDrive = (index: number) => {
    setProductData({
      ...productData,
      configuration: {
        ...productData.configuration,
        storage: {
          ...productData.configuration.storage,
          drives: productData.configuration.storage.drives.filter((_, i) => i !== index)
        }
      }
    });
  };

  const updateStorageDrive = (index: number, field: string, value: any) => {
    const newDrives = [...productData.configuration.storage.drives];
    newDrives[index] = { ...newDrives[index], [field]: value };
    setProductData({
      ...productData,
      configuration: {
        ...productData.configuration,
        storage: {
          ...productData.configuration.storage,
          drives: newDrives
        }
      }
    });
  };

  const addNetworkPort = () => {
    setProductData({
      ...productData,
      configuration: {
        ...productData.configuration,
        network: {
          ...productData.configuration.network,
          ports: [
            ...productData.configuration.network.ports,
            { speed: '1 Gbps', quantity: 1 }
          ]
        }
      }
    });
  };

  const removeNetworkPort = (index: number) => {
    setProductData({
      ...productData,
      configuration: {
        ...productData.configuration,
        network: {
          ...productData.configuration.network,
          ports: productData.configuration.network.ports.filter((_, i) => i !== index)
        }
      }
    });
  };

  const updateNetworkPort = (index: number, field: string, value: any) => {
    const newPorts = [...productData.configuration.network.ports];
    newPorts[index] = { ...newPorts[index], [field]: value };
    setProductData({
      ...productData,
      configuration: {
        ...productData.configuration,
        network: {
          ...productData.configuration.network,
          ports: newPorts
        }
      }
    });
  };

  const handleSubmit = async () => {
    if (!productData.name.trim() || !productData.description.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const response = await adminApiClient.createProduct({
        name: productData.name,
        type: 'DEDICATED',
        category: productData.category,
        description: productData.description,
        basePrice: productData.basePrice,
        configuration: {
          ...productData.configuration,
          setupFee: productData.setupFee
        },
        features: productData.features,
        status: productData.status
      });

      if (response.error) {
        throw new Error(response.error);
      }

      onSuccess((response.data as any)?.product);
      handleClose();
    } catch (error) {
      console.error('Create dedicated product error:', error);
      alert(`Erstellen des Dedicated Server-Produkts fehlgeschlagen: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    // Reset form data
    setProductData({
      name: '',
      category: 'Essential',
      description: '',
      basePrice: 89.99,
      setupFee: 0,
      features: ['IPMI Access', 'Full Root Access', '24/7 Support', 'DDoS Protection'],
      configuration: {
        cpu: {
          model: 'Intel Xeon E5-2690',
          cores: 8,
          threads: 16,
          frequency: '2.9 GHz'
        },
        ram: {
          size: 32,
          type: 'DDR4',
          speed: '2400 MHz'
        },
        storage: {
          drives: [
            {
              type: 'SSD',
              size: 1000,
              quantity: 2
            }
          ],
          raid: ['RAID 0', 'RAID 1', 'RAID 5', 'RAID 10']
        },
        network: {
          ports: [
            {
              speed: '1 Gbps',
              quantity: 1
            }
          ],
          includedTraffic: 10000,
          pricePerGB: 0.01
        },
        power: {
          consumption: 350,
          redundancy: true
        },
        management: {
          ipmi: true,
          kvm: true,
          rescue: true
        },
        locations: ['Frankfurt', 'Amsterdam', 'New York'],
        operatingSystems: ['Ubuntu', 'Debian', 'CentOS', 'Windows Server']
      },
      status: 'ACTIVE'
    });
    setCurrentFeature('');
    setCurrentLocation('');
    setCurrentOS('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-semibold text-gray-100">Dedicated Server-Produkt erstellen</h2>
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
                  placeholder="z.B. Dedicated Essential Xeon"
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
                  <option value="Essential">Essential</option>
                  <option value="Professional">Professional</option>
                  <option value="Enterprise">Enterprise</option>
                  <option value="High-Performance">Hochleistung</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Beschreibung *
                </label>
                <textarea
                  value={productData.description}
                  onChange={(e) => setProductData({...productData, description: e.target.value})}
                  placeholder="Beschreiben Sie dieses Dedicated Server-Produkt..."
                  rows={3}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Monthly Price (€)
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
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Setup Fee (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={productData.setupFee}
                  onChange={(e) => setProductData({...productData, setupFee: parseFloat(e.target.value) || 0})}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
            </div>
          </div>

          {/* CPU Configuration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">CPU Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">CPU Model</label>
                <input
                  type="text"
                  value={productData.configuration.cpu.model}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      cpu: { ...productData.configuration.cpu, model: e.target.value }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Cores</label>
                <input
                  type="number"
                  min="1"
                  value={productData.configuration.cpu.cores}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      cpu: { ...productData.configuration.cpu, cores: parseInt(e.target.value) || 1 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Threads</label>
                <input
                  type="number"
                  min="1"
                  value={productData.configuration.cpu.threads}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      cpu: { ...productData.configuration.cpu, threads: parseInt(e.target.value) || 1 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Base Frequency</label>
                <input
                  type="text"
                  value={productData.configuration.cpu.frequency}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      cpu: { ...productData.configuration.cpu, frequency: e.target.value }
                    }
                  })}
                  placeholder="e.g., 2.9 GHz"
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
            </div>
          </div>

          {/* RAM Configuration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">RAM Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Size (GB)</label>
                <input
                  type="number"
                  min="1"
                  value={productData.configuration.ram.size}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      ram: { ...productData.configuration.ram, size: parseInt(e.target.value) || 1 }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Type</label>
                <select
                  value={productData.configuration.ram.type}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      ram: { ...productData.configuration.ram, type: e.target.value }
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                >
                  <option value="DDR4">DDR4</option>
                  <option value="DDR5">DDR5</option>
                  <option value="DDR3">DDR3</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Speed</label>
                <input
                  type="text"
                  value={productData.configuration.ram.speed}
                  onChange={(e) => setProductData({
                    ...productData,
                    configuration: {
                      ...productData.configuration,
                      ram: { ...productData.configuration.ram, speed: e.target.value }
                    }
                  })}
                  placeholder="e.g., 2400 MHz"
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
            </div>
          </div>

          {/* Storage Configuration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Storage Configuration</h3>
            <div className="space-y-4">
              {productData.configuration.storage.drives.map((drive, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-4 p-3 bg-gray-600/50 rounded">
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Type</label>
                    <select
                      value={drive.type}
                      onChange={(e) => updateStorageDrive(index, 'type', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    >
                      <option value="SSD">SSD</option>
                      <option value="NVMe">NVMe SSD</option>
                      <option value="HDD">HDD</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Size (GB)</label>
                    <input
                      type="number"
                      value={drive.size}
                      onChange={(e) => updateStorageDrive(index, 'size', parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      value={drive.quantity}
                      onChange={(e) => updateStorageDrive(index, 'quantity', parseInt(e.target.value) || 1)}
                      className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={() => removeStorageDrive(index)}
                      className="w-full px-3 py-2 bg-red-600 hover:bg-red-500 text-white rounded text-sm"
                    >
                      Entfernen
                    </button>
                  </div>
                </div>
              ))}
              <button
                onClick={addStorageDrive}
                className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded"
              >
                Speicherlaufwerk hinzufügen
              </button>
            </div>
          </div>

          {/* Network Configuration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Network Configuration</h3>
            <div className="space-y-4">
              {productData.configuration.network.ports.map((port, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 bg-gray-600/50 rounded">
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Speed</label>
                    <select
                      value={port.speed}
                      onChange={(e) => updateNetworkPort(index, 'speed', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    >
                      <option value="100 Mbps">100 Mbps</option>
                      <option value="1 Gbps">1 Gbps</option>
                      <option value="10 Gbps">10 Gbps</option>
                      <option value="25 Gbps">25 Gbps</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      value={port.quantity}
                      onChange={(e) => updateNetworkPort(index, 'quantity', parseInt(e.target.value) || 1)}
                      className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={() => removeNetworkPort(index)}
                      className="w-full px-3 py-2 bg-red-600 hover:bg-red-500 text-white rounded text-sm"
                    >
                      Entfernen
                    </button>
                  </div>
                </div>
              ))}
              <button
                onClick={addNetworkPort}
                className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded"
              >
                Netzwerkport hinzufügen
              </button>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Included Traffic (GB)</label>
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
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Price per GB (€)</label>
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
            <h3 className="text-lg font-medium text-gray-100 mb-4">Available Locations</h3>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={currentLocation}
                onChange={(e) => setCurrentLocation(e.target.value)}
                placeholder="Standort hinzufügen..."
                className="flex-1 px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                onKeyPress={(e) => e.key === 'Enter' && addLocation()}
              />
              <button
                onClick={addLocation}
                className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded"
              >
                Hinzufügen
              </button>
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

          {/* Operating Systems */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Available Operating Systems</h3>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={currentOS}
                onChange={(e) => setCurrentOS(e.target.value)}
                placeholder="Betriebssystem hinzufügen..."
                className="flex-1 px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                onKeyPress={(e) => e.key === 'Enter' && addOS()}
              />
              <button
                onClick={addOS}
                className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded"
              >
                Hinzufügen
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {productData.configuration.operatingSystems.map((os, index) => (
                <span
                  key={index}
                  className="bg-purple-900/50 text-purple-200 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                >
                  {os}
                  <button
                    onClick={() => removeOS(index)}
                    className="text-purple-300 hover:text-purple-100"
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
            {loading ? 'Wird erstellt...' : 'Dedicated Server-Produkt erstellen'}
          </button>
        </div>
      </div>
    </div>
  );
}