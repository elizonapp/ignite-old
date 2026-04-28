"use client";

import { useState, useEffect } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { adminApiClient } from "@/lib/hooks/admin-api-client";

interface DedicatedEditData {
  id: string;
  type: 'VPS' | 'ADDON' | 'DEDICATED';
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
  createdAt: string;
  updatedAt: string;
}

export type { DedicatedEditData };

interface DedicatedEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: DedicatedEditData) => void;
  initialData: DedicatedEditData | null;
}

export default function DedicatedEditModal({
  isOpen,
  onClose,
  onSuccess,
  initialData
}: DedicatedEditModalProps) {
  const [dedicatedData, setDedicatedData] = useState<DedicatedEditData>({
    id: '',
    type: 'DEDICATED',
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
    status: 'ACTIVE',
    createdAt: '',
    updatedAt: ''
  });

  const [currentFeature, setCurrentFeature] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [currentOS, setCurrentOS] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialData) {
      // Ensure all required nested properties exist with default values
      const safeInitialData = {
        ...initialData,
        configuration: {
          ...initialData.configuration,
          cpu: {
            model: initialData.configuration?.cpu?.model || 'Intel Xeon E5-2690',
            cores: initialData.configuration?.cpu?.cores || 8,
            threads: initialData.configuration?.cpu?.threads || 16,
            frequency: initialData.configuration?.cpu?.frequency || '2.9 GHz'
          },
          ram: {
            size: initialData.configuration?.ram?.size || 32,
            type: initialData.configuration?.ram?.type || 'DDR4',
            speed: initialData.configuration?.ram?.speed || '2400 MHz'
          },
          storage: {
            drives: initialData.configuration?.storage?.drives || [
              {
                type: 'SSD',
                size: 1000,
                quantity: 2
              }
            ],
            raid: initialData.configuration?.storage?.raid || ['RAID 0', 'RAID 1', 'RAID 5', 'RAID 10']
          },
          network: {
            ports: initialData.configuration?.network?.ports || [
              {
                speed: '1 Gbps',
                quantity: 1
              }
            ],
            includedTraffic: initialData.configuration?.network?.includedTraffic || 10000,
            pricePerGB: initialData.configuration?.network?.pricePerGB || 0.01
          },
          power: {
            consumption: initialData.configuration?.power?.consumption || 350,
            redundancy: initialData.configuration?.power?.redundancy ?? true
          },
          management: {
            ipmi: initialData.configuration?.management?.ipmi ?? true,
            kvm: initialData.configuration?.management?.kvm ?? true,
            rescue: initialData.configuration?.management?.rescue ?? true
          },
          locations: initialData.configuration?.locations || ['Frankfurt', 'Amsterdam', 'New York'],
          operatingSystems: initialData.configuration?.operatingSystems || ['Ubuntu', 'Debian', 'CentOS', 'Windows Server']
        }
      };
      setDedicatedData(safeInitialData);
    }
  }, [initialData]);

  const addFeature = () => {
    const currentFeatures = dedicatedData.features || [];
    if (currentFeature.trim() && !currentFeatures.includes(currentFeature.trim())) {
      setDedicatedData({
        ...dedicatedData,
        features: [...currentFeatures, currentFeature.trim()]
      });
      setCurrentFeature('');
    }
  };

  const removeFeature = (index: number) => {
    const currentFeatures = dedicatedData.features || [];
    setDedicatedData({
      ...dedicatedData,
      features: currentFeatures.filter((_, i) => i !== index)
    });
  };

  const addLocation = () => {
    const currentLocations = dedicatedData.configuration.locations || [];
    if (currentLocation.trim() && !currentLocations.includes(currentLocation.trim())) {
      setDedicatedData({
        ...dedicatedData,
        configuration: {
          ...dedicatedData.configuration,
          locations: [...currentLocations, currentLocation.trim()]
        }
      });
      setCurrentLocation('');
    }
  };

  const removeLocation = (index: number) => {
    const currentLocations = dedicatedData.configuration.locations || [];
    setDedicatedData({
      ...dedicatedData,
      configuration: {
        ...dedicatedData.configuration,
        locations: currentLocations.filter((_, i) => i !== index)
      }
    });
  };

  const addOS = () => {
    const currentOperatingSystems = dedicatedData.configuration.operatingSystems || [];
    if (currentOS.trim() && !currentOperatingSystems.includes(currentOS.trim())) {
      setDedicatedData({
        ...dedicatedData,
        configuration: {
          ...dedicatedData.configuration,
          operatingSystems: [...currentOperatingSystems, currentOS.trim()]
        }
      });
      setCurrentOS('');
    }
  };

  const removeOS = (index: number) => {
    const currentOperatingSystems = dedicatedData.configuration.operatingSystems || [];
    setDedicatedData({
      ...dedicatedData,
      configuration: {
        ...dedicatedData.configuration,
        operatingSystems: currentOperatingSystems.filter((_, i) => i !== index)
      }
    });
  };

  const addStorageDrive = () => {
    setDedicatedData({
      ...dedicatedData,
      configuration: {
        ...dedicatedData.configuration,
        storage: {
          ...dedicatedData.configuration.storage,
          drives: [...(dedicatedData.configuration.storage.drives || []), {
            type: 'SSD',
            size: 1000,
            quantity: 1
          }]
        }
      }
    });
  };

  const updateStorageDrive = (index: number, field: string, value: any) => {
    const currentDrives = dedicatedData.configuration.storage.drives || [];
    const newDrives = [...currentDrives];
    newDrives[index] = { ...newDrives[index], [field]: value };
    setDedicatedData({
      ...dedicatedData,
      configuration: {
        ...dedicatedData.configuration,
        storage: {
          ...dedicatedData.configuration.storage,
          drives: newDrives
        }
      }
    });
  };

  const removeStorageDrive = (index: number) => {
    const currentDrives = dedicatedData.configuration.storage.drives || [];
    setDedicatedData({
      ...dedicatedData,
      configuration: {
        ...dedicatedData.configuration,
        storage: {
          ...dedicatedData.configuration.storage,
          drives: currentDrives.filter((_, i) => i !== index)
        }
      }
    });
  };

  const addNetworkPort = () => {
    setDedicatedData({
      ...dedicatedData,
      configuration: {
        ...dedicatedData.configuration,
        network: {
          ...dedicatedData.configuration.network,
          ports: [...(dedicatedData.configuration.network.ports || []), {
            speed: '1 Gbps',
            quantity: 1
          }]
        }
      }
    });
  };

  const updateNetworkPort = (index: number, field: string, value: any) => {
    const currentPorts = dedicatedData.configuration.network.ports || [];
    const newPorts = [...currentPorts];
    newPorts[index] = { ...newPorts[index], [field]: value };
    setDedicatedData({
      ...dedicatedData,
      configuration: {
        ...dedicatedData.configuration,
        network: {
          ...dedicatedData.configuration.network,
          ports: newPorts
        }
      }
    });
  };

  const removeNetworkPort = (index: number) => {
    const currentPorts = dedicatedData.configuration.network.ports || [];
    setDedicatedData({
      ...dedicatedData,
      configuration: {
        ...dedicatedData.configuration,
        network: {
          ...dedicatedData.configuration.network,
          ports: currentPorts.filter((_, i) => i !== index)
        }
      }
    });
  };

  const handleSubmit = async () => {
    if (!dedicatedData.name.trim() || !dedicatedData.description.trim()) {
      alert('Bitte füllen Sie alle erforderlichen Felder aus');
      return;
    }

    setLoading(true);
    try {
      const updateData = {
        id: dedicatedData.id,
        name: dedicatedData.name,
        type: 'DEDICATED',
        category: dedicatedData.category,
        description: dedicatedData.description,
        basePrice: dedicatedData.basePrice,
        configuration: {
          ...dedicatedData.configuration,
          setupFee: dedicatedData.setupFee
        },
        features: dedicatedData.features || [],
        status: dedicatedData.status
      };

      console.log('Updating dedicated product with data:', updateData);

      const response = await adminApiClient.updateProduct(updateData);

      console.log('Update response:', response);

      if (response.error) {
        console.error('API Error:', response.error);
        throw new Error(response.error);
      }

      if (!response.data) {
        console.error('No data in response:', response);
        throw new Error('No data received from server');
      }

      console.log('Update successful, calling onSuccess');
      onSuccess(dedicatedData);
      handleClose();
    } catch (error) {
      console.error('Update dedicated product error:', error);
      alert(`Aktualisierung des Dedicated Server-Produkts fehlgeschlagen: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setDedicatedData({
      id: '',
      type: 'DEDICATED',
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
      status: 'ACTIVE',
      createdAt: '',
      updatedAt: ''
    });
    setCurrentFeature('');
    setCurrentLocation('');
    setCurrentOS('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-2xl font-bold text-gray-100">Dedicated Server bearbeiten</h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-300 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-8">
          {/* Basic Information */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Grundinformationen</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Server-Name *</label>
                <input
                  type="text"
                  value={dedicatedData.name}
                  onChange={(e) => setDedicatedData({...dedicatedData, name: e.target.value})}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  placeholder="z.B. Intel Xeon E5-2690 Server"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Kategorie</label>
                <select
                  value={dedicatedData.category}
                  onChange={(e) => setDedicatedData({...dedicatedData, category: e.target.value})}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                >
                  <option value="Essential">Essential</option>
                  <option value="Professional">Professional</option>
                  <option value="Enterprise">Enterprise</option>
                  <option value="Custom">Benutzerdefiniert</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-1">Beschreibung *</label>
                <textarea
                  value={dedicatedData.description}
                  onChange={(e) => setDedicatedData({...dedicatedData, description: e.target.value})}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  rows={3}
                  placeholder="Beschreiben Sie die Server-Spezifikationen und Anwendungsfälle"
                />
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Preisgestaltung</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Grundpreis (€/Monat)</label>
                <input
                  type="number"
                  step="0.01"
                  value={dedicatedData.basePrice}
                  onChange={(e) => setDedicatedData({...dedicatedData, basePrice: parseFloat(e.target.value) || 0})}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Einrichtungsgebühr (€)</label>
                <input
                  type="number"
                  step="0.01"
                  value={dedicatedData.setupFee}
                  onChange={(e) => setDedicatedData({...dedicatedData, setupFee: parseFloat(e.target.value) || 0})}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
            </div>
          </div>

          {/* CPU Configuration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">CPU-Konfiguration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Modell</label>
                <input
                  type="text"
                  value={dedicatedData.configuration.cpu.model}
                  onChange={(e) => setDedicatedData({
                    ...dedicatedData,
                    configuration: {
                      ...dedicatedData.configuration,
                      cpu: {...dedicatedData.configuration.cpu, model: e.target.value}
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Kerne</label>
                <input
                  type="number"
                  value={dedicatedData.configuration.cpu.cores}
                  onChange={(e) => setDedicatedData({
                    ...dedicatedData,
                    configuration: {
                      ...dedicatedData.configuration,
                      cpu: {...dedicatedData.configuration.cpu, cores: parseInt(e.target.value) || 0}
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Threads</label>
                <input
                  type="number"
                  value={dedicatedData.configuration.cpu.threads}
                  onChange={(e) => setDedicatedData({
                    ...dedicatedData,
                    configuration: {
                      ...dedicatedData.configuration,
                      cpu: {...dedicatedData.configuration.cpu, threads: parseInt(e.target.value) || 0}
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Frequenz</label>
                <input
                  type="text"
                  value={dedicatedData.configuration.cpu.frequency}
                  onChange={(e) => setDedicatedData({
                    ...dedicatedData,
                    configuration: {
                      ...dedicatedData.configuration,
                      cpu: {...dedicatedData.configuration.cpu, frequency: e.target.value}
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Größe (GB)</label>
                <input
                  type="number"
                  value={dedicatedData.configuration.ram.size}
                  onChange={(e) => setDedicatedData({
                    ...dedicatedData,
                    configuration: {
                      ...dedicatedData.configuration,
                      ram: {...dedicatedData.configuration.ram, size: parseInt(e.target.value) || 0}
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Typ</label>
                <select
                  value={dedicatedData.configuration.ram.type}
                  onChange={(e) => setDedicatedData({
                    ...dedicatedData,
                    configuration: {
                      ...dedicatedData.configuration,
                      ram: {...dedicatedData.configuration.ram, type: e.target.value}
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
                <label className="block text-sm font-medium text-gray-300 mb-1">Geschwindigkeit</label>
                <input
                  type="text"
                  value={dedicatedData.configuration.ram.speed}
                  onChange={(e) => setDedicatedData({
                    ...dedicatedData,
                    configuration: {
                      ...dedicatedData.configuration,
                      ram: {...dedicatedData.configuration.ram, speed: e.target.value}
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
            <div className="space-y-4">
              {(dedicatedData.configuration.storage.drives || []).map((drive, index) => (
                <div key={index} className="flex items-center gap-4 p-3 bg-gray-600/50 rounded-lg">
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Typ</label>
                      <select
                        value={drive.type}
                        onChange={(e) => updateStorageDrive(index, 'type', e.target.value)}
                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                      >
                        <option value="SSD">SSD</option>
                        <option value="HDD">HDD</option>
                        <option value="NVMe">NVMe</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Größe (GB)</label>
                      <input
                        type="number"
                        value={drive.size}
                        onChange={(e) => updateStorageDrive(index, 'size', parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Anzahl</label>
                      <input
                        type="number"
                        value={drive.quantity}
                        onChange={(e) => updateStorageDrive(index, 'quantity', parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => removeStorageDrive(index)}
                    className="text-red-400 hover:text-red-300 p-2"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                onClick={addStorageDrive}
                className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                Speicherlaufwerk hinzufügen
              </button>
            </div>
          </div>

          {/* Network Configuration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Netzwerk-Konfiguration</h3>
            <div className="space-y-4">
              {(dedicatedData.configuration.network.ports || []).map((port, index) => (
                <div key={index} className="flex items-center gap-4 p-3 bg-gray-600/50 rounded-lg">
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Geschwindigkeit</label>
                      <select
                        value={port.speed}
                        onChange={(e) => updateNetworkPort(index, 'speed', e.target.value)}
                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                      >
                        <option value="100 Mbps">100 Mbps</option>
                        <option value="1 Gbps">1 Gbps</option>
                        <option value="10 Gbps">10 Gbps</option>
                        <option value="25 Gbps">25 Gbps</option>
                        <option value="100 Gbps">100 Gbps</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Anzahl</label>
                      <input
                        type="number"
                        value={port.quantity}
                        onChange={(e) => updateNetworkPort(index, 'quantity', parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => removeNetworkPort(index)}
                    className="text-red-400 hover:text-red-300 p-2"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                onClick={addNetworkPort}
                className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                Netzwerkport hinzufügen
              </button>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Enthaltener Traffic (GB)</label>
                  <input
                    type="number"
                    value={dedicatedData.configuration.network.includedTraffic}
                    onChange={(e) => setDedicatedData({
                      ...dedicatedData,
                      configuration: {
                        ...dedicatedData.configuration,
                        network: {...dedicatedData.configuration.network, includedTraffic: parseInt(e.target.value) || 0}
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
                    value={dedicatedData.configuration.network.pricePerGB}
                    onChange={(e) => setDedicatedData({
                      ...dedicatedData,
                      configuration: {
                        ...dedicatedData.configuration,
                        network: {...dedicatedData.configuration.network, pricePerGB: parseFloat(e.target.value) || 0}
                      }
                    })}
                    className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Power Configuration */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Stromversorgungs-Konfiguration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Verbrauch (Watt)</label>
                <input
                  type="number"
                  value={dedicatedData.configuration.power.consumption}
                  onChange={(e) => setDedicatedData({
                    ...dedicatedData,
                    configuration: {
                      ...dedicatedData.configuration,
                      power: {...dedicatedData.configuration.power, consumption: parseInt(e.target.value) || 0}
                    }
                  })}
                  className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
              </div>
              <div className="flex items-center">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={dedicatedData.configuration.power.redundancy}
                    onChange={(e) => setDedicatedData({
                      ...dedicatedData,
                      configuration: {
                        ...dedicatedData.configuration,
                        power: {...dedicatedData.configuration.power, redundancy: e.target.checked}
                      }
                    })}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-300">Redundante Stromversorgung</span>
                </label>
              </div>
            </div>
          </div>

          {/* Management Features */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Management-Features</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={dedicatedData.configuration.management.ipmi}
                    onChange={(e) => setDedicatedData({
                      ...dedicatedData,
                      configuration: {
                        ...dedicatedData.configuration,
                        management: {...dedicatedData.configuration.management, ipmi: e.target.checked}
                      }
                    })}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-300">IPMI-Zugang</span>
                </label>
              </div>
              <div className="flex items-center">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={dedicatedData.configuration.management.kvm}
                    onChange={(e) => setDedicatedData({
                      ...dedicatedData,
                      configuration: {
                        ...dedicatedData.configuration,
                        management: {...dedicatedData.configuration.management, kvm: e.target.checked}
                      }
                    })}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-300">KVM-Zugang</span>
                </label>
              </div>
              <div className="flex items-center">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={dedicatedData.configuration.management.rescue}
                    onChange={(e) => setDedicatedData({
                      ...dedicatedData,
                      configuration: {
                        ...dedicatedData.configuration,
                        management: {...dedicatedData.configuration.management, rescue: e.target.checked}
                      }
                    })}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-300">Rettungsmodus</span>
                </label>
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Features</h3>
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={currentFeature}
                  onChange={(e) => setCurrentFeature(e.target.value)}
                  placeholder="Feature hinzufügen"
                  className="flex-1 px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  onKeyPress={(e) => e.key === 'Enter' && addFeature()}
                />
                <button
                  onClick={addFeature}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  Hinzufügen
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(dedicatedData.features || []).map((feature, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center gap-2 px-3 py-1 bg-gray-600 text-gray-200 rounded-full text-sm"
                  >
                    {feature}
                    <button
                      onClick={() => removeFeature(index)}
                      className="text-gray-400 hover:text-gray-200"
                    >
                      <XMarkIcon className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Locations */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Verfügbare Standorte</h3>
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={currentLocation}
                  onChange={(e) => setCurrentLocation(e.target.value)}
                  placeholder="Standort hinzufügen"
                  className="flex-1 px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  onKeyPress={(e) => e.key === 'Enter' && addLocation()}
                />
                <button
                  onClick={addLocation}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  Hinzufügen
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(dedicatedData.configuration.locations || []).map((location, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center gap-2 px-3 py-1 bg-gray-600 text-gray-200 rounded-full text-sm"
                  >
                    {location}
                    <button
                      onClick={() => removeLocation(index)}
                      className="text-gray-400 hover:text-gray-200"
                    >
                      <XMarkIcon className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Operating Systems */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Unterstützte Betriebssysteme</h3>
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={currentOS}
                  onChange={(e) => setCurrentOS(e.target.value)}
                  placeholder="Betriebssystem hinzufügen"
                  className="flex-1 px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  onKeyPress={(e) => e.key === 'Enter' && addOS()}
                />
                <button
                  onClick={addOS}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  Hinzufügen
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(dedicatedData.configuration.operatingSystems || []).map((os, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center gap-2 px-3 py-1 bg-gray-600 text-gray-200 rounded-full text-sm"
                  >
                    {os}
                    <button
                      onClick={() => removeOS(index)}
                      className="text-gray-400 hover:text-gray-200"
                    >
                      <XMarkIcon className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Status */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Status</h3>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Produktstatus</label>
              <select
                value={dedicatedData.status}
                onChange={(e) => setDedicatedData({...dedicatedData, status: e.target.value as 'ACTIVE' | 'INACTIVE'})}
                className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
              >
                <option value="ACTIVE">Aktiv</option>
                <option value="INACTIVE">Inaktiv</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 p-6 border-t border-gray-700">
          <button
            onClick={handleClose}
            className="px-6 py-2 bg-gray-600 hover:bg-gray-700 text-gray-200 rounded-lg transition-colors"
          >
            Abbrechen
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white rounded-lg transition-colors"
          >
            {loading ? 'Wird aktualisiert...' : 'Server aktualisieren'}
          </button>
        </div>
      </div>
    </div>
  );
}
