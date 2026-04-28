"use client";

import { useState, useEffect } from "react";
import { 
  StarIcon, 
  GiftIcon, 
  CurrencyEuroIcon, 
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  BanknotesIcon
} from "@heroicons/react/24/outline";
import AffiliateRequestModal from "../cp/components/AffiliateRequestModal";

interface AffiliateCode {
  id: string;
  code: string;
  description?: string;
  singleTimePercentage: number;
  recurringPercentage: number;
  maxUses?: number;
  usedCount: number;
  validFrom: string;
  validUntil?: string;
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

export default function AffiliatePage() {
  const [affiliateCodes, setAffiliateCodes] = useState<AffiliateCode[]>([]);
  const [requests, setRequests] = useState<AffiliateRequest[]>([]);
  const [payouts, setPayouts] = useState<AffiliatePayout[]>([]);
  const [earnings, setEarnings] = useState<AffiliateEarning[]>([]);
  const [loading, setLoading] = useState(true);
  const [affiliateBalance, setAffiliateBalance] = useState(0);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'earnings' | 'payouts'>('overview');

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

      // Fetch user profile for affiliate balance
      const profileResponse = await fetch('/api/profile');
      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        setAffiliateBalance(profileData.user.affiliateBalance || 0);
      }

    } catch (error) {
      console.error('Error fetching affiliate data:', error);
    } finally {
      setLoading(false);
    }
  };

  const requestPayout = async (amount: number, iban: string) => {
    try {
      const response = await fetch('/api/affiliate/payouts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ amount, iban }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to request payout');
      }

      const data = await response.json();
      if (data.success) {
        fetchAffiliateData(); // Refresh data
        alert('Payout request submitted successfully!');
      }
    } catch (error) {
      console.error('Error requesting payout:', error);
      alert(error instanceof Error ? error.message : 'Failed to request payout');
    }
  };

  const totalEarnings = earnings.reduce((sum, earning) => sum + earning.amount, 0);
  const pendingEarnings = earnings.filter(e => e.status === 'PENDING').reduce((sum, earning) => sum + earning.amount, 0);
  const paidEarnings = earnings.filter(e => e.status === 'PAID').reduce((sum, earning) => sum + earning.amount, 0);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-100 mb-2 flex items-center gap-3">
            <StarIcon className="w-8 h-8 text-purple-400" />
            Partnerprogramm
          </h1>
          <p className="text-gray-400">
            Verdienen Sie Provisionen, indem Sie Kunden an unsere Services verweisen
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
                    <p className="text-gray-400 text-sm">Partner-Guthaben</p>
                    <p className="text-2xl font-bold text-green-400">€{affiliateBalance.toFixed(2)}</p>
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
                    <p className="text-gray-400 text-sm">Gesamtnutzung</p>
                    <p className="text-2xl font-bold text-orange-400">
                      {affiliateCodes.reduce((sum, code) => sum + code.usedCount, 0)}
                    </p>
                  </div>
                  <CheckCircleIcon className="w-8 h-8 text-orange-400" />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 mb-8">
              {affiliateCodes.length === 0 && requests.filter(r => r.status === 'PENDING' || r.status === 'APPROVED').length === 0 && (
                <button
                  onClick={() => setShowRequestModal(true)}
                  className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center gap-2"
                >
                  <StarIcon className="w-5 h-5" />
                  Partner-Code anfordern
                </button>
              )}
              
              {affiliateCodes.length > 0 && (
                <button
                  onClick={() => setShowRequestModal(true)}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center gap-2"
                >
                  <ClockIcon className="w-5 h-5" />
                  Provisionsanpassung anfordern
                </button>
              )}
              
              {affiliateBalance >= 25 && (
                <button
                  onClick={() => {
                    const amount = prompt('Enter payout amount (minimum €25.00):');
                    const iban = prompt('Enter your IBAN:');
                    if (amount && iban && parseFloat(amount) >= 25) {
                      requestPayout(parseFloat(amount), iban);
                    }
                  }}
                  className="bg-green-600 hover:bg-green-500 text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center gap-2"
                >
                  <BanknotesIcon className="w-5 h-5" />
                  Auszahlung anfordern
                </button>
              )}
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-700 mb-6">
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
                    <h3 className="text-xl font-semibold text-gray-100 mb-4">Ihre Partner-Codes</h3>
                    <div className="space-y-4">
                      {affiliateCodes.map((code) => (
                        <div key={code.id} className="bg-gray-700 rounded-lg p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="flex items-center gap-3">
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
                                <p className="text-gray-300 mt-2">{code.description}</p>
                              )}
                            </div>
                            <div className="text-right">
                              <div className="text-sm text-gray-400">Nutzung</div>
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
                    <h3 className="text-xl font-semibold text-gray-100 mb-4">Recent Requests</h3>
                    <div className="space-y-3">
                      {requests.slice(0, 5).map((request) => (
                        <div key={request.id} className="bg-gray-700 rounded-lg p-4">
                          <div className="flex justify-between items-center">
                            <div>
                              <div className="font-medium">
                                {request.requestType === 'NEW_CODE' ? 'New Affiliate Code' : 'Quote Adjustment'}
                              </div>
                              {request.requestedPercentage && (
                                <div className="text-sm text-gray-400">
                                  Requested: {request.requestedPercentage}%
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
                              <strong>Admin Notes:</strong> {request.adminNotes}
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
                <h3 className="text-xl font-semibold text-gray-100 mb-4">Earnings History</h3>
                <div className="space-y-3">
                  {earnings.length > 0 ? earnings.map((earning) => (
                    <div key={earning.id} className="bg-gray-700 rounded-lg p-4 flex justify-between items-center">
                      <div>
                        <div className="font-medium">€{earning.amount.toFixed(2)}</div>
                        <div className="text-sm text-gray-400">
                          {earning.earningType === 'SINGLE_TIME' ? 'Single-time' : 'Recurring'} commission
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
                    <p className="text-gray-400">No earnings yet. Start sharing your affiliate code to earn commissions!</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'payouts' && (
              <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                <h3 className="text-xl font-semibold text-gray-100 mb-4">Payout History</h3>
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
                    <p className="text-gray-400">No payout requests yet. Minimum payout is €25.00.</p>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* Affiliate Request Modal */}
        <AffiliateRequestModal
          isOpen={showRequestModal}
          onClose={() => setShowRequestModal(false)}
          onSuccess={(data) => {
            console.log('Affiliate request successful:', data);
            fetchAffiliateData(); // Refresh data
          }}
        />
      </div>
    </div>
  );
}