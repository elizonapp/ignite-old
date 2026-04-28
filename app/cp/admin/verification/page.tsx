'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  UserIcon, 
  DocumentTextIcon, 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon,
  EyeIcon,
  FunnelIcon
} from '@heroicons/react/24/outline';

interface VerificationUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  accountType: 'PERSONAL' | 'BUSINESS';
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'UNDER_REVIEW';
  verificationLimit: number;
  createdAt: string;
  verificationDocuments: VerificationDocument[];
  businessDetails?: BusinessDetails;
  _count: {
    verificationDocuments: number;
  };
}

interface VerificationDocument {
  id: string;
  documentType: string;
  fileName: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'UNDER_REVIEW';
  uploadedAt: string;
}

interface BusinessDetails {
  companyName: string;
  businessType: string;
}

interface VerificationStatistics {
  totalUsers: number;
  verifiedUsers: number;
  pendingVerifications: number;
  underReview: number;
  verificationRate: number;
  breakdown: Array<{
    accountType: string;
    verificationStatus: string;
    _count: { id: number };
  }>;
}

const STATUS_LABELS = {
  PENDING: { label: 'Ausstehend', color: 'text-yellow-600', bgColor: 'bg-yellow-100' },
  VERIFIED: { label: 'Verifiziert', color: 'text-green-600', bgColor: 'bg-green-100' },
  REJECTED: { label: 'Abgelehnt', color: 'text-red-600', bgColor: 'bg-red-100' },
  UNDER_REVIEW: { label: 'In Prüfung', color: 'text-blue-600', bgColor: 'bg-blue-100' }
};

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  ID_CARD: 'Ausweis',
  PASSPORT: 'Reisepass',
  BIRTH_CERTIFICATE: 'Geburtsurkunde',
  PARENT_ID_CARD: 'Elternausweis',
  REGISTRATION_CERTIFICATE: 'Meldebescheinigung',
  HANDELSREGISTER: 'Handelsregister',
  GEWERBEANMELDUNG: 'Gewerbeanmeldung',
  VEREINSREGISTER: 'Vereinsregister',
  FOUNDATION_PROTOCOL: 'Gründungsprotokoll',
  NOTARIAL_CERTIFICATE: 'Notarielle Beglaubigung',
  PARTNERSHIP_CONTRACT: 'Gesellschaftervertrag',
  AUTHORIZATION_LETTER: 'Vollmacht'
};

export default function AdminVerificationPage() {
  const [users, setUsers] = useState<VerificationUser[]>([]);
  const [statistics, setStatistics] = useState<VerificationStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    accountType: '',
    page: 1
  });

  const loadVerificationData = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.accountType) params.append('accountType', filters.accountType);
      params.append('page', filters.page.toString());
      params.append('limit', '20');

      const response = await fetch(`/api/admin/verification?${params}`);
      if (response.ok) {
        const data = await response.json();
        setUsers(data.users);
        setStatistics(data.statistics);
      } else {
        setError('Fehler beim Laden der Verifizierungsdaten');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Laden der Daten');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadVerificationData();
  }, [loadVerificationData]);

  const handleStatusFilter = (status: string) => {
    setFilters(prev => ({ ...prev, status, page: 1 }));
  };

  const handleAccountTypeFilter = (accountType: string) => {
    setFilters(prev => ({ ...prev, accountType, page: 1 }));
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

  if (loading && users.length === 0) {
    return (
      <div className="min-h-screen bg-gray-900 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Kontoverifizierung
          </h1>
          <p className="text-gray-400">
            Verwalten Sie die Verifizierung von Benutzerkonten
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
                <UserIcon className="h-8 w-8 text-blue-400" />
                <div className="ml-4">
                  <p className="text-sm text-gray-400">Gesamt Benutzer</p>
                  <p className="text-2xl font-bold text-white">{statistics.totalUsers}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
              <div className="flex items-center">
                <CheckCircleIcon className="h-8 w-8 text-green-400" />
                <div className="ml-4">
                  <p className="text-sm text-gray-400">Verifiziert</p>
                  <p className="text-2xl font-bold text-white">{statistics.verifiedUsers}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
              <div className="flex items-center">
                <ClockIcon className="h-8 w-8 text-yellow-400" />
                <div className="ml-4">
                  <p className="text-sm text-gray-400">Ausstehend</p>
                  <p className="text-2xl font-bold text-white">{statistics.pendingVerifications}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
              <div className="flex items-center">
                <DocumentTextIcon className="h-8 w-8 text-purple-400" />
                <div className="ml-4">
                  <p className="text-sm text-gray-400">Verifizierungsrate</p>
                  <p className="text-2xl font-bold text-white">{statistics.verificationRate.toFixed(1)}%</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50 mb-8">
          <div className="flex items-center space-x-4">
            <FunnelIcon className="h-5 w-5 text-gray-400" />
            <div className="flex space-x-4">
              <select
                value={filters.status}
                onChange={(e) => handleStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Alle Status</option>
                <option value="PENDING">Ausstehend</option>
                <option value="UNDER_REVIEW">In Prüfung</option>
                <option value="VERIFIED">Verifiziert</option>
                <option value="REJECTED">Abgelehnt</option>
              </select>
              
              <select
                value={filters.accountType}
                onChange={(e) => handleAccountTypeFilter(e.target.value)}
                className="px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Alle Kontotypen</option>
                <option value="PERSONAL">Privatkunden</option>
                <option value="BUSINESS">Unternehmen</option>
              </select>
            </div>
          </div>
        </div>

        {/* Users List */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl border border-gray-700/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-700">
              <thead className="bg-gray-700/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Benutzer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Kontotyp
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Dokumente
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Registriert
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Aktionen
                  </th>
                </tr>
              </thead>
              <tbody className="bg-gray-800/50 divide-y divide-gray-700">
                {users.map((user) => {
                  const statusInfo = STATUS_LABELS[user.verificationStatus];
                  
                  return (
                    <tr key={user.id} className="hover:bg-gray-700/30">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-white">
                            {user.firstName && user.lastName 
                              ? `${user.firstName} ${user.lastName}`
                              : user.email
                            }
                          </div>
                          <div className="text-sm text-gray-400">{user.email}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          user.accountType === 'BUSINESS' 
                            ? 'bg-blue-100 text-blue-800' 
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {user.accountType === 'BUSINESS' ? 'Unternehmen' : 'Privatkunde'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusInfo.bgColor} ${statusInfo.color}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        <div className="flex items-center space-x-2">
                          <DocumentTextIcon className="h-4 w-4" />
                          <span>{user._count.verificationDocuments}</span>
                        </div>
                        {user.businessDetails && (
                          <div className="text-xs text-gray-400 mt-1">
                            {user.businessDetails.companyName}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => window.location.href = `/cp/admin/verification/${user.id}`}
                          className="text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
                        >
                          <EyeIcon className="h-4 w-4" />
                          <span>Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          {users.length === 0 && (
            <div className="text-center py-12">
              <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-400">Keine Benutzer gefunden</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
