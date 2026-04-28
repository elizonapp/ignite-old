'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  UserIcon, 
  DocumentTextIcon, 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon,
  BuildingOfficeIcon,
  ArrowLeftIcon
} from '@heroicons/react/24/outline';

interface VerificationUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  accountType: 'PERSONAL' | 'BUSINESS';
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'UNDER_REVIEW';
  verificationLimit: number;
  balance: number;
  createdAt: string;
  verificationDocuments: VerificationDocument[];
  businessDetails?: BusinessDetails;
  addresses: Address[];
}

interface VerificationDocument {
  id: string;
  documentType: string;
  fileName: string;
  fileSize: number;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'UNDER_REVIEW';
  uploadedAt: string;
  verifiedAt?: string;
  rejectionReason?: string;
}

interface BusinessDetails {
  companyName: string;
  taxNumber?: string;
  vatNumber?: string;
  businessType: string;
  isRegisteredBusiness: boolean;
  isRegisteredVerein: boolean;
  isSociety: boolean;
  isAuthorizedPerson: boolean;
  hasHandelsregister: boolean;
  hasGewerbeanmeldung: boolean;
}

interface Address {
  id: string;
  firstName: string;
  lastName: string;
  company?: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

const STATUS_LABELS = {
  PENDING: { label: 'Ausstehend', color: 'text-yellow-600', bgColor: 'bg-yellow-100' },
  VERIFIED: { label: 'Verifiziert', color: 'text-green-600', bgColor: 'bg-green-100' },
  REJECTED: { label: 'Abgelehnt', color: 'text-red-600', bgColor: 'bg-red-100' },
  UNDER_REVIEW: { label: 'In Prüfung', color: 'text-blue-600', bgColor: 'bg-blue-100' }
};

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  ID_CARD: 'Ausweis/Reisepass',
  PASSPORT: 'Reisepass',
  BIRTH_CERTIFICATE: 'Geburtsurkunde',
  PARENT_ID_CARD: 'Ausweis eines Elternteils',
  REGISTRATION_CERTIFICATE: 'Meldebescheinigung',
  HANDELSREGISTER: 'Handelsregisterauszug',
  GEWERBEANMELDUNG: 'Gewerbeanmeldung',
  VEREINSREGISTER: 'Vereinsregisterauszug',
  FOUNDATION_PROTOCOL: 'Gründungsprotokoll',
  NOTARIAL_CERTIFICATE: 'Notarielle Beglaubigung',
  PARTNERSHIP_CONTRACT: 'Gesellschaftervertrag',
  AUTHORIZATION_LETTER: 'Vollmacht'
};

