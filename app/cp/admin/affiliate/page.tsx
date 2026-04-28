"use client";

import { useState, useEffect } from "react";
import { 
  StarIcon, 
  GiftIcon, 
  CurrencyEuroIcon, 
  UserIcon,
  CheckIcon,
  XMarkIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon
} from "@heroicons/react/24/outline";
import CPNavbar from "../../components/CPNavbar";
import Footer from "@/app/components/Footer";

interface AffiliateCode {
  id: string;
  code: string;
  userId: string;
  description?: string;
  singleTimePercentage: number;
  recurringPercentage: number;
  maxUses?: number;
  usedCount: number;
  productCategories?: string[] | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
  earnings: AffiliateEarning[];
  codeUsages: any[];
  _count: {
    earnings: number;
    codeUsages: number;
  };
}

interface AffiliateRequest {
  id: string;
  userId: string;
  requestType: 'NEW_CODE' | 'QUOTE_ADJUSTMENT';
  requestedPercentage?: number;
  currentPercentage?: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COOLDOWN';
  message?: string;
  adminNotes?: string;
  termsAccepted: boolean;
  requestedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  lastRequestAt?: string;
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
}

interface AffiliateEarning {
  id: string;
  amount: number;
  earningType: 'SINGLE_TIME' | 'RECURRING';
  status: 'PENDING' | 'PAID' | 'CANCELLED';
  deliveredAt?: string;
  createdAt: string;
}

interface AffiliatePayout {
  id: string;
  userId: string;
  amount: number;
  iban: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  requestedAt: string;
  processedAt?: string;
  notes?: string;
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    affiliateBalance: number;
  };
}

