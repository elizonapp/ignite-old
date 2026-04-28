"use client";

import { useState } from "react";
import { XMarkIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import SearchBar from "./SearchBar";
import { adminApiClient } from "@/lib/hooks/admin-api-client";

interface InvoiceItem {
  name: string;
  quantity: number;
  price: number;
  total: number;
}

interface VPSBillingConfig {
  ram: number;
  ramPrice: number;
  cpu: number;
  cpuPrice: number;
  storage: number;
  storagePrice: number;
}

interface DedicatedBillingConfig {
  serverType: string;
  setupFee?: number;
  monthlyPrice: number;
}

interface CreateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (invoice: any) => void;
  prefilledUserId?: string;
  prefilledServiceId?: string;
}

export default function CreateInvoiceModal({
  isOpen,
  onClose,
  onSuccess,
  prefilledUserId,
  prefilledServiceId
}: CreateInvoiceModalProps) {
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [invoiceType, setInvoiceType] = useState<'CUSTOM' | 'VPS' | 'DEDICATED'>('CUSTOM');
  const [amount, setAmount] = useState<string>('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [vpsConfig, setVpsConfig] = useState<VPSBillingConfig>({
    ram: 4,
    ramPrice: 2.5,
    cpu: 2,
    cpuPrice: 5.0,
    storage: 50,
    storagePrice: 1.0
  });
  const [dedicatedConfig, setDedicatedConfig] = useState<DedicatedBillingConfig>({
    serverType: 'Intel Xeon E5-2690',
    setupFee: 0,
    monthlyPrice: 89.99
  });
  const [loading, setLoading] = useState(false);
  const [customText, setCustomText] = useState('');

  const addCustomItem = () => {
    setItems([...items, { name: '', quantity: 1, price: 0, total: 0 }]);
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: string | number) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    
    // Recalculate total for this item
    if (field === 'quantity' || field === 'price') {
      newItems[index].total = newItems[index].quantity * newItems[index].price;
    }
    
    setItems(newItems);
    
    // Update total amount if it's a custom invoice
    if (invoiceType === 'CUSTOM') {
      const totalAmount = newItems.reduce((sum, item) => sum + item.total, 0);
      setAmount(totalAmount.toFixed(2));
    }
  };

  const removeItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
    
    if (invoiceType === 'CUSTOM') {
      const totalAmount = newItems.reduce((sum, item) => sum + item.total, 0);
      setAmount(totalAmount.toFixed(2));
    }
  };

  const calculateVPSTotal = () => {
    const ramTotal = vpsConfig.ram * vpsConfig.ramPrice;
    const cpuTotal = vpsConfig.cpu * vpsConfig.cpuPrice;
    const storageTotal = Math.ceil(vpsConfig.storage / 10) * vpsConfig.storagePrice;
    return ramTotal + cpuTotal + storageTotal;
  };

  const calculateDedicatedTotal = () => {
    return dedicatedConfig.monthlyPrice + (dedicatedConfig.setupFee || 0);
  };

  const handleSubmit = async () => {
    if (!selectedUser || !amount || !description) {
      alert('Bitte füllen Sie alle erforderlichen Felder aus');
      return;
    }

    setLoading(true);
    try {
      let billingConfiguration = null;
      const finalItems = items;

      if (invoiceType === 'VPS') {
        billingConfiguration = vpsConfig;
        setAmount(calculateVPSTotal().toFixed(2));
      } else if (invoiceType === 'DEDICATED') {
        billingConfiguration = dedicatedConfig;
        setAmount(calculateDedicatedTotal().toFixed(2));
      }

      const invoiceData = {
        userId: selectedUser.id,
        amount: parseFloat(amount),
        description: invoiceType === 'CUSTOM' && customText ? customText : description,
        items: finalItems.length > 0 ? finalItems : undefined,
        dueDate: dueDate || undefined,
        type: invoiceType,
        serviceId: prefilledServiceId || undefined,
        billingConfiguration
      };

      const response = await adminApiClient.createAdminInvoice(invoiceData);
      
      if (response.error) {
        throw new Error(response.error);
      }

      onSuccess(response.data?.invoice);
      handleClose();
    } catch (error) {
      console.error('Create invoice error:', error);
      alert(`Erstellen der Rechnung fehlgeschlagen: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedUser(null);
    setAmount('');
    setDescription('');
    setDueDate('');
    setItems([]);
    setCustomText('');
    setInvoiceType('CUSTOM');
    onClose();
  };

  const handleUserSelect = (result: any) => {
    if (result.type === 'user') {
      setSelectedUser(result.metadata);
    }
  };

  // Set default due date to 30 days from now
  const defaultDueDate = new Date();
  defaultDueDate.setDate(defaultDueDate.getDate() + 30);
  const defaultDueDateString = defaultDueDate.toISOString().split('T')[0];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-semibold text-gray-100">Rechnung erstellen</h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-300 p-2"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* User Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Benutzer auswählen *
            </label>
            {selectedUser ? (
              <div className="flex items-center justify-between bg-gray-700 p-3 rounded-lg">
                <div>
                  <div className="text-gray-100 font-medium">
                    {selectedUser.firstName && selectedUser.lastName 
                      ? `${selectedUser.firstName} ${selectedUser.lastName}`
                      : selectedUser.username || selectedUser.email}
                  </div>
                  <div className="text-gray-400 text-sm">{selectedUser.email}</div>
                </div>
                <button
                  onClick={() => setSelectedUser(null)}
                  className="text-red-400 hover:text-red-300 p-1"
                >
                  <XMarkIcon className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <SearchBar
                searchType="users"
                adminOnly={true}
                placeholder="Benutzer suchen..."
                onSelect={handleUserSelect}
              />
            )}
          </div>

          {/* Invoice Type */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Rechnungstyp
            </label>
            <div className="flex gap-3">
              {(['CUSTOM', 'VPS', 'DEDICATED'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setInvoiceType(type)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    invoiceType === type
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {type === 'CUSTOM' ? 'Benutzerdefiniert' : type === 'VPS' ? 'VPS-Abrechnung' : 'Dedizierter Server'}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Text for Custom Invoice */}
          {invoiceType === 'CUSTOM' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Benutzerdefinierte Beschreibung
              </label>
              <textarea
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Benutzerdefinierte Rechnungsbeschreibung eingeben..."
                rows={3}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          )}

          {/* VPS Configuration */}
          {invoiceType === 'VPS' && (
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-100 mb-4">VPS-Konfiguration</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">RAM (GB)</label>
                  <input
                    type="number"
                    value={vpsConfig.ram}
                    onChange={(e) => setVpsConfig({...vpsConfig, ram: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  />
                  <div className="text-xs text-gray-400 mt-1">€{vpsConfig.ramPrice}/GB</div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">CPU-Kerne</label>
                  <input
                    type="number"
                    value={vpsConfig.cpu}
                    onChange={(e) => setVpsConfig({...vpsConfig, cpu: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  />
                  <div className="text-xs text-gray-400 mt-1">€{vpsConfig.cpuPrice}/core</div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Speicher (GB)</label>
                  <input
                    type="number"
                    value={vpsConfig.storage}
                    onChange={(e) => setVpsConfig({...vpsConfig, storage: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  />
                  <div className="text-xs text-gray-400 mt-1">€{vpsConfig.storagePrice}/10GB</div>
                </div>
              </div>
              <div className="mt-4 p-3 bg-green-900/20 border border-green-700/50 rounded-lg">
                <div className="text-green-400 font-medium">
                  Gesamtkosten VPS: €{calculateVPSTotal().toFixed(2)}/Monat
                </div>
              </div>
            </div>
          )}

          {/* Dedicated Server Configuration */}
          {invoiceType === 'DEDICATED' && (
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-100 mb-4">Dedicated Server-Konfiguration</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Server-Typ</label>
                  <select
                    value={dedicatedConfig.serverType}
                    onChange={(e) => setDedicatedConfig({...dedicatedConfig, serverType: e.target.value})}
                    className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  >
                    <option value="Intel Xeon E5-2690">Intel Xeon E5-2690</option>
                    <option value="AMD Ryzen 9 5950X">AMD Ryzen 9 5950X</option>
                    <option value="Intel Core i9-12900K">Intel Core i9-12900K</option>
                    <option value="Custom">Benutzerdefinierte Konfiguration</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Monatspreis (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={dedicatedConfig.monthlyPrice}
                    onChange={(e) => setDedicatedConfig({...dedicatedConfig, monthlyPrice: parseFloat(e.target.value) || 0})}
                    className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Einrichtungsgebühr (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={dedicatedConfig.setupFee || 0}
                    onChange={(e) => setDedicatedConfig({...dedicatedConfig, setupFee: parseFloat(e.target.value) || 0})}
                    className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                  />
                </div>
              </div>
              <div className="mt-4 p-3 bg-green-900/20 border border-green-700/50 rounded-lg">
                <div className="text-green-400 font-medium">
                  Gesamtkosten: €{calculateDedicatedTotal().toFixed(2)}
                </div>
              </div>
            </div>
          )}

          {/* Basic Invoice Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Betrag (€) *
              </label>
              <input
                type="number"
                step="0.01"
                value={invoiceType !== 'CUSTOM' ? 
                  (invoiceType === 'VPS' ? calculateVPSTotal().toFixed(2) : calculateDedicatedTotal().toFixed(2))
                  : amount
                }
                onChange={(e) => setAmount(e.target.value)}
                disabled={invoiceType !== 'CUSTOM'}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Fälligkeitsdatum
              </label>
              <input
                type="date"
                value={dueDate || defaultDueDateString}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Beschreibung *
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Rechnungsbeschreibung..."
            />
          </div>

          {/* Custom Items (only for CUSTOM type) */}
          {invoiceType === 'CUSTOM' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <label className="block text-sm font-medium text-gray-300">
                  Rechnungspositionen
                </label>
                <button
                  onClick={addCustomItem}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded text-sm flex items-center gap-1"
                >
                  <PlusIcon className="w-4 h-4" />
                  Position hinzufügen
                </button>
              </div>
              
              {items.map((item, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Positionsname"
                    value={item.name}
                    onChange={(e) => updateItem(index, 'name', e.target.value)}
                    className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100"
                  />
                  <input
                    type="number"
                    placeholder="Anzahl"
                    value={item.quantity}
                    onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 0)}
                    className="w-20 px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100"
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Preis"
                    value={item.price}
                    onChange={(e) => updateItem(index, 'price', parseFloat(e.target.value) || 0)}
                    className="w-24 px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100"
                  />
                  <div className="w-24 px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-300 text-center">
                    €{item.total.toFixed(2)}
                  </div>
                  <button
                    onClick={() => removeItem(index)}
                    className="text-red-400 hover:text-red-300 p-2"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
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
            disabled={loading || !selectedUser || !amount || !description}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg font-semibold transition-colors"
          >
            {loading ? 'Wird erstellt...' : 'Rechnung erstellen'}
          </button>
        </div>
      </div>
    </div>
  );
}