export default function UserVerificationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.userId as string;
  
  const [user, setUser] = useState<VerificationUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const loadUserDetails = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/admin/verification/${userId}`);
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else {
        setError('Fehler beim Laden der Benutzerdetails');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Laden der Daten');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadUserDetails();
  }, [loadUserDetails]);

  const handleStatusUpdate = async (status: 'VERIFIED' | 'REJECTED' | 'UNDER_REVIEW') => {
    try {
      setActionLoading(true);
      const response = await fetch(`/api/admin/verification/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status,
          reason: status === 'REJECTED' ? rejectionReason : undefined
        }),
      });

      if (response.ok) {
        await loadUserDetails();
        setRejectionReason('');
      } else {
        const data = await response.json();
        setError(data.error || 'Fehler beim Aktualisieren des Status');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Aktualisieren des Status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDocumentVerification = async (documentId: string, status: 'VERIFIED' | 'REJECTED') => {
    try {
      setActionLoading(true);
      const response = await fetch(`/api/admin/verification/documents/${documentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status,
          rejectionReason: status === 'REJECTED' ? rejectionReason : undefined
        }),
      });

      if (response.ok) {
        await loadUserDetails();
        setSelectedDocument(null);
        setRejectionReason('');
      } else {
        const data = await response.json();
        setError(data.error || 'Fehler beim Aktualisieren des Dokuments');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Aktualisieren des Dokuments');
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

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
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

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-900 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-gray-400">Benutzer nicht gefunden</p>
          </div>
        </div>
      </div>
    );
  }

  const statusInfo = STATUS_LABELS[user.verificationStatus];

  return (
    <div className="min-h-screen bg-gray-900 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="flex items-center text-gray-400 hover:text-white mb-4"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-2" />
            Zurück
          </button>
          
          <h1 className="text-3xl font-bold text-white mb-2">
            Verifizierungsdetails
          </h1>
          <p className="text-gray-400">
            {user.firstName && user.lastName 
              ? `${user.firstName} ${user.lastName}`
              : user.email
            }
          </p>
        </div>

        {error && (
          <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4 mb-6">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {/* User Information */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h2 className="text-xl font-semibold text-white mb-4">Benutzerinformationen</h2>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-gray-400">E-Mail:</span>
                  <span className="text-white ml-2">{user.email}</span>
                </div>
                <div>
                  <span className="text-gray-400">Kontotyp:</span>
                  <span className="text-white ml-2">
                    {user.accountType === 'BUSINESS' ? 'Geschäftskonto' : 'Privatkonto'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Verifizierungsstatus:</span>
                  <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusInfo.bgColor} ${statusInfo.color}`}>
                    {statusInfo.label}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Aktuelles Limit:</span>
                  <span className="text-white ml-2">€{user.verificationLimit}</span>
                </div>
                <div>
                  <span className="text-gray-400">Kontoguthaben:</span>
                  <span className="text-white ml-2">€{user.balance}</span>
                </div>
                <div>
                  <span className="text-gray-400">Registriert:</span>
                  <span className="text-white ml-2">{formatDate(user.createdAt)}</span>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-white mb-4">Aktionen</h2>
              <div className="space-y-3">
                <button
                  onClick={() => handleStatusUpdate('VERIFIED')}
                  disabled={actionLoading || user.verificationStatus === 'VERIFIED'}
                  className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
                >
                  {actionLoading ? 'Wird verarbeitet...' : 'Konto verifizieren'}
                </button>
                
                <button
                  onClick={() => handleStatusUpdate('UNDER_REVIEW')}
                  disabled={actionLoading || user.verificationStatus === 'UNDER_REVIEW'}
                  className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
                >
                  In Prüfung setzen
                </button>
                
                <button
                  onClick={() => handleStatusUpdate('REJECTED')}
                  disabled={actionLoading || user.verificationStatus === 'REJECTED'}
                  className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
                >
                  Ablehnen
                </button>
              </div>
              
              {user.verificationStatus === 'REJECTED' && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Ablehnungsgrund
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    rows={3}
                    placeholder="Grund für die Ablehnung..."
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Business Details */}
        {user.accountType === 'BUSINESS' && user.businessDetails && (
          <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50 mb-8">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
              <BuildingOfficeIcon className="h-6 w-6 mr-2" />
              Geschäftsdetails
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400">Firmenname:</span>
                <span className="text-white ml-2">{user.businessDetails.companyName}</span>
              </div>
              <div>
                <span className="text-gray-400">Geschäftstyp:</span>
                <span className="text-white ml-2">{user.businessDetails.businessType}</span>
              </div>
              {user.businessDetails.taxNumber && (
                <div>
                  <span className="text-gray-400">Steuernummer:</span>
                  <span className="text-white ml-2">{user.businessDetails.taxNumber}</span>
                </div>
              )}
              {user.businessDetails.vatNumber && (
                <div>
                  <span className="text-gray-400">Umsatzsteuer-ID:</span>
                  <span className="text-white ml-2">{user.businessDetails.vatNumber}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Documents */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
          <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
            <DocumentTextIcon className="h-6 w-6 mr-2" />
            Hochgeladene Dokumente
          </h2>

          {user.verificationDocuments.length === 0 ? (
            <div className="text-center py-8">
              <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-400">Keine Dokumente hochgeladen</p>
            </div>
          ) : (
            <div className="space-y-4">
              {user.verificationDocuments.map((document) => {
                const docStatusInfo = STATUS_LABELS[document.status];
                
                return (
                  <div key={document.id} className="bg-gray-700/50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <DocumentTextIcon className="h-8 w-8 text-gray-400" />
                        <div>
                          <h3 className="text-white font-medium">
                            {DOCUMENT_TYPE_LABELS[document.documentType] || document.documentType}
                          </h3>
                          <p className="text-sm text-gray-400">
                            {document.fileName} • {formatFileSize(document.fileSize)}
                          </p>
                          <p className="text-xs text-gray-500">
                            Hochgeladen am {formatDate(document.uploadedAt)}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${docStatusInfo.bgColor} ${docStatusInfo.color}`}>
                          {docStatusInfo.label}
                        </span>
                      </div>
                    </div>
                    
                    {document.rejectionReason && (
                      <div className="mb-3 p-3 bg-red-900/20 border border-red-700/50 rounded-lg">
                        <p className="text-red-400 text-sm">
                          <strong>Grund für Ablehnung:</strong> {document.rejectionReason}
                        </p>
                      </div>
                    )}
                    
                    {document.status === 'PENDING' && (
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleDocumentVerification(document.id, 'VERIFIED')}
                          disabled={actionLoading}
                          className="px-3 py-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm rounded transition-colors"
                        >
                          Verifizieren
                        </button>
                        <button
                          onClick={() => {
                            setSelectedDocument(document.id);
                            setRejectionReason('');
                          }}
                          disabled={actionLoading}
                          className="px-3 py-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm rounded transition-colors"
                        >
                          Ablehnen
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Document Rejection Modal */}
        {selectedDocument && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-white mb-4">Dokument ablehnen</h3>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Ablehnungsgrund
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  rows={4}
                  placeholder="Grund für die Ablehnung..."
                />
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setSelectedDocument(null);
                    setRejectionReason('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700/50 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  onClick={() => handleDocumentVerification(selectedDocument, 'REJECTED')}
                  disabled={!rejectionReason.trim() || actionLoading}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  Ablehnen
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
