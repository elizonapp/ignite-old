'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  ArrowUpCircleIcon, 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon,
  UserIcon,
  ChartBarIcon,
  DocumentArrowDownIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';

interface UpgradeDocument {
  id: string;
  documentType: string;
  fileName: string;
  fileSize: number;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'UNDER_REVIEW';
  uploadedAt: string;
  rejectionReason?: string;
}

interface UpgradeRequest {
  id: string;
  requestedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  reviewedAt?: string;
  rejectionReason?: string;
  notes?: string;
  documents?: UpgradeDocument[];
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    createdAt: string;
    accountType: 'PERSONAL' | 'BUSINESS';
    verificationStatus: string;
    balance: number;
  };
}

interface UpgradeStatistics {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  approvalRate: number;
}

export default function AdminAccountUpgradesPage() {
  const [requests, setRequests] = useState<UpgradeRequest[]>([]);
  const [statistics, setStatistics] = useState<UpgradeStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<UpgradeRequest | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('PENDING');
  const [reviewForm, setReviewForm] = useState({
    status: 'APPROVED' as 'APPROVED' | 'REJECTED',
    rejectionReason: '',
    notes: ''
  });

  const loadUpgradeRequests = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/admin/account-upgrades?status=${statusFilter}`);
      if (response.ok) {
        const data = await response.json();
        setRequests(data.requests);
        setStatistics(data.statistics);
      } else {
        setError('Fehler beim Laden der Upgrade-Anträge');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Laden der Daten');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadUpgradeRequests();
  }, [loadUpgradeRequests]);

  const handleReviewRequest = async () => {
    if (!selectedRequest) return;

    if (reviewForm.status === 'REJECTED' && !reviewForm.rejectionReason.trim()) {
      setError('Ablehnungsgrund ist erforderlich');
      return;
    }

    try {
      setActionLoading(true);
      setError('');

      const response = await fetch(`/api/admin/account-upgrades/${selectedRequest.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: reviewForm.status,
          rejectionReason: reviewForm.status === 'REJECTED' ? reviewForm.rejectionReason : undefined,
          notes: reviewForm.notes || undefined
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSelectedRequest(null);
        setReviewForm({ status: 'APPROVED', rejectionReason: '', notes: '' });
        await loadUpgradeRequests();
      } else {
        setError(data.error || 'Fehler beim Überprüfen des Antrags');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Überprüfen des Antrags');
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-700 rounded w-1/4 mb-6"></div>
            <div className="space-y-4">
              <div className="h-32 bg-gray-700 rounded"></div>
              <div className="h-32 bg-gray-700 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Kontoupgradierungen
          </h1>
          <p className="text-gray-400">
            Verwalten Sie Anträge auf Upgradierung von Privatkonten zu Geschäftskonten
          </p>
        </div>

        {error && (
          <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4 mb-6">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {/* Statistics */}
        {statistics && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
              <div className="flex items-center">
                <ChartBarIcon className="h-8 w-8 text-blue-400" />
                <div className="ml-4">
                  <p className="text-sm text-gray-400">Gesamt Anträge</p>
                  <p className="text-2xl font-bold text-white">{statistics.total}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
              <div className="flex items-center">
                <ClockIcon className="h-8 w-8 text-yellow-400" />
                <div className="ml-4">
                  <p className="text-sm text-gray-400">Ausstehend</p>
                  <p className="text-2xl font-bold text-white">{statistics.pending}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
              <div className="flex items-center">
                <CheckCircleIcon className="h-8 w-8 text-green-400" />
                <div className="ml-4">
                  <p className="text-sm text-gray-400">Genehmigt</p>
                  <p className="text-2xl font-bold text-white">{statistics.approved}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
              <div className="flex items-center">
                <XCircleIcon className="h-8 w-8 text-red-400" />
                <div className="ml-4">
                  <p className="text-sm text-gray-400">Genehmigungsrate</p>
                  <p className="text-2xl font-bold text-white">{statistics.approvalRate.toFixed(1)}%</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filter Section */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-gray-300">Status-Filter:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Alle</option>
              <option value="PENDING">Ausstehend</option>
              <option value="APPROVED">Genehmigt</option>
              <option value="REJECTED">Abgelehnt</option>
              <option value="CANCELLED">Storniert</option>
            </select>
            <span className="text-gray-400 text-sm">
              {requests.length} {requests.length === 1 ? 'Antrag' : 'Anträge'} gefunden
            </span>
          </div>
        </div>

        {/* Requests List */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl border border-gray-700/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-700">
              <thead className="bg-gray-700/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Benutzer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Antragsdatum
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Kontoguthaben
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Dokumente
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Aktionen
                  </th>
                </tr>
              </thead>
              <tbody className="bg-gray-800/50 divide-y divide-gray-700">
                {requests.map((request) => (
                  <tr key={request.id} className="hover:bg-gray-700/30">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-white">
                          {request.user.firstName && request.user.lastName 
                            ? `${request.user.firstName} ${request.user.lastName}`
                            : request.user.email
                          }
                        </div>
                        <div className="text-sm text-gray-400">{request.user.email}</div>
                        <div className="text-xs text-gray-500">
                          Registriert: {formatDate(request.user.createdAt)}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        request.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                        request.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                        request.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {request.status === 'PENDING' ? 'Ausstehend' :
                         request.status === 'APPROVED' ? 'Genehmigt' :
                         request.status === 'REJECTED' ? 'Abgelehnt' :
                         'Storniert'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      {formatDate(request.requestedAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      {formatCurrency(request.user.balance)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <DocumentTextIcon className="w-5 h-5 text-gray-400" />
                        <span className="text-sm text-gray-300">
                          {request.documents?.length || 0}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => setSelectedRequest(request)}
                        className="text-indigo-400 hover:text-indigo-300"
                      >
                        {request.status === 'PENDING' ? 'Überprüfen' : 'Details anzeigen'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {requests.length === 0 && (
            <div className="text-center py-12">
              <ArrowUpCircleIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-400">Keine Upgrade-Anträge vorhanden</p>
            </div>
          )}
        </div>

        {/* Review Modal */}
        {selectedRequest && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <h3 className="text-lg font-semibold text-white mb-4">
                Upgrade-Antrag überprüfen
              </h3>
              
              <div className="mb-4 p-4 bg-gray-700/50 rounded-lg">
                <div className="text-sm text-gray-300 space-y-2">
                  <div>
                    <span className="text-gray-400">Benutzer:</span>
                    <span className="text-white ml-2">
                      {selectedRequest.user.firstName && selectedRequest.user.lastName 
                        ? `${selectedRequest.user.firstName} ${selectedRequest.user.lastName}`
                        : selectedRequest.user.email
                      }
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">E-Mail:</span>
                    <span className="text-white ml-2">{selectedRequest.user.email}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">Antragsdatum:</span>
                    <span className="text-white ml-2">{formatDate(selectedRequest.requestedAt)}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">Kontoguthaben:</span>
                    <span className="text-white ml-2">{formatCurrency(selectedRequest.user.balance)}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">Hochgeladene Dokumente:</span>
                    <span className="text-white ml-2">{selectedRequest.documents?.length || 0}</span>
                  </div>
                </div>
              </div>

              {/* Documents Section */}
              {selectedRequest.documents && selectedRequest.documents.length > 0 && (
                <div className="mb-4 p-4 bg-gray-700/50 rounded-lg">
                  <h4 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                    <DocumentTextIcon className="w-5 h-5" />
                    Hochgeladene Dokumente
                  </h4>
                  <div className="space-y-2">
                    {selectedRequest.documents.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between text-sm p-2 bg-gray-800/50 rounded">
                        <div className="flex-1">
                          <div className="text-white">{doc.documentType}</div>
                          <div className="text-gray-400 text-xs">{doc.fileName} ({(doc.fileSize / 1024 / 1024).toFixed(2)} MB)</div>
                          <div className="text-xs mt-1">
                            <span className={`inline-flex px-2 py-0.5 rounded-full ${
                              doc.status === 'VERIFIED' ? 'bg-green-100 text-green-800' :
                              doc.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                              doc.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {doc.status === 'VERIFIED' ? 'Verifiziert' :
                               doc.status === 'PENDING' ? 'Ausstehend' :
                               doc.status === 'REJECTED' ? 'Abgelehnt' :
                               'In Prüfung'}
                            </span>
                          </div>
                        </div>
                        <a
                          href={`/api/verification/documents/${doc.id}/download`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-3 p-2 text-indigo-400 hover:text-indigo-300 transition-colors"
                          title="Dokument herunterladen"
                        >
                          <DocumentArrowDownIcon className="w-5 h-5" />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedRequest.documents?.length === 0 && (
                <div className="mb-4 p-4 bg-orange-900/20 border border-orange-700/50 rounded-lg">
                  <p className="text-orange-400 text-sm">
                    ⚠️ Noch keine Dokumente hochgeladen
                  </p>
                </div>
              )}

              {selectedRequest.status === 'PENDING' ? (
                <>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Entscheidung
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="status"
                          value="APPROVED"
                          checked={reviewForm.status === 'APPROVED'}
                          onChange={(e) => setReviewForm(prev => ({ ...prev, status: e.target.value as 'APPROVED' | 'REJECTED' }))}
                          className="mr-2 text-indigo-600"
                        />
                        <span className="text-white">Genehmigen</span>
                      </label>
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="status"
                          value="REJECTED"
                          checked={reviewForm.status === 'REJECTED'}
                          onChange={(e) => setReviewForm(prev => ({ ...prev, status: e.target.value as 'APPROVED' | 'REJECTED' }))}
                          className="mr-2 text-indigo-600"
                        />
                        <span className="text-white">Ablehnen</span>
                      </label>
                    </div>
                  </div>

                  {reviewForm.status === 'REJECTED' && (
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Ablehnungsgrund *
                      </label>
                      <textarea
                        value={reviewForm.rejectionReason}
                        onChange={(e) => setReviewForm(prev => ({ ...prev, rejectionReason: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        rows={3}
                        placeholder="Grund für die Ablehnung..."
                      />
                    </div>
                  )}

                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Notizen (optional)
                    </label>
                    <textarea
                      value={reviewForm.notes}
                      onChange={(e) => setReviewForm(prev => ({ ...prev, notes: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      rows={2}
                      placeholder="Interne Notizen..."
                    />
                  </div>

                  <div className="flex space-x-3">
                    <button
                      onClick={() => {
                        setSelectedRequest(null);
                        setReviewForm({ status: 'APPROVED', rejectionReason: '', notes: '' });
                      }}
                      className="flex-1 px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700/50 transition-colors"
                    >
                      Abbrechen
                    </button>
                    <button
                      onClick={handleReviewRequest}
                      disabled={actionLoading || (reviewForm.status === 'REJECTED' && !reviewForm.rejectionReason.trim())}
                      className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                    >
                      {actionLoading ? 'Wird bearbeitet...' : 'Entscheidung speichern'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex justify-end">
                  <button
                    onClick={() => {
                      setSelectedRequest(null);
                    }}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                  >
                    Schließen
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
