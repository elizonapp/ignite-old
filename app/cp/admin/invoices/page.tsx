"use client";

import { useState } from "react";
import CPNavbar from "../../components/CPNavbar";
import DashboardFormat from "../../components/main/DashboardFormat";
import { 
    MagnifyingGlassIcon,
    DocumentTextIcon,
    ArrowLeftIcon,
    EyeIcon,
    ArrowDownTrayIcon,
    ExclamationTriangleIcon,
    PlusIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Footer from "@/app/components/Footer";
import { useApi } from "@/lib/hooks";
import { apiClient, Invoice } from "@/lib/api-client";
import CreateInvoiceModal from "../../components/CreateInvoiceModal";
import { adminApiClient } from "@/lib/hooks/admin-api-client";

function InvoiceStatsBoxes({ invoices }: { invoices: Invoice[] }) {
    const invoiceStats = {
        total: invoices.length,
        paid: invoices.filter(i => i.status === 'PAID').length,
        pending: invoices.filter(i => i.status === 'UNPAID').length,
        overdue: invoices.filter(i => i.status === 'OVERDUE').length,
        cancelled: invoices.filter(i => i.status === 'CANCELLED').length,
        totalRevenue: invoices.filter(i => i.status === 'PAID').reduce((sum, i) => sum + i.amount, 0)
    };

    return (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                <div className="text-2xl font-bold text-gray-100">{invoiceStats.total}</div>
                <div className="text-sm text-gray-400">Gesamt</div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                <div className="text-2xl font-bold text-green-400">{invoiceStats.paid}</div>
                <div className="text-sm text-gray-400">Bezahlt</div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                <div className="text-2xl font-bold text-blue-400">{invoiceStats.pending}</div>
                <div className="text-sm text-gray-400">Ausstehend</div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                <div className="text-2xl font-bold text-red-400">{invoiceStats.overdue}</div>
                <div className="text-sm text-gray-400">Überfällig</div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                <div className="text-2xl font-bold text-gray-400">{invoiceStats.cancelled}</div>
                <div className="text-sm text-gray-400">Storniert</div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                <div className="text-2xl font-bold text-green-400">€{invoiceStats.totalRevenue}</div>
                <div className="text-sm text-gray-400">Einnahmen</div>
            </div>
        </div>
    );
}

export default function InvoiceManagement() {
    const [searchTerm, setSearchTerm] = useState("");
    const [filterStatus, setFilterStatus] = useState<string>("all");
    const [showCreateModal, setShowCreateModal] = useState(false);

    // Use admin API to get all invoices
    const { 
        data: invoiceData, 
        loading, 
        error, 
        refetch
    } = useApi<{ invoices: any[] }>(
        () => adminApiClient.getAdminInvoices()
    );

    const invoices = invoiceData?.invoices || [];

    const filteredInvoices = invoices.filter(invoice => {
        const userName = invoice.user?.firstName && invoice.user?.lastName 
            ? `${invoice.user.firstName} ${invoice.user.lastName}`
            : invoice.user?.username || invoice.user?.email || '';
        
        const matchesSearch = !searchTerm || 
            invoice.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
            invoice.userId.toLowerCase().includes(searchTerm.toLowerCase()) ||
            invoice.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
            userName.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesStatus = filterStatus === "all" || invoice.status === filterStatus;
        
        return matchesSearch && matchesStatus;
    });

    const handleInvoiceCreated = (newInvoice: any) => {
        refetch(); // Refresh the invoice list
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'PAID':
                return <div className="w-2 h-2 bg-green-500 rounded-full"></div>;
            case 'UNPAID':
                return <div className="w-2 h-2 bg-blue-500 rounded-full"></div>;
            case 'OVERDUE':
                return <div className="w-2 h-2 bg-red-500 rounded-full"></div>;
            case 'CANCELLED':
                return <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>;
            default:
                return <div className="w-2 h-2 bg-gray-500 rounded-full"></div>;
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'PAID':
                return 'bg-green-100 text-green-800';
            case 'UNPAID':
                return 'bg-blue-100 text-blue-800';
            case 'OVERDUE':
                return 'bg-red-100 text-red-800';
            case 'CANCELLED':
                return 'bg-yellow-100 text-yellow-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const handleDownloadPdf = async (invoiceId: string) => {
        try {
            const response = await apiClient.getInvoicePdf(invoiceId);
            if (response.data) {
                const url = window.URL.createObjectURL(response.data);
                const link = document.createElement('a');
                link.href = url;
                link.download = `invoice-${invoiceId}.pdf`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.URL.revokeObjectURL(url);
            }
        } catch (error) {
            console.error('Download Fehler: ' + error);
        }
    };

    if (error) {
        return (
            <div className="bg-gray-900 min-h-screen">
                <CPNavbar />
                <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                    <div className="mx-auto max-w-7xl">
                        <div className="bg-red-900/20 border border-red-700/50 rounded-2xl p-6">
                            <div className="flex items-start gap-4">
                                <ExclamationTriangleIcon className="w-6 h-6 text-red-400 flex-shrink-0 mt-1" />
                                <div className="flex-1">
                                    <h3 className="text-lg font-semibold text-red-400 mb-2">
                                        Fehler beim Laden der Rechnungen
                                    </h3>
                                    <p className="text-gray-300 mb-4">
                                        {error}
                                    </p>
                                    <button
                                        onClick={refetch}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
                                    >
                                        Erneut versuchen
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <Footer />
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
                                <span className="inline-block w-2 h-8 bg-gradient-to-b from-yellow-400 to-yellow-500 rounded-full"></span>
                                Rechnungsverwaltung
                            </h1>
                            <p className="text-gray-400">Verwalten und verfolgen Sie alle Rechnungen</p>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowCreateModal(true)}
                                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                            >
                                <PlusIcon className="w-4 h-4" />
                                Rechnung erstellen
                            </button>
                            <Link 
                                href="/cp/admin/dashboard"
                                className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                            >
                                <ArrowLeftIcon className="w-4 h-4" />
                                Zurück zum Admin
                            </Link>
                        </div>
                    </div>

                    {/* Stats Cards */}
                    <div>
                        <InvoiceStatsBoxes invoices={invoices} />
                    </div>

                    {/* Filters */}
                    <div className="mb-6 flex flex-col sm:flex-row gap-4">
                        <div className="relative flex-1">
                            <MagnifyingGlassIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Suchen Sie nach Rechnungen nach Nummer, Kunden oder E-Mail..."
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
                            <option value="paid">Bezahlt</option>
                            <option value="unpaid">Ausstehend</option>
                            <option value="overdue">Überfällig</option>
                            <option value="cancelled">Storniert</option>
                        </select>
                    </div>

                    {/* Invoices Table */}
                    <DashboardFormat>
                        <div className="col-span-full">
                            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-700/50">
                                            <tr>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Rechnung
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Kunde
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Betrag
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Status
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Fälligkeitsdatum
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Aktionen
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-700/50">
                                            {filteredInvoices.length === 0 ? (
                                                <tr>
                                                    <td colSpan={6} className="px-6 py-8 text-center text-gray-400">
                                                        Keine Rechnungen gefunden
                                                    </td>
                                                </tr>
                                            ) : (
                                                filteredInvoices.map((invoice) => (
                                                    <tr key={invoice.id} className="hover:bg-gray-700/30">
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="flex items-center">
                                                                <DocumentTextIcon className="w-5 h-5 text-gray-400 mr-3" />
                                                                <div>
                                                                    <div className="text-sm font-medium text-gray-100">
                                                                        #{invoice.number}
                                                                    </div>
                                                                    <div className="text-sm text-gray-400">
                                                                        {new Date(invoice.createdAt).toLocaleDateString()}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div>
                                                                <div className="text-sm font-medium text-gray-100">
                                                                    {invoice.user?.firstName && invoice.user?.lastName 
                                                                        ? `${invoice.user.firstName} ${invoice.user.lastName}`
                                                                        : invoice.user?.username || invoice.user?.email || 'Unbekannter Kunde'}
                                                                </div>
                                                                <div className="text-sm text-gray-400">
                                                                    {invoice.user?.email || `ID: ${invoice.userId}`}
                                                                </div>
                                                                <div className="text-xs text-gray-500 mt-1">
                                                                    {invoice.description}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="text-sm font-medium text-gray-100">
                                                                €{invoice.amount.toFixed(2)}
                                                            </div>
                                                            <div className="text-sm text-gray-400">
                                                                EUR
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="flex items-center gap-2">
                                                                {getStatusIcon(invoice.status)}
                                                                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(invoice.status)}`}>
                                                                    {invoice.status}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                                                            {new Date(invoice.dueDate).toLocaleDateString()}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                            <div className="flex items-center gap-2">
                                                                <Link
                                                                    href={`/cp/invoices/view/${invoice.id}`}
                                                                    className="text-blue-400 hover:text-blue-300 p-1 rounded"
                                                                    title="Rechnung anzeigen"
                                                                >
                                                                    <EyeIcon className="h-4 w-4" />
                                                                </Link>
                                                                <button
                                                                    onClick={() => handleDownloadPdf(invoice.id)}
                                                                    className="text-green-400 hover:text-green-300 p-1 rounded"
                                                                    title="PDF herunterladen"
                                                                >
                                                                    <ArrowDownTrayIcon className="h-4 w-4" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </DashboardFormat>
                </div>
            </div>
            
            {/* Create Invoice Modal */}
            <CreateInvoiceModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                onSuccess={handleInvoiceCreated}
            />
            
            <Footer />
        </div>
    );
}
