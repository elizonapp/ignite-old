"use client";

import { useState } from "react";
import CPNavbar from "../../components/CPNavbar";
import DashboardFormat from "../../components/main/DashboardFormat";
import { 
    MagnifyingGlassIcon,
    CheckCircleIcon,
    XMarkIcon,
    EyeIcon,
    ClockIcon,
    ExclamationTriangleIcon,
    TrashIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Footer from "@/app/components/Footer";
import { useAdminDeletionRequests } from "@/lib/hooks/useAdminDeletionRequests";
import { LoadingState, ErrorState } from "../../components/LoadingStates";
import AdminDeletionRequestModal from "../../components/AdminDeletionRequestModal";

export default function DeletionRequestsManagement() {
    const [searchTerm, setSearchTerm] = useState("");
    const [filterStatus, setFilterStatus] = useState<string>("all");
    const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    // Use the admin deletion requests hook
    const { requests, loading, error, refetch, approveRequest, rejectRequest } = useAdminDeletionRequests();

    const filteredRequests = requests.filter(request => {
        const matchesSearch = 
            request.serviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            request.id.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesStatus = filterStatus === "all" || request.status === filterStatus;
        
        return matchesSearch && matchesStatus;
    });

    const statusColors = {
        PENDING: "bg-yellow-100 text-yellow-800",
        APPROVED: "bg-blue-100 text-blue-800",
        REJECTED: "bg-red-100 text-red-800",
        COMPLETED: "bg-green-100 text-green-800"
    };

    const statusIcons = {
        PENDING: <ClockIcon className="h-4 w-4 text-yellow-500" />,
        APPROVED: <CheckCircleIcon className="h-4 w-4 text-blue-500" />,
        REJECTED: <XMarkIcon className="h-4 w-4 text-red-500" />,
        COMPLETED: <CheckCircleIcon className="h-4 w-4 text-green-500" />
    };

    const requestStats = {
        total: requests.length,
        pending: requests.filter(r => r.status === "PENDING").length,
        approved: requests.filter(r => r.status === "APPROVED").length,
        rejected: requests.filter(r => r.status === "REJECTED").length,
        completed: requests.filter(r => r.status === "COMPLETED").length
    };

    // Show loading state
    if (loading) {
        return (
            <div className="bg-gray-900 min-h-screen">
                <CPNavbar />
                <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                    <div className="mx-auto max-w-7xl">
                        <LoadingState message="Löschanfragen werden geladen..." />
                    </div>
                </div>
            </div>
        );
    }

    // Show error state
    if (error) {
        return (
            <div className="bg-gray-900 min-h-screen">
                <CPNavbar />
                <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                    <div className="mx-auto max-w-7xl">
                        <ErrorState 
                            error={error} 
                            onRetry={refetch}
                        />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gray-900 min-h-screen">
            <CPNavbar />
            <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                <div className="mx-auto max-w-7xl">
                    {/* Header */}
                    <div className="mb-8 flex justify-between items-center">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-100 mb-4 flex items-center gap-3">
                                <span className="inline-block w-2 h-8 bg-gradient-to-b from-red-400 to-red-500 rounded-full"></span>
                                Löschanfragen
                            </h1>
                            <p className="text-gray-400">Verwalten Sie Service-Löschanfragen und Datenlöschbestätigungen</p>
                        </div>
                        <Link 
                            href="/cp/admin/dashboard"
                            className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                        >
                            ← Zurück zum Admin
                        </Link>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-gray-100">{requestStats.total}</div>
                            <div className="text-sm text-gray-400">Total Löschanfragen</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-yellow-400">{requestStats.pending}</div>
                            <div className="text-sm text-gray-400">Ausstehend</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-blue-400">{requestStats.approved}</div>
                            <div className="text-sm text-gray-400">Genehmigt</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-red-400">{requestStats.rejected}</div>
                            <div className="text-sm text-gray-400">Abgelehnt</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-green-400">{requestStats.completed}</div>
                            <div className="text-sm text-gray-400">Abgeschlossen</div>
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="mb-6 flex flex-col sm:flex-row gap-4">
                        <div className="relative flex-1">
                            <MagnifyingGlassIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Suchen Sie nach Löschanfragen nach Service-Name, Kunden oder ID..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="all">Alle Status</option>
                            <option value="PENDING">Ausstehend</option>
                            <option value="APPROVED">Genehmigt</option>
                            <option value="REJECTED">Abgelehnt</option>
                            <option value="COMPLETED">Abgeschlossen</option>
                        </select>
                    </div>

                    {/* Deletion Requests Table */}
                    <DashboardFormat>
                        <div className="col-span-full">
                            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-700/50">
                                    <h2 className="text-xl font-semibold text-gray-100">
                                        Löschanfragen ({filteredRequests.length})
                                    </h2>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-700/30">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Löschanfrage
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Kunde
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Service
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Status
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Grund
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Angefragt
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Aktionen
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-700/50">
                                            {filteredRequests.map((request) => (
                                                <tr key={request.id} className="hover:bg-gray-700/20">
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div>
                                                            <div className="text-sm font-medium text-gray-100">
                                                                #{request.id.slice(0, 8)}
                                                            </div>
                                                            <div className="text-sm text-gray-400 flex items-center gap-1">
                                                                <TrashIcon className="h-3 w-3" />
                                                                Löschanfrage
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm text-gray-100">
                                                            {request.customerName}
                                                        </div>
                                                        <div className="text-sm text-gray-400">
                                                            {request.customerEmail}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm text-gray-100">
                                                            {request.serviceName}
                                                        </div>
                                                        <div className="text-sm text-gray-400">
                                                            {request.serviceType}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex items-center gap-2">
                                                            {statusIcons[request.status as keyof typeof statusIcons]}
                                                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusColors[request.status as keyof typeof statusColors]}`}>
                                                                {request.status}
                                                            </span>
                                                        </div>
                                                        {request.processedAt && (
                                                            <div className="text-xs text-gray-400 mt-1">
                                                                Verarbeitet: {new Date(request.processedAt).toLocaleDateString()}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="text-sm text-gray-100 max-w-xs truncate">
                                                            {request.reason || "Kein Grund angegeben"}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-100">
                                                        {new Date(request.requestedAt).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                        <div className="flex space-x-2">
                                                            <button 
                                                                onClick={() => {
                                                                    setSelectedRequestId(request.id);
                                                                    setShowRequestModal(true);
                                                                }}
                                                                className="text-blue-400 hover:text-blue-300 p-1 rounded" 
                                                                title="Details anzeigen"
                                                            >
                                                                <EyeIcon className="h-4 w-4" />
                                                            </button>
                                                            
                                                            {request.status === "PENDING" && (
                                                                <>
                                                                    <button
                                                                        onClick={async () => {
                                                                            if (confirm("Sind Sie sicher, dass Sie diese Löschanfrage genehmigen möchten? Dies markiert den Service zur Löschung und benachrichtigt den Kunden, dass die Datenlöschung fortgesetzt werden kann.")) {
                                                                                setActionLoading(true);
                                                                                try {
                                                                                    await approveRequest(request.id);
                                                                                    await refetch();
                                                                                } finally {
                                                                                    setActionLoading(false);
                                                                                }
                                                                            }
                                                                        }}
                                                                        disabled={actionLoading}
                                                                        className="text-green-400 hover:text-green-300 disabled:opacity-50 p-1 rounded"
                                                                        title="Anfrage genehmigen"
                                                                    >
                                                                        <CheckCircleIcon className="h-4 w-4" />
                                                                    </button>
                                                                    <button
                                                                        onClick={async () => {
                                                                            if (confirm("Sind Sie sicher, dass Sie diese Löschanfrage ablehnen möchten?")) {
                                                                                setActionLoading(true);
                                                                                try {
                                                                                    await rejectRequest(request.id);
                                                                                    await refetch();
                                                                                } finally {
                                                                                    setActionLoading(false);
                                                                                }
                                                                            }
                                                                        }}
                                                                        disabled={actionLoading}
                                                                        className="text-red-400 hover:text-red-300 disabled:opacity-50 p-1 rounded"
                                                                        title="Anfrage ablehnen"
                                                                    >
                                                                        <XMarkIcon className="h-4 w-4" />
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </DashboardFormat>

                    {/* Deletion Request Modal */}
                    {showRequestModal && selectedRequestId && (
                        <AdminDeletionRequestModal
                            isOpen={showRequestModal}
                            onClose={() => {
                                setShowRequestModal(false);
                                setSelectedRequestId(null);
                            }}
                            requestId={selectedRequestId}
                            onRequestProcessed={() => {
                                refetch(); // Refresh the requests list
                            }}
                        />
                    )}
                </div>
            </div>

            <Footer />
        </div>
    );
}