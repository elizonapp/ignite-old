"use client";

import { useState } from "react";
import { XMarkIcon, GiftIcon } from "@heroicons/react/24/outline";

interface DiscountData {
  code: string;
  type: 'PERCENTAGE' | 'FIXED_AMOUNT';
  value: number;
  description: string;
  maxUses: number | null;
  minAmount: number | null;
  maxDiscount: number | null;
  isAffiliate: boolean;
  singleTimePercentage: number;
  recurringPercentage: number;
  affiliateUserId: string | null;
  productCategories: string[] | null; // ["VPS", "DEDICATED"] or null for all
}

interface CreateDiscountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (discount: any) => void;
}

export default function CreateDiscountModal({
  isOpen,
  onClose,
  onSuccess
}: CreateDiscountModalProps) {
  const [discountData, setDiscountData] = useState<DiscountData>({
    code: '',
    type: 'PERCENTAGE',
    value: 10,
    description: '',
    maxUses: null,
    minAmount: null,
    maxDiscount: null,
    isAffiliate: false,
    singleTimePercentage: 5,
    recurringPercentage: 2,
    affiliateUserId: null,
    productCategories: null
  });

  const [loading, setLoading] = useState(false);

  // Generate random discount code
  const generateCode = () => {
    const prefix = discountData.isAffiliate ? 'AFF' : 'DISC';
    const randomString = Math.random().toString(36).substring(2, 10).toUpperCase();
    setDiscountData({
      ...discountData,
      code: `${prefix}${randomString}`
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!discountData.code.trim() || !discountData.value) {
      alert('Bitte füllen Sie alle erforderlichen Felder aus');
      return;
    }

    if (discountData.type === 'PERCENTAGE' && (discountData.value < 0 || discountData.value > 75)) {
      alert('Prozentsatz muss zwischen 0 und 75 liegen');
      return;
    }

    if (discountData.isAffiliate) {
      if (discountData.singleTimePercentage < 1 || discountData.singleTimePercentage > 75) {
        alert('Einmaliger Prozentsatz muss zwischen 1 und 75 liegen');
        return;
      }
      if (discountData.recurringPercentage < 1 || discountData.recurringPercentage > 75) {
        alert('Wiederkehrender Prozentsatz muss zwischen 1 und 75 liegen');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = discountData.isAffiliate ? '/api/admin/affiliate/codes' : '/api/admin/discounts';
      const requestData = discountData.isAffiliate ? {
        code: discountData.code,
        description: discountData.description,
        singleTimePercentage: discountData.singleTimePercentage,
        recurringPercentage: discountData.recurringPercentage,
        maxUses: discountData.maxUses,
        productCategories: discountData.productCategories,
        affiliateUserId: discountData.affiliateUserId
      } : {
        code: discountData.code,
        type: discountData.type,
        value: discountData.value,
        description: discountData.description,
        maxUses: discountData.maxUses,
        minAmount: discountData.minAmount,
        maxDiscount: discountData.maxDiscount
      };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        throw new Error(`Erstellen des Rabatts fehlgeschlagen: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        onSuccess(data.discount || data.affiliateCode);
        handleClose();
      } else {
        throw new Error(data.error || 'Erstellen des Rabatts fehlgeschlagen');
      }
    } catch (err) {
      console.error('Error creating discount:', err);
      alert(err instanceof Error ? err.message : 'Erstellen des Rabatts fehlgeschlagen');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setDiscountData({
      code: '',
      type: 'PERCENTAGE',
      value: 10,
      description: '',
      maxUses: null,
      minAmount: null,
      maxDiscount: null,
      isAffiliate: false,
      singleTimePercentage: 5,
      recurringPercentage: 2,
      affiliateUserId: null,
      productCategories: null
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <GiftIcon className="w-6 h-6 text-purple-400" />
              <h2 className="text-2xl font-semibold text-gray-100">
                {discountData.isAffiliate ? 'Partner-Code erstellen' : 'Rabattcode erstellen'}
              </h2>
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
          {/* Discount Type Toggle */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Rabatttyp</h3>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="discountType"
                  checked={!discountData.isAffiliate}
                  onChange={() => setDiscountData({...discountData, isAffiliate: false})}
                  className="text-blue-600"
                />
                <span className="text-gray-300">Regulärer Rabatt</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="discountType"
                  checked={discountData.isAffiliate}
                  onChange={() => setDiscountData({...discountData, isAffiliate: true})}
                  className="text-purple-600"
                />
                <span className="text-gray-300">Partner-Code</span>
              </label>
            </div>
          </div>

          {/* Code Generation */}
          <div className="bg-gray-700/50 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-100 mb-4">Rabattcode</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={discountData.code}
                onChange={(e) => setDiscountData({...discountData, code: e.target.value.toUpperCase()})}
                placeholder="Rabattcode eingeben oder generieren"
                className="flex-1 px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                required
              />
              <button
                type="button"
                onClick={generateCode}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded font-semibold transition-colors"
              >
                Generieren
              </button>
            </div>
          </div>

          {!discountData.isAffiliate ? (
            /* Regular Discount Configuration */
            (<>
              <div className="bg-gray-700/50 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-100 mb-4">Rabattwert</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Typ</label>
                    <select
                      value={discountData.type}
                      onChange={(e) => setDiscountData({...discountData, type: e.target.value as 'PERCENTAGE' | 'FIXED_AMOUNT'})}
                      className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                    >
                      <option value="PERCENTAGE">Prozentsatz</option>
                      <option value="FIXED_AMOUNT">Fester Betrag</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Wert {discountData.type === 'PERCENTAGE' ? '(%)' : '(€)'}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max={discountData.type === 'PERCENTAGE' ? "75" : undefined}
                      value={discountData.value}
                      onChange={(e) => setDiscountData({...discountData, value: parseFloat(e.target.value) || 0})}
                      className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="bg-gray-700/50 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-100 mb-4">Einschränkungen</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Max. Nutzungen</label>
                    <input
                      type="number"
                      min="1"
                      value={discountData.maxUses || ''}
                      onChange={(e) => setDiscountData({...discountData, maxUses: e.target.value ? parseInt(e.target.value) : null})}
                      placeholder="Unbegrenzt"
                      className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Mindestbetrag (€)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={discountData.minAmount || ''}
                      onChange={(e) => setDiscountData({...discountData, minAmount: e.target.value ? parseFloat(e.target.value) : null})}
                      placeholder="Kein Minimum"
                      className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Max. Rabatt (€)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={discountData.maxDiscount || ''}
                      onChange={(e) => setDiscountData({...discountData, maxDiscount: e.target.value ? parseFloat(e.target.value) : null})}
                      placeholder="Kein Maximum"
                      className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                    />
                  </div>
                </div>
              </div>
            </>)
          ) : (
            /* Affiliate Code Configuration */
            (<>
              <div className="bg-gray-700/50 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-100 mb-4">Partner-Provision</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Einmaliger Prozentsatz (1-75%)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="75"
                      value={discountData.singleTimePercentage}
                      onChange={(e) => setDiscountData({...discountData, singleTimePercentage: parseInt(e.target.value) || 1})}
                      className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Wiederkehrender Prozentsatz (1-75%)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="75"
                      value={discountData.recurringPercentage}
                      onChange={(e) => setDiscountData({...discountData, recurringPercentage: parseInt(e.target.value) || 1})}
                      className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="bg-gray-700/50 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-100 mb-4">Produktkategorien</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Auf Produktkategorien anwenden
                    </label>
                    <p className="text-xs text-gray-400 mb-3">Nicht auswählen, um auf alle Produktkategorien anzuwenden</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={discountData.productCategories?.includes('VPS') || false}
                        onChange={(e) => {
                          const categories = discountData.productCategories || [];
                          if (e.target.checked) {
                            setDiscountData({
                              ...discountData,
                              productCategories: categories.includes('VPS') ? categories : [...categories, 'VPS']
                            });
                          } else {
                            setDiscountData({
                              ...discountData,
                              productCategories: categories.filter(c => c !== 'VPS').length > 0 ? categories.filter(c => c !== 'VPS') : null
                            });
                          }
                        }}
                        className="text-blue-600"
                      />
                      <span className="text-gray-300">VPS-Produkte</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={discountData.productCategories?.includes('DEDICATED') || false}
                        onChange={(e) => {
                          const categories = discountData.productCategories || [];
                          if (e.target.checked) {
                            setDiscountData({
                              ...discountData,
                              productCategories: categories.includes('DEDICATED') ? categories : [...categories, 'DEDICATED']
                            });
                          } else {
                            setDiscountData({
                              ...discountData,
                              productCategories: categories.filter(c => c !== 'DEDICATED').length > 0 ? categories.filter(c => c !== 'DEDICATED') : null
                            });
                          }
                        }}
                        className="text-purple-600"
                      />
                      <span className="text-gray-300">Dedizierte Server</span>
                    </label>
                  </div>
                </div>
              </div>
            </>)
          )}

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Beschreibung</label>
            <textarea
              value={discountData.description}
              onChange={(e) => setDiscountData({...discountData, description: e.target.value})}
              placeholder="Optionale Beschreibung für diesen Rabatt"
              rows={3}
              className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
            />
          </div>

          {/* Max Uses */}
          {discountData.maxUses !== null || !discountData.isAffiliate ? (
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-100 mb-4">Nutzungseinschränkungen</h3>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Max. Nutzungen</label>
                <input
                  type="number"
                  min="1"
                  value={discountData.maxUses || ''}
                  onChange={(e) => setDiscountData({...discountData, maxUses: e.target.value ? parseInt(e.target.value) : null})}
                  placeholder="Unbegrenzt"
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                />
                <p className="text-xs text-gray-400 mt-1">Leer lassen für unbegrenzte Nutzung</p>
              </div>
            </div>
          ) : null}

          {/* Actions */}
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
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-lg font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Wird erstellt...' : `${discountData.isAffiliate ? 'Partner-Code' : 'Rabatt'} erstellen`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}