export default function AdminAffiliatePage() {
  const [activeTab, setActiveTab] = useState<'codes' | 'requests' | 'payouts' | 'settings'>('codes');
  const [affiliateCodes, setAffiliateCodes] = useState<AffiliateCode[]>([]);
  const [requests, setRequests] = useState<AffiliateRequest[]>([]);
  const [payouts, setPayouts] = useState<AffiliatePayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [tempCodeData, setTempCodeData] = useState<Partial<AffiliateCode> | null>(null);

  useEffect(() => {
    fetchAffiliateData();
  }, []);

  const fetchAffiliateData = async () => {
    try {
      setLoading(true);
      
      // Fetch affiliate codes
      const codesResponse = await fetch('/api/affiliate/codes');
      if (codesResponse.ok) {
        const codesData = await codesResponse.json();
        setAffiliateCodes(codesData.affiliateCodes || []);
      }

      // Fetch affiliate requests
      const requestsResponse = await fetch('/api/affiliate/requests');
      if (requestsResponse.ok) {
        const requestsData = await requestsResponse.json();
        setRequests(requestsData.requests || []);
      }

      // Fetch payouts
      const payoutsResponse = await fetch('/api/affiliate/payouts');
      if (payoutsResponse.ok) {
        const payoutsData = await payoutsResponse.json();
        setPayouts(payoutsData.payouts || []);
      }

    } catch (error) {
      console.error('Fehler beim Laden der Affiliate-Daten:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAction = async (requestId: string, action: 'approve' | 'reject', adminNotes?: string) => {
    try {
      const response = await fetch(`/api/affiliate/requests/${requestId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          action,
          adminNotes 
        }),
      });

      if (response.ok) {
        fetchAffiliateData();
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Fehler beim Verarbeiten der Anfrage');
      }
    } catch (error) {
      console.error('Fehler beim Verarbeiten der Anfrage:', error);
      alert('Fehler beim Verarbeiten der Anfrage');
    }
  };

  const handlePayoutAction = async (payoutId: string, action: 'approve' | 'reject' | 'complete', notes?: string) => {
    try {
      const response = await fetch(`/api/affiliate/payouts/${payoutId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          action,
          notes 
        }),
      });

      if (response.ok) {
        fetchAffiliateData();
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Fehler beim Verarbeiten der Auszahlung');
      }
    } catch (error) {
      console.error('Fehler beim Verarbeiten der Auszahlung:', error);
      alert('Fehler beim Verarbeiten der Auszahlung');
    }
  };

  const handleEditCode = (code: AffiliateCode) => {
    setEditingCode(code.id);
    setTempCodeData({
      singleTimePercentage: code.singleTimePercentage,
      recurringPercentage: code.recurringPercentage,
      description: code.description,
      isActive: code.isActive,
      maxUses: code.maxUses,
      productCategories: code.productCategories
    });
  };

  const handleSaveCode = async () => {
    if (!tempCodeData || !editingCode) return;

    try {
      const response = await fetch(`/api/affiliate/codes/${editingCode}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(tempCodeData),
      });

      if (response.ok) {
        fetchAffiliateData();
        setEditingCode(null);
        setTempCodeData(null);
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Fehler beim Aktualisieren des Affiliate-Codes');
      }
    } catch (error) {
      console.error('Fehler beim Aktualisieren des Affiliate-Codes:', error);
      alert('Fehler beim Aktualisieren des Affiliate-Codes');
    }
  };

  const handleCancelEdit = () => {
    setEditingCode(null);
    setTempCodeData(null);
  };

  const getProductCategoryDisplay = (categories: string[] | null | undefined) => {
    if (!categories || categories.length === 0) return 'Alle Produkte';
    return categories.join(', ');
  };

  const getTotalStats = () => {
    const totalEarnings = affiliateCodes.reduce((sum, code) => 
      sum + (code.earnings?.reduce((earnSum, earn) => earnSum + earn.amount, 0) || 0), 0);
    const totalUsage = affiliateCodes.reduce((sum, code) => sum + code.usedCount, 0);
    const pendingPayouts = payouts.filter(p => p.status === 'PENDING').length;
    const pendingRequests = requests.filter(r => r.status === 'PENDING').length;

    return { totalEarnings, totalUsage, pendingPayouts, pendingRequests };
  };

  const stats = getTotalStats();

  return (
    <div className="min-h-screen bg-gray-900">
      <CPNavbar />
      <div className="container mx-auto px-4 py-8 mt-16">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-100 mb-2 flex items-center gap-3">
            <StarIcon className="w-8 h-8 text-purple-400" />
            Affiliate-System Verwaltung
          </h1>
          <p className="text-gray-400">
            Verwalten Sie Affiliate-Codes, Anfragen und Auszahlungen
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Total Einnahmen</p>
                    <p className="text-2xl font-bold text-green-400">€{stats.totalEarnings.toFixed(2)}</p>
                  </div>
                  <CurrencyEuroIcon className="w-8 h-8 text-green-400" />
                </div>
              </div>
              
              <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Aktive Codes</p>
                    <p className="text-2xl font-bold text-blue-400">
                      {affiliateCodes.filter(c => c.isActive).length}
                    </p>
                  </div>
                  <GiftIcon className="w-8 h-8 text-blue-400" />
                </div>
              </div>
              
              <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Ausstehende Anfragen</p>
                    <p className="text-2xl font-bold text-yellow-400">{stats.pendingRequests}</p>
                  </div>
                  <UserIcon className="w-8 h-8 text-yellow-400" />
                </div>
              </div>
              
              <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Ausstehende Auszahlungen</p>
                    <p className="text-2xl font-bold text-orange-400">{stats.pendingPayouts}</p>
                  </div>
                  <CurrencyEuroIcon className="w-8 h-8 text-orange-400" />
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-700 mb-6">
              <nav className="flex space-x-8">
                {[
                  { key: 'codes', label: 'Affiliate-Codes', icon: GiftIcon },
                  { key: 'requests', label: 'Anfragen', icon: UserIcon, badge: stats.pendingRequests },
                  { key: 'payouts', label: 'Auszahlungen', icon: CurrencyEuroIcon, badge: stats.pendingPayouts },
                  { key: 'settings', label: 'Einstellungen', icon: EyeIcon }
                ].map(({ key, label, icon: Icon, badge }) => (
                  <button
                    key={key}
                    onClick={() => setActiveTab(key as any)}
                    className={`flex items-center gap-2 py-4 px-2 border-b-2 font-medium text-sm relative ${
                      activeTab === key
                        ? 'border-purple-500 text-purple-400'
                        : 'border-transparent text-gray-400 hover:text-gray-300'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {label}
                    {badge && badge > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                        {badge}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>

            {/* Tab Content */}
            {activeTab === 'codes' && (
              <div className="bg-gray-800 rounded-lg border border-gray-700">
                <div className="p-6 border-b border-gray-700">
                  <h3 className="text-xl font-semibold text-gray-100">Affiliate-Codes</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left p-4 text-sm font-medium text-gray-300">Code</th>
                        <th className="text-left p-4 text-sm font-medium text-gray-300">User</th>
                        <th className="text-left p-4 text-sm font-medium text-gray-300">Kategorien</th>
                        <th className="text-left p-4 text-sm font-medium text-gray-300">Single %</th>
                        <th className="text-left p-4 text-sm font-medium text-gray-300">Recurring %</th>
                        <th className="text-left p-4 text-sm font-medium text-gray-300">Usage</th>
                        <th className="text-left p-4 text-sm font-medium text-gray-300">Status</th>
                        <th className="text-left p-4 text-sm font-medium text-gray-300">Aktionen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {affiliateCodes.map((code) => (
                        <tr key={code.id} className="border-b border-gray-700">
                          <td className="p-4">
                            <span className="font-mono bg-purple-600/20 text-purple-300 px-2 py-1 rounded text-sm">
                              {code.code}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="text-sm">
                              <div className="text-gray-100">{code.user.email}</div>
                              {(code.user.firstName || code.user.lastName) && (
                                <div className="text-gray-400">
                                  {code.user.firstName} {code.user.lastName}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="p-4 text-sm text-gray-300">
                            {getProductCategoryDisplay(code.productCategories)}
                          </td>
                          <td className="p-4 text-sm">
                            {editingCode === code.id ? (
                              <input
                                type="number"
                                min="1"
                                max="75"
                                value={tempCodeData?.singleTimePercentage || 0}
                                onChange={(e) => setTempCodeData({
                                  ...tempCodeData,
                                  singleTimePercentage: parseInt(e.target.value) || 1
                                })}
                                className="w-16 px-2 py-1 bg-gray-600 border border-gray-500 rounded text-sm"
                              />
                            ) : (
                              <span className="text-green-400 font-medium">{code.singleTimePercentage}%</span>
                            )}
                          </td>
                          <td className="p-4 text-sm">
                            {editingCode === code.id ? (
                              <input
                                type="number"
                                min="1"
                                max="75"
                                value={tempCodeData?.recurringPercentage || 0}
                                onChange={(e) => setTempCodeData({
                                  ...tempCodeData,
                                  recurringPercentage: parseInt(e.target.value) || 1
                                })}
                                className="w-16 px-2 py-1 bg-gray-600 border border-gray-500 rounded text-sm"
                              />
                            ) : (
                              <span className="text-blue-400 font-medium">{code.recurringPercentage}%</span>
                            )}
                          </td>
                          <td className="p-4 text-sm text-gray-300">
                            {code.usedCount} / {code.maxUses || '∞'}
                          </td>
                          <td className="p-4">
                            {editingCode === code.id ? (
                              <select
                                value={tempCodeData?.isActive ? 'active' : 'inactive'}
                                onChange={(e) => setTempCodeData({
                                  ...tempCodeData,
                                  isActive: e.target.value === 'active'
                                })}
                                className="px-2 py-1 bg-gray-600 border border-gray-500 rounded text-sm"
                              >
                                <option value="active">Aktiv</option>
                                <option value="inactive">Inaktiv</option>
                              </select>
                            ) : (
                              <span className={`px-2 py-1 rounded text-xs font-medium ${
                                code.isActive ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-300'
                              }`}>
                                {code.isActive ? 'Aktiv' : 'Inaktiv'}
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            {editingCode === code.id ? (
                              <div className="flex space-x-2">
                                <button
                                  onClick={handleSaveCode}
                                  className="text-green-400 hover:text-green-300"
                                >
                                  <CheckIcon className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={handleCancelEdit}
                                  className="text-red-400 hover:text-red-300"
                                >
                                  <XMarkIcon className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleEditCode(code)}
                                className="text-blue-400 hover:text-blue-300"
                              >
                                <PencilIcon className="w-4 h-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {affiliateCodes.length === 0 && (
                    <div className="text-center py-8 text-gray-400">
                      Keine Affiliate-Codes gefunden
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'requests' && (
              <div className="space-y-4">
                {requests.map((request) => (
                  <div key={request.id} className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="text-lg font-medium text-gray-100">
                            {request.requestType === 'NEW_CODE' ? 'Neue Affiliate-Code-Anfrage' : 'Quote-Anpassung-Anfrage'}
                          </h4>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            request.status === 'APPROVED' ? 'bg-green-600 text-white' :
                            request.status === 'PENDING' ? 'bg-yellow-600 text-white' :
                            request.status === 'REJECTED' ? 'bg-red-600 text-white' :
                            'bg-gray-600 text-gray-300'
                          }`}>
                            {request.status}
                          </span>
                        </div>
                        <div className="text-sm text-gray-400 mb-2">
                          <strong>User:</strong> {request.user.email}
                          {(request.user.firstName || request.user.lastName) && (
                            <span> ({request.user.firstName} {request.user.lastName})</span>
                          )}
                        </div>
                        <div className="text-sm text-gray-400 mb-2">
                          <strong>Requested:</strong> {new Date(request.requestedAt).toLocaleString()}
                        </div>
                        {request.requestedPercentage && (
                          <div className="text-sm text-gray-400 mb-2">
                            <strong>Requested Percentage:</strong> {request.requestedPercentage}%
                          </div>
                        )}
                        {request.message && (
                          <div className="text-sm text-gray-300 bg-gray-700 p-3 rounded mt-2">
                            <strong>Message:</strong> {request.message}
                          </div>
                        )}
                        {request.adminNotes && (
                          <div className="text-sm text-gray-300 bg-blue-900/20 border border-blue-700 p-3 rounded mt-2">
                            <strong>Admin Notes:</strong> {request.adminNotes}
                          </div>
                        )}
                      </div>
                      {request.status === 'PENDING' && (
                        <div className="flex space-x-2 ml-4">
                          <button
                            onClick={() => {
                              const notes = prompt('Admin notes (optional):');
                              handleRequestAction(request.id, 'approve', notes || undefined);
                            }}
                            className="bg-green-600 hover:bg-green-500 text-white px-3 py-1 rounded text-sm"
                          >
                            Genehmigen
                          </button>
                          <button
                            onClick={() => {
                              const notes = prompt('Reason for rejection:');
                              if (notes) {
                                handleRequestAction(request.id, 'reject', notes);
                              }
                            }}
                            className="bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded text-sm"
                          >
                            Ablehnen
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {requests.length === 0 && (
                  <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 text-center text-gray-400">
                    Keine Anfragen gefunden
                  </div>
                )}
              </div>
            )}

            {activeTab === 'payouts' && (
              <div className="space-y-4">
                {payouts.map((payout) => (
                  <div key={payout.id} className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="text-lg font-medium text-gray-100">
                            Auszahlungs-Anfrage - €{payout.amount.toFixed(2)}
                          </h4>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            payout.status === 'COMPLETED' ? 'bg-green-600 text-white' :
                            payout.status === 'PROCESSING' ? 'bg-blue-600 text-white' :
                            payout.status === 'PENDING' ? 'bg-yellow-600 text-white' :
                            payout.status === 'FAILED' ? 'bg-red-600 text-white' :
                            'bg-gray-600 text-white'
                          }`}>
                            {payout.status}
                          </span>
                        </div>
                        <div className="text-sm text-gray-400 mb-2">
                          <strong>User:</strong> {payout.user.email}
                        </div>
                        <div className="text-sm text-gray-400 mb-2">
                          <strong>IBAN:</strong> {payout.iban}
                        </div>
                        <div className="text-sm text-gray-400 mb-2">
                          <strong>Aktuelles Guthaben:</strong> €{payout.user.affiliateBalance.toFixed(2)}
                        </div>
                        <div className="text-sm text-gray-400 mb-2">
                          <strong>Angefragt:</strong> {new Date(payout.requestedAt).toLocaleString()}
                        </div>
                        {payout.notes && (
                          <div className="text-sm text-gray-300 bg-gray-700 p-3 rounded mt-2">
                            <strong>Notizen:</strong> {payout.notes}
                          </div>
                        )}
                      </div>
                      {payout.status === 'PENDING' && (
                        <div className="flex space-x-2 ml-4">
                          <button
                            onClick={() => {
                              const notes = prompt('Verarbeitungsnachricht (optional):');
                              handlePayoutAction(payout.id, 'approve', notes || undefined);
                            }}
                            className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded text-sm"
                          >
                            Process
                          </button>
                          <button
                            onClick={() => {
                              const notes = prompt('Grund für Ablehnung:');
                              if (notes) {
                                handlePayoutAction(payout.id, 'reject', notes);
                              }
                            }}
                            className="bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded text-sm"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                      {payout.status === 'PROCESSING' && (
                        <div className="flex space-x-2 ml-4">
                          <button
                            onClick={() => {
                              const notes = prompt('Verarbeitungsnachricht (optional):');
                              handlePayoutAction(payout.id, 'complete', notes || undefined);
                            }}
                            className="bg-green-600 hover:bg-green-500 text-white px-3 py-1 rounded text-sm"
                          >
                            Verarbeiten
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {payouts.length === 0 && (
                  <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 text-center text-gray-400">
                    Keine Auszahlungen gefunden
                  </div>
                )}
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                <h3 className="text-xl font-semibold text-gray-100 mb-4">Affiliate-Einstellungen</h3>
                <p className="text-gray-400 mb-4">
                  Konfigurieren Sie die Standardeinstellungen für das Affiliate-System. Diese können in der 
                  <a href="/cp/admin/settings" className="text-purple-400 hover:text-purple-300 ml-1">
                    Admin-Einstellungen-Seite
                  </a>.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-gray-700/50 p-4 rounded-lg">
                    <h4 className="text-lg font-medium text-gray-200 mb-3">Standard-Provisionen</h4>
                    <div className="space-y-2 text-sm text-gray-300">
                      <div>Single-Time: 5% (konfigurierbar in Einstellungen)</div>
                      <div>Recurring: 2% (konfigurierbar in Einstellungen)</div>
                    </div>
                  </div>
                  <div className="bg-gray-700/50 p-4 rounded-lg">
                    <h4 className="text-lg font-medium text-gray-200 mb-3">Auszahlungseinstellungen</h4>
                    <div className="space-y-2 text-sm text-gray-300">
                      <div>Minimum Auszahlung: €25.00</div>
                      <div>Cooldown: 14 Tage</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <Footer />
    </div>
  );
}