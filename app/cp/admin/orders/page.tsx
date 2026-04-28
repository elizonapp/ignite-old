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
    ExclamationTriangleIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Footer from "@/app/components/Footer";
import { useAdminOrders } from "@/lib/hooks/useAdminOrders";
import { LoadingState, ErrorState } from "../../components/LoadingStates";
import AdminOrderViewModal from "../../components/AdminOrderViewModal";

export default function OrdersManagement() {
    const [searchTerm, setSearchTerm] = useState("");
    const [filterStatus, setFilterStatus] = useState<string>("all");
    const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
    const [showOrderModal, setShowOrderModal] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    // Use the admin orders hook
    const { orders, loading, error, refetch, fulfillOrder, cancelOrder } = useAdminOrders();

    const filteredOrders = orders.filter(order => {
        const matchesSearch = 
            order.serviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            order.id.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesStatus = filterStatus === "all" || order.status === filterStatus;
        
        return matchesSearch && matchesStatus;
    });

    const statusColors = {
        PENDING: "bg-yellow-100 text-yellow-800",
        FULFILLED: "bg-green-100 text-green-800", 
        CANCELLED: "bg-red-100 text-red-800"
    };

    const statusIcons = {
        PENDING: <ClockIcon className="h-4 w-4 text-yellow-500" />,
        FULFILLED: <CheckCircleIcon className="h-4 w-4 text-green-500" />,
        CANCELLED: <ExclamationTriangleIcon className="h-4 w-4 text-red-500" />
    };

    const orderStats = {
        total: orders.length,
        pending: orders.filter(o => o.status === "PENDING").length,
        fulfilled: orders.filter(o => o.status === "FULFILLED").length,
        cancelled: orders.filter(o => o.status === "CANCELLED").length
    };

    // Show loading state
    if (loading) {
        return (
            <div className="bg-gray-900 min-h-screen">
                <CPNavbar />
                <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                    <div className="mx-auto max-w-7xl">
                        <LoadingState message="Aufträge werden geladen..." />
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
                                <span className="inline-block w-2 h-8 bg-gradient-to-b from-orange-400 to-orange-500 rounded-full"></span>
                                Auftragsverwaltung
                            </h1>
                            <p className="text-gray-400">Verwalten Sie Dedicated-Server-Bestellungen und deren Abwicklung</p>
                        </div>
                        <Link 
                            href="/cp/admin/dashboard"
                            className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                        >
                            ← Zurück zur Verwaltung
                        </Link>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-gray-100">{orderStats.total}</div>
                            <div className="text-sm text-gray-400">Gesamt Aufträge</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-yellow-400">{orderStats.pending}</div>
                            <div className="text-sm text-gray-400">Ausstehend</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-green-400">{orderStats.fulfilled}</div>
                            <div className="text-sm text-gray-400">Abgeschlossen</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-red-400">{orderStats.cancelled}</div>
                            <div className="text-sm text-gray-400">Storniert</div>
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="mb-6 flex flex-col sm:flex-row gap-4">
                        <div className="relative flex-1">
                            <MagnifyingGlassIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Aufträge nach Service-Name, Kunde oder ID suchen..."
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
                            <option value="FULFILLED">Abgeschlossen</option>
                            <option value="CANCELLED">Storniert</option>
                        </select>
                    </div>

                    {/* Orders Table */}
                    <DashboardFormat>
                        <div className="col-span-full">
                            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-700/50">
                                    <h2 className="text-xl font-semibold text-gray-100">
                                        Aufträge ({filteredOrders.length})
                                    </h2>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-700/30">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Auftrag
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
                                                    Betrag
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Erstellt
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Aktionen
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-700/50">
                                            {filteredOrders.map((order) => (
                                                <tr key={order.id} className="hover:bg-gray-700/20">
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div>
                                                            <div className="text-sm font-medium text-gray-100">
                                                                #{order.id.slice(0, 8)}
                                                            </div>
                                                            <div className="text-sm text-gray-400">
                                                                {order.orderType}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm text-gray-100">
                                                            {order.customerName}
                                                        </div>
                                                        <div className="text-sm text-gray-400">
                                                            {order.customerEmail}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm text-gray-100">
                                                            {order.serviceName}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex items-center gap-2">
                                                            {statusIcons[order.status as keyof typeof statusIcons]}
                                                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusColors[order.status as keyof typeof statusColors]}`}>
                                                                {order.status}
                                                            </span>
                                                        </div>
                                                        {order.fulfilledAt && (
                                                            <div className="text-xs text-gray-400 mt-1">
                                                                Abgeschlossen: {new Date(order.fulfilledAt).toLocaleDateString()}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-100">
                                                        €{(() => {
                                                            const amount = typeof order.amount === 'string' 
                                                                ? parseFloat(order.amount) 
                                                                : order.amount;
                                                            return isNaN(amount) ? '0.00' : amount.toFixed(2);
                                                        })()}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-100">
                                                        {new Date(order.createdAt).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                        <div className="flex space-x-2">
                                                            <button 
                                                                onClick={() => {
                                                                    setSelectedOrderId(order.id);
                                                                    setShowOrderModal(true);
                                                                }}
                                                                className="text-blue-400 hover:text-blue-300 p-1 rounded" 
                                                                title="Details anzeigen"
                                                            >
                                                                <EyeIcon className="h-4 w-4" />
                                                            </button>
                                                            
                                                            {order.status === "PENDING" && (
                                                                <>
                                                                    <button
                                                                        onClick={() => {
                                                                            setSelectedOrderId(order.id);
                                                                            setShowOrderModal(true);
                                                                        }}
                                                                        className="text-green-400 hover:text-green-300 p-1 rounded"
                                                                        title="Auftrag abwickeln"
                                                                    >
                                                                        <CheckCircleIcon className="h-4 w-4" />
                                                                    </button>
                                                                    <button
                                                                        onClick={async () => {
                                                                            if (confirm("Sind Sie sicher, dass Sie diesen Auftrag stornieren möchten?")) {
                                                                                setActionLoading(true);
                                                                                try {
                                                                                    await cancelOrder(order.id);
                                                                                    await refetch();
                                                                                } finally {
                                                                                    setActionLoading(false);
                                                                                }
                                                                            }
                                                                        }}
                                                                        disabled={actionLoading}
                                                                        className="text-red-400 hover:text-red-300 disabled:opacity-50 p-1 rounded"
                                                                        title="Auftrag stornieren"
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

                    {/* Order View/Fulfillment Modal */}
                    {showOrderModal && selectedOrderId && (
                        <AdminOrderViewModal
                            isOpen={showOrderModal}
                            onClose={() => {
                                setShowOrderModal(false);
                                setSelectedOrderId(null);
                            }}
                            orderId={selectedOrderId}
                            onOrderFulfilled={async () => {
                                await refetch(); // Refresh the orders list
                            }}
                        />
                    )}
                </div>
            </div>

            <Footer />
        </div>
    );
}