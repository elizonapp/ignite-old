"use client";

import { useState, useEffect } from "react";
import CPLayout from '@/app/cp/components/layout/CPLayout';
import Card from '@/app/cp/components/ui/Card';
import Button from '@/app/cp/components/ui/Button';
import { 
  StarIcon, 
  GiftIcon, 
  CurrencyEuroIcon, 
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  BanknotesIcon,
  ArrowRightIcon,
  UserIcon,
  EnvelopeIcon,
  ShieldCheckIcon,
  CalendarIcon,
  KeyIcon,
  CogIcon,
  CreditCardIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  MapPinIcon
} from "@heroicons/react/24/outline";
import AffiliateRequestModal from "../../components/AffiliateRequestModal";

interface AffiliateCode {
  id: string;
  code: string;
  description?: string;
  singleTimePercentage: number;
  recurringPercentage: number;
  maxUses?: number;
  usedCount: number;
  productCategories?: string[] | null;
  isActive: boolean;
  createdAt: string;
  earnings: AffiliateEarning[];
}

interface AffiliateRequest {
  id: string;
  requestType: 'NEW_CODE' | 'QUOTE_ADJUSTMENT';
  requestedPercentage?: number;
  currentPercentage?: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COOLDOWN';
  message?: string;
  adminNotes?: string;
  termsAccepted: boolean;
  requestedAt: string;
  reviewedAt?: string;
  lastRequestAt?: string;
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
  amount: number;
  iban: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  requestedAt: string;
  processedAt?: string;
  notes?: string;
}

interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  balance: number;
  affiliateBalance: number;
}

