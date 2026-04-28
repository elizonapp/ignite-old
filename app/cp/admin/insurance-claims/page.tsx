"use client";

import { useState, useEffect } from "react";
import CPNavbar from "../../components/CPNavbar";
import DashboardFormat from "../../components/main/DashboardFormat";
import { 
  ShieldExclamationIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  DocumentTextIcon,
  EyeIcon,
  PencilIcon
} from "@heroicons/react/24/outline";
import Footer from "@/app/components/Footer";
import { useApi } from "@/lib/hooks";
import { adminApiClient } from "@/lib/hooks/admin-api-client";
import InsuranceClaimModal from "../../components/InsuranceClaimModal";

interface InsuranceClaim {
  id: string;
  status: string;
  accountType: string;
  contactEmail: string;
  contactPhone: string;
  signature: string;
  additionalNotes: string;
  createdAt: string;
  user: {
    id: string;
    email: string;
    name: string;
    accountType: string;
  };
  reviewer?: {
    id: string;
    email: string;
    name: string;
  };
  reviewedAt?: string;
  rejectionReason?: string;
  notes?: string;
  [key: string]: any;
}

function InsuranceClaimsList() {
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedClaim, setSelectedClaim] = useState<InsuranceClaim | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { 
    data, 
    loading, 
    error,
    refetch
  } = useApi<{ claims: InsuranceClaim[], pagination: any }>(
    () => {
      const params = selectedStatus ? `?status=${selectedStatus}` : '';
      return adminApiClient.get(`/admin/insurance-claims${params}`);
    },
    [selectedStatus]
  );

  const claims = data?.claims || [];

  const statusConfig = {
    PENDING: { 
      label: 'Ausstehend', 
      icon: ClockIcon, 
      color: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' 
    },
    UNDER_REVIEW: { 
      label: 'In Prüfung', 
      icon: ShieldExclamationIcon, 
      color: 'bg-blue-500/10 text-blue-500 border-blue-500/20' 
    },
    APPROVED: { 
      label: 'Genehmigt', 
      icon: CheckCircleIcon, 
      color: 'bg-green-500/10 text-green-500 border-green-500/20' 
    },
    REJECTED: { 
      label: 'Abgelehnt', 
      icon: XCircleIcon, 
      color: 'bg-red-500/10 text-red-500 border-red-500/20' 
    },
    COMPLETED: { 
      label: 'Abgeschlossen', 
      icon: CheckCircleIcon, 
      color: 'bg-green-500/10 text-green-500 border-green-500/20' 
    }
  };

  const handleViewClaim = (claim: InsuranceClaim) => {
    setSelectedClaim(claim);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedClaim(null);
    refetch();
  };

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white">Versicherungsmeldungen</h1>
            <p className="text-gray-400 mt-2">Verwalten Sie Versicherungsschäden und Schadensmeldungen</p>
          </div>
          <div className="flex gap-2">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Alle Status</option>
              <option value="PENDING">Ausstehend</option>
              <option value="UNDER_REVIEW">In Prüfung</option>
              <option value="APPROVED">Genehmigt</option>
              <option value="REJECTED">Abgelehnt</option>
              <option value="COMPLETED">Abgeschlossen</option>
            </select>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(statusConfig).map(([status, config]) => {
            const count = claims.filter(c => c.status === status).length;
            const Icon = config.icon;
            return (
              <div key={status} className={`${config.color} border rounded-2xl p-6`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium opacity-75">{config.label}</p>
                    <p className="text-3xl font-bold mt-1">{count}</p>
                  </div>
                  <Icon className="w-10 h-10 opacity-50" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Claims List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
          </div>
        ) : error ? (
          <div className="bg-red-900/20 border border-red-700/50 rounded-2xl p-6">
            <p className="text-red-400">Fehler beim Laden der Meldungen: {error}</p>
          </div>
        ) : claims.length === 0 ? (
          <div className="bg-gray-700/50 border border-gray-600 rounded-2xl p-12 text-center">
            <DocumentTextIcon className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">Keine Versicherungsmeldungen gefunden</p>
          </div>
        ) : (
          <div className="bg-gray-700/50 border border-gray-600 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead className="bg-gray-800 border-b border-gray-600">
                  <tr>
                    <th className="px-3 md:px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Benutzer</th>
                    <th className="px-3 md:px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider hidden md:table-cell">Konto-Typ</th>
                    <th className="px-3 md:px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider hidden lg:table-cell">Kontakt</th>
                    <th className="px-3 md:px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Status</th>
                    <th className="px-3 md:px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider hidden md:table-cell">Erstellt</th>
                    <th className="px-3 md:px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Aktionen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-600">
                  {claims.map((claim) => {
                    const statusInfo = statusConfig[claim.status as keyof typeof statusConfig];
                    const Icon = statusInfo?.icon || ClockIcon;
                    return (
                      <tr key={claim.id} className="hover:bg-gray-700/30 transition-colors">
                        <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-white">{claim.user.name}</div>
                            <div className="text-sm text-gray-400 hidden md:block">{claim.user.email}</div>
                          </div>
                        </td>
                        <td className="px-3 md:px-6 py-4 whitespace-nowrap hidden md:table-cell">
                          <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-600 text-gray-200">
                            {claim.accountType === 'BUSINESS' ? 'Unternehmen' : 'Privat'}
                          </span>
                        </td>
                        <td className="px-3 md:px-6 py-4 whitespace-nowrap hidden lg:table-cell">
                          <div className="text-sm text-gray-300">{claim.contactEmail}</div>
                          {claim.contactPhone && (
                            <div className="text-sm text-gray-400">{claim.contactPhone}</div>
                          )}
                        </td>
                        <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-full border ${statusInfo?.color || 'bg-gray-600 text-gray-200'}`}>
                            <Icon className="w-3 h-3" />
                            <span className="hidden sm:inline">{statusInfo?.label || claim.status}</span>
                          </span>
                        </td>
                        <td className="px-3 md:px-6 py-4 whitespace-nowrap text-sm text-gray-300 hidden md:table-cell">
                          {new Date(claim.createdAt).toLocaleDateString('de-DE', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                        <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => handleViewClaim(claim)}
                            className="text-indigo-400 hover:text-indigo-300 transition-colors"
                          >
                            <EyeIcon className="w-5 h-5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && selectedClaim && (
        <InsuranceClaimModal
          claim={selectedClaim}
          onClose={handleCloseModal}
        />
      )}
    </>
  );
}

export default function InsuranceClaimsPage() {
  return (
    <div className="bg-gray-900 min-h-screen">
        <CPNavbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <InsuranceClaimsList />
        </div>
      <Footer />
    </div>
  );
}