export default function AccountAffiliatePage() {
  const [user, setUser] = useState<User | null>(null);
  const [affiliateCodes, setAffiliateCodes] = useState<AffiliateCode[]>([]);
  const [requests, setRequests] = useState<AffiliateRequest[]>([]);
  const [payouts, setPayouts] = useState<AffiliatePayout[]>([]);
  const [earnings, setEarnings] = useState<AffiliateEarning[]>([]);
  const [loading, setLoading] = useState(true);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'earnings' | 'payouts'>('overview');
  const [showPayoutForm, setShowPayoutForm] = useState(false);
  const [payoutData, setPayoutData] = useState({ amount: '', iban: '' });

  useEffect(() => {
    fetchAffiliateData();
  }, []);

  const fetchAffiliateData = async () => {
    try {
      setLoading(true);
      
      // Fetch user profile for affiliate balance
      const profileResponse = await fetch('/api/account/profile');
      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        setUser(profileData.user);
      }

      // Fetch affiliate codes
      const codesResponse = await fetch('/api/affiliate/codes');
      if (codesResponse.ok) {
        const codesData = await codesResponse.json();
        setAffiliateCodes(codesData.affiliateCodes || []);
        
        // Extract earnings from affiliate codes
        const allEarnings = codesData.affiliateCodes?.flatMap((code: AffiliateCode) => code.earnings || []) || [];
        setEarnings(allEarnings);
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
      console.error('Fehler beim Abrufen der Affiliate-Daten:', error);
    } finally {
      setLoading(false);
    }
  };

  const requestPayout = async () => {
    if (!payoutData.amount || !payoutData.iban) {
      alert('Bitte geben Sie sowohl Betrag als auch IBAN ein');
      return;
    }

    const amount = parseFloat(payoutData.amount);
    if (amount < 25) {
      alert('Mindestauszahlungsbetrag ist €25.00');
      return;
    }

    if (!user || user.affiliateBalance < amount) {
      alert('Insuffiziente Affiliate-Guthaben');
      return;
    }

    try {
      const response = await fetch('/api/affiliate/payouts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ amount, iban: payoutData.iban }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Fehler beim Anfordern der Auszahlung');
      }

      const data = await response.json();
      if (data.success) {
        fetchAffiliateData(); // Refresh data
        setShowPayoutForm(false);
        setPayoutData({ amount: '', iban: '' });
        alert('Auszahlungsanfrage erfolgreich eingereicht!');
      }
    } catch (error) {
      console.error('Fehler beim Anfordern der Auszahlung:', error);
      alert(error instanceof Error ? error.message : 'Fehler beim Anfordern der Auszahlung');
    }
  };

  const totalEarnings = earnings.reduce((sum, earning) => sum + earning.amount, 0);
  const pendingEarnings = earnings.filter(e => e.status === 'PENDING').reduce((sum, earning) => sum + earning.amount, 0);
  const paidEarnings = earnings.filter(e => e.status === 'PAID').reduce((sum, earning) => sum + earning.amount, 0);

  const getProductCategoryDisplay = (categories: string[] | null | undefined) => {
    if (!categories || categories.length === 0) return 'Alle Produkte';
    return categories.join(', ');
  };

  const sidebarItems = [
    {
      name: 'Profil bearbeiten',
      href: '/cp/account/edit',
      icon: UserIcon
    },
    {
      name: 'Guthaben aufladen',
      href: '/cp/account/addfund',
      icon: CreditCardIcon
    },
    {
      name: 'Transaktionen',
      href: '/cp/account/transactions',
      icon: DocumentTextIcon
    },
    {
      name: 'Adressen',
      href: '/cp/account/addresses',
      icon: MapPinIcon
    },
    {
      name: 'Affiliate Programm',
      href: '/cp/account/affiliate',
      icon: StarIcon
    }
  ];

  return (
    <>
      <CPLayout
        title="Affiliate Programm"
        description="Verwalten Sie Ihre Affiliate-Codes und verfolgen Sie Ihre Einnahmen"
        sidebarItems={sidebarItems}
      >
        <div className="space-y-8">
          <Card>
            <div className="flex items-center gap-3 mb-6">
              <StarIcon className="w-6 h-6 text-indigo-400" />
              <h3 className="text-xl font-semibold text-gray-100">Affiliate Programm</h3>
            </div>
            
            <p className="text-gray-400 mb-6">
              Verwalten Sie Ihre Affiliate-Codes und verfolgen Sie Ihre Einnahmen
            </p>

            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-400 text-sm">Affiliate-Guthaben</p>
                        <p className="text-2xl font-bold text-green-400">€{user?.affiliateBalance?.toFixed(2) || '0.00'}</p>
                      </div>
                      <CurrencyEuroIcon className="w-8 h-8 text-green-400" />
                    </div>
                  </div>
                  
                  <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-400 text-sm">Gesamteinnahmen</p>
                        <p className="text-2xl font-bold text-blue-400">€{totalEarnings.toFixed(2)}</p>
                      </div>
                      <BanknotesIcon className="w-8 h-8 text-blue-400" />
                    </div>
                  </div>
                  
                  <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-400 text-sm">Aktive Codes</p>
                        <p className="text-2xl font-bold text-purple-400">
                          {affiliateCodes.filter(c => c.isActive).length}
                        </p>
                      </div>
                      <GiftIcon className="w-8 h-8 text-purple-400" />
                    </div>
                  </div>
                  
                  <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-400 text-sm">Gesamtverwendung</p>
                        <p className="text-2xl font-bold text-orange-400">
                          {affiliateCodes.reduce((sum, code) => sum + code.usedCount, 0)}
                        </p>
                      </div>
                      <CheckCircleIcon className="w-8 h-8 text-orange-400" />
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-4">
                  {affiliateCodes.length === 0 && requests.filter(r => r.status === 'PENDING' || r.status === 'APPROVED').length === 0 && (
                    <Button
                      onClick={() => setShowRequestModal(true)}
                      variant="primary"
                      icon={StarIcon}
                    >
                      Affiliate-Code anfordern
                    </Button>
                  )}
                  
                  {affiliateCodes.filter(c => c.isActive).length > 0 && (
                    <Button
                      onClick={() => setShowRequestModal(true)}
                      variant="secondary"
                      icon={ClockIcon}
                    >
                      Provisionsanpassung anfordern
                    </Button>
                  )}
                  
                  {user && user.affiliateBalance >= 25 && (
                    <Button
                      onClick={() => setShowPayoutForm(!showPayoutForm)}
                      variant="primary"
                      icon={BanknotesIcon}
                    >
                      Auszahlung anfordern
                    </Button>
                  )}
                </div>

                {/* Payout Form */}
                {showPayoutForm && (
                  <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                    <h3 className="text-xl font-semibold text-gray-100 mb-4">Auszahlungsanfrage</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Amount (€)</label>
                        <input
                          type="number"
                          min="25"
                          step="0.01"
                          max={user?.affiliateBalance || 0}
                          value={payoutData.amount}
                          onChange={(e) => setPayoutData({...payoutData, amount: e.target.value})}
                          placeholder="Mindestbetrag €25.00"
                          className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                          Verfügbarer Guthaben: €{user?.affiliateBalance?.toFixed(2) || '0.00'}
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">IBAN</label>
                        <input
                          type="text"
                          value={payoutData.iban}
                          onChange={(e) => setPayoutData({...payoutData, iban: e.target.value.toUpperCase()})}
                          placeholder="DE89 3704 0044 0532 0130 00"
                          className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                        />
                      </div>
                    </div>
                    <div className="flex gap-3 mt-4">
                      <Button
                        onClick={requestPayout}
                        variant="primary"
                      >
                        Auszahlungsanfrage absenden
                      </Button>
                      <Button
                        onClick={() => setShowPayoutForm(false)}
                        variant="outline"
                      >
                        Abbrechen
                      </Button>
                    </div>
                  </div>
                )}

                {/* Tabs */}
                <div className="border-b border-gray-700">
                  <nav className="flex space-x-8">
                    {[
                      { key: 'overview', label: 'Übersicht', icon: StarIcon },
                      { key: 'earnings', label: 'Einnahmen', icon: CurrencyEuroIcon },
                      { key: 'payouts', label: 'Auszahlungen', icon: BanknotesIcon }
                    ].map(({ key, label, icon: Icon }) => (
                      <button
                        key={key}
                        onClick={() => setActiveTab(key as any)}
                        className={`flex items-center gap-2 py-4 px-2 border-b-2 font-medium text-sm ${
                          activeTab === key
                            ? 'border-purple-500 text-purple-400'
                            : 'border-transparent text-gray-400 hover:text-gray-300'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        {label}
                      </button>
                    ))}
                  </nav>
                </div>

                {/* Tab Content */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Affiliate Codes */}
                    {affiliateCodes.length > 0 && (
                      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                        <h3 className="text-xl font-semibold text-gray-100 mb-4">Ihre Affiliate-Codes</h3>
                        <div className="space-y-4">
                          {affiliateCodes.map((code) => (
                            <div key={code.id} className="bg-gray-700 rounded-lg p-4">
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <div className="flex items-center gap-3 mb-2">
                                    <span className="text-xl font-mono bg-purple-600 text-white px-3 py-1 rounded">
                                      {code.code}
                                    </span>
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                                      code.isActive ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-300'
                                    }`}>
                                      {code.isActive ? 'Aktiv' : 'Inaktiv'}
                                    </span>
                                  </div>
                                  {code.description && (
                                    <p className="text-gray-300 mb-2">{code.description}</p>
                                  )}
                                  <div className="text-sm text-gray-400">
                                    <span>Kategorien: {getProductCategoryDisplay(code.productCategories)}</span>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-sm text-gray-400">Verwendung</div>
                                  <div className="font-semibold">
                                    {code.usedCount} / {code.maxUses || '∞'}
                                  </div>
                                </div>
                              </div>
                              
                              <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <span className="text-gray-400">Einmalig:</span>
                                  <span className="ml-2 font-semibold text-green-400">
                                    {code.singleTimePercentage}%
                                  </span>
                                </div>
                                <div>
                                  <span className="text-gray-400">Wiederkehrend:</span>
                                  <span className="ml-2 font-semibold text-blue-400">
                                    {code.recurringPercentage}%
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Recent Requests */}
                    {requests.length > 0 && (
                      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                        <h3 className="text-xl font-semibold text-gray-100 mb-4">Letzte Anfragen</h3>
                        <div className="space-y-3">
                          {requests.slice(0, 5).map((request) => (
                            <div key={request.id} className="bg-gray-700 rounded-lg p-4">
                              <div className="flex justify-between items-center">
                                <div>
                                  <div className="font-medium">
                                    {request.requestType === 'NEW_CODE' ? 'Neuer Affiliate-Code' : 'Provisionsanpassung'}
                                  </div>
                                  {request.requestedPercentage && (
                                    <div className="text-sm text-gray-400">
                                      Angefragt: {request.requestedPercentage}%
                                    </div>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                                    request.status === 'APPROVED' ? 'bg-green-600 text-white' :
                                    request.status === 'PENDING' ? 'bg-yellow-600 text-white' :
                                    request.status === 'REJECTED' ? 'bg-red-600 text-white' :
                                    'bg-gray-600 text-gray-300'
                                  }`}>
                                    {request.status}
                                  </span>
                                  <div className="text-sm text-gray-400">
                                    {new Date(request.requestedAt).toLocaleDateString()}
                                  </div>
                                </div>
                              </div>
                              {request.adminNotes && (
                                <div className="mt-2 text-sm text-gray-300 bg-gray-600 p-2 rounded">
                                  <strong>Admin-Notizen:</strong> {request.adminNotes}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'earnings' && (
                  <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                    <h3 className="text-xl font-semibold text-gray-100 mb-4">Einnahmen-Verlauf</h3>
                    <div className="space-y-3">
                      {earnings.length > 0 ? earnings.map((earning) => (
                        <div key={earning.id} className="bg-gray-700 rounded-lg p-4 flex justify-between items-center">
                          <div>
                            <div className="font-medium">€{earning.amount.toFixed(2)}</div>
                            <div className="text-sm text-gray-400">
                              {earning.earningType === 'SINGLE_TIME' ? 'Einmalig' : 'Wiederkehrend'} Provision
                            </div>
                          </div>
                          <div className="text-right">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              earning.status === 'PAID' ? 'bg-green-600 text-white' :
                              earning.status === 'PENDING' ? 'bg-yellow-600 text-white' :
                              'bg-red-600 text-white'
                            }`}>
                              {earning.status}
                            </span>
                            <div className="text-sm text-gray-400 mt-1">
                              {new Date(earning.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      )) : (
                        <p className="text-gray-400">Noch keine Einnahmen. Starten Sie mit dem Teilen Ihres Affiliate-Codes, um Provisionen zu verdienen!</p>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'payouts' && (
                  <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                    <h3 className="text-xl font-semibold text-gray-100 mb-4">Auszahlungsverlauf</h3>
                    <div className="space-y-3">
                      {payouts.length > 0 ? payouts.map((payout) => (
                        <div key={payout.id} className="bg-gray-700 rounded-lg p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="font-medium">€{payout.amount.toFixed(2)}</div>
                              <div className="text-sm text-gray-400">IBAN: {payout.iban}</div>
                            </div>
                            <div className="text-right">
                              <span className={`px-2 py-1 rounded text-xs font-medium ${
                                payout.status === 'COMPLETED' ? 'bg-green-600 text-white' :
                                payout.status === 'PROCESSING' ? 'bg-blue-600 text-white' :
                                payout.status === 'PENDING' ? 'bg-yellow-600 text-white' :
                                payout.status === 'FAILED' ? 'bg-red-600 text-white' :
                                'bg-gray-600 text-white'
                              }`}>
                                {payout.status}
                              </span>
                              <div className="text-sm text-gray-400 mt-1">
                                {new Date(payout.requestedAt).toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                          {payout.notes && (
                            <div className="mt-2 text-sm text-gray-400">{payout.notes}</div>
                          )}
                        </div>
                      )) : (
                        <p className="text-gray-400">Noch keine Auszahlungsanfragen. Mindestauszahlungsbetrag ist €25.00.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      </CPLayout>
     
      {/* Modal außerhalb des CPLayouts für korrekte Positionierung */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <AffiliateRequestModal
            isOpen={showRequestModal}
            onClose={() => setShowRequestModal(false)}
            onSuccess={(data) => {
              console.log('Affiliate request successful:', data);
              fetchAffiliateData(); // Daten neu laden
            }}
            hasActiveCode={affiliateCodes.filter(c => c.isActive).length > 0}
          />
        </div>
      )}
    </>
  );
}