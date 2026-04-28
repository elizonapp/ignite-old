"use client"

import React, { useEffect, useState } from "react";
import CPLayout from '@/app/cp/components/layout/CPLayout';
import Card from '@/app/cp/components/ui/Card';
import { useUser } from "@/lib/hooks";
import { LoadingState } from "../../components/LoadingStates";
import { 
  CurrencyEuroIcon,
  CalendarIcon,
  DocumentTextIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardDocumentIcon,
  CheckIcon
} from '@heroicons/react/24/outline';
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation';
import Link from 'next/link';

interface Transaction {
    id: string;
    type: string;
    amount: number;
    description: string;
    status: string;
    createdAt: string;
    reference?: string | null;
}

interface PaginationInfo {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    limit: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

interface TransactionsResponse {
    transactions: Transaction[];
    pagination: PaginationInfo;
}

const PAGE_SIZE_OPTIONS = [5, 10, 15, 25, 50, 100, 0]; // 0 = Alle
const PAGE_SIZE_LABELS = ['5', '10', '15', '25', '50', '100', 'Alle'];

export default function TransactionHistoryPage() {
    const { user, loading } = useUser();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [pagination, setPagination] = useState<PaginationInfo | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [copiedRef, setCopiedRef] = useState<string | null>(null);

    const fetchTransactions = async (page: number, limit: number) => {
        try {
            setIsLoading(true);
            const params = new URLSearchParams({
                page: page.toString(),
                limit: limit === 0 ? '1000' : limit.toString() // 0 = Alle (max 1000)
            });
            
            const response = await fetch(`/api/account/transactions?${params}`, {
                credentials: 'include'
            });
            
            if (response.ok) {
                const data: TransactionsResponse = await response.json();
                setTransactions(data.transactions || []);
                setPagination(data.pagination);
            } else {
                console.error('Fehler beim Laden der Transaktionen');
            }
        } catch (error) {
            console.error('Fehler beim Laden der Transaktionen:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (!loading) {
            fetchTransactions(currentPage, pageSize);
        }
    }, [loading, currentPage, pageSize]);

    const handlePageChange = (newPage: number) => {
        if (pagination && newPage >= 1 && newPage <= pagination.totalPages) {
            setCurrentPage(newPage);
        }
    };

    const handlePageSizeChange = (newPageSize: number) => {
        setPageSize(newPageSize);
        setCurrentPage(1); // Reset to first page when changing page size
    };

    const copyToClipboard = async (text: string, refId: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedRef(refId);
            setTimeout(() => setCopiedRef(null), 2000);
        } catch (error) {
            console.error('Fehler beim Kopieren:', error);
        }
    };

    const truncateReference = (ref: string) => {
        if (ref.length <= 7) return ref;
        return `${ref.substring(0, 7)}...`;
    };

    const truncateDescription = (description: string) => {
        const halfLength = Math.floor(description.length / 2);
        if (description.length <= halfLength) return description;
        return `${description.substring(0, halfLength)}...`;
    };

    const formatDate = (dateString: string) => {
        try {
            return new Date(dateString).toLocaleDateString('de-DE');
        } catch {
            return 'Unbekannt';
        }
    };

    const formatAmount = (amount: number, type: string) => {
        const formatted = `€${Math.abs(amount).toFixed(2)}`;
        // DEPOSIT, PAYMENT und REFUND sind Eingänge (positiv)
        // WITHDRAWAL ist Ausgang (negativ)
        const isNegative = type === 'WITHDRAWAL';
        return isNegative ? `-${formatted}` : `+${formatted}`;
    };

    const getAmountColor = (type: string) => {
        switch (type) {
            case 'DEPOSIT':
            case 'PAYMENT':  // Guthaben-Aufladungen werden als PAYMENT gespeichert
            case 'REFUND':
                return 'text-green-400';
            case 'WITHDRAWAL':
                return 'text-red-400';
            default:
                return 'text-gray-300';
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'COMPLETED':
                return 'text-green-400';
            case 'PENDING':
                return 'text-yellow-400';
            case 'FAILED':
            case 'CANCELLED':
                return 'text-red-400';
            default:
                return 'text-gray-300';
        }
    };

    const translateStatus = (status: string) => {
        switch (status) {
            case 'COMPLETED':
                return 'Abgeschlossen';
            case 'PENDING':
                return 'Ausstehend';
            case 'FAILED':
                return 'Fehlgeschlagen';
            case 'CANCELLED':
                return 'Storniert';
            default:
                return status;
        }
    };

    const sidebarItems = GeneralNavigation();
    const quickActions = GeneralQuickActions();

    if (loading || isLoading) {
        return (
            <CPLayout
                title="Transaktionsverlauf"
                description="Übersicht über alle Ihre Transaktionen"
                sidebarItems={sidebarItems}
                quickActions={quickActions}
            >
                <div className="flex justify-center items-center py-12">
                    <LoadingState message="Transaktionsverlauf wird geladen..." />
                </div>
            </CPLayout>
        );
    }

    return (
        <CPLayout
            title="Transaktionsverlauf"
            description="Übersicht über alle Ihre Transaktionen und Zahlungen"
            sidebarItems={sidebarItems}
            quickActions={quickActions}
        >
            <div className="space-y-8">
                <Card>
                    {/* Page Size Selector */}
                    <div className="flex items-center justify-end mb-6">
                        <label className="text-sm text-gray-400">Einträge pro Seite:</label>
                        <select
                            value={pageSize}
                            onChange={(e) => handlePageSizeChange(parseInt(e.target.value))}
                            className="ml-2 bg-gray-800 border border-gray-600 text-gray-200 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                            {PAGE_SIZE_OPTIONS.map((size, index) => (
                                <option key={size} value={size}>
                                    {PAGE_SIZE_LABELS[index]}
                                </option>
                            ))}
                        </select>
                    </div>
                    
                    <div className="overflow-x-auto">
                        {transactions.length === 0 ? (
                            <div className="text-center py-12">
                                <DocumentTextIcon className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                                <p className="text-gray-400 text-lg">Keine Transaktionen vorhanden</p>
                                <p className="text-gray-500 text-sm mt-2">Ihre Transaktionen werden hier angezeigt, sobald Sie welche haben.</p>
                            </div>
                        ) : (
                            <>
                                <table className="w-full text-left border-separate border-spacing-y-2 min-w-[500px]">
                                    <thead>
                                        <tr>
                                            <th className="text-indigo-500 font-semibold text-xs uppercase pb-3 border-b border-gray-700 pl-2 sm:pl-4">Datum</th>
                                            <th className="text-indigo-500 font-semibold text-xs uppercase pb-3 border-b border-gray-700 pl-2 sm:pl-4">Beschreibung</th>
                                            <th className="text-indigo-500 font-semibold text-xs uppercase pb-3 border-b border-gray-700 pl-2 sm:pl-4">Betrag</th>
                                            <th className="text-indigo-500 font-semibold text-xs uppercase pb-3 border-b border-gray-700 pl-2 sm:pl-4">Status</th>
                                            <th className="text-indigo-500 font-semibold text-xs uppercase pb-3 border-b border-gray-700 pl-2 sm:pl-4">Referenz</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {transactions.map((transaction) => (
                                            <tr key={transaction.id} className="bg-gray-800 hover:bg-gray-700 transition shadow-sm">
                                                <td className="py-2 sm:py-3 px-2 sm:px-4 rounded-l-lg font-mono text-gray-200 text-xs sm:text-base">
                                                    {formatDate(transaction.createdAt)}
                                                </td>
                                                <td className="py-2 sm:py-3 px-2 sm:px-4 text-gray-300 text-xs sm:text-base" title={transaction.description}>
                                                    {truncateDescription(transaction.description)}
                                                </td>
                                                <td className={`py-2 sm:py-3 px-2 sm:px-4 font-bold text-xs sm:text-base ${getAmountColor(transaction.type)}`}>
                                                    {formatAmount(transaction.amount, transaction.type)}
                                                </td>
                                                <td className={`py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-base ${getStatusColor(transaction.status)}`}>
                                                    {translateStatus(transaction.status)}
                                                </td>
                                                <td className="py-2 sm:py-3 px-2 sm:px-4 rounded-r-lg text-xs sm:text-base text-gray-400">
                                                    {transaction.reference ? (
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono">
                                                                {truncateReference(transaction.reference)}
                                                            </span>
                                                            <button
                                                                onClick={() => copyToClipboard(transaction.reference!, transaction.id)}
                                                                className="p-1 hover:bg-gray-600 rounded transition-colors"
                                                                title="Referenz kopieren"
                                                            >
                                                                {copiedRef === transaction.id ? (
                                                                    <CheckIcon className="w-4 h-4 text-green-400" />
                                                                ) : (
                                                                    <ClipboardDocumentIcon className="w-4 h-4 text-gray-400" />
                                                                )}
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        '-'
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                {/* Show total count when "Alle" is selected */}
                                {pageSize === 0 && pagination && (
                                    <div className="mt-6 pt-4 border-t border-gray-700">
                                        <div className="text-sm text-gray-400 text-center">
                                            Alle {pagination.totalCount} Einträge werden angezeigt
                                        </div>
                                    </div>
                                )}

                                {/* Pagination Controls */}
                                {pagination && pagination.totalPages > 1 && pageSize !== 0 && (
                                    <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-700">
                                        <div className="text-sm text-gray-400">
                                            Zeige {((pagination.currentPage - 1) * pagination.limit) + 1} bis {Math.min(pagination.currentPage * pagination.limit, pagination.totalCount)} von {pagination.totalCount} Einträgen
                                        </div>
                                        
                                        <div className="flex items-center gap-2">
                                            {/* Previous Button */}
                                            <button
                                                onClick={() => handlePageChange(pagination.currentPage - 1)}
                                                disabled={!pagination.hasPrevPage}
                                                className={`flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                                                    pagination.hasPrevPage
                                                        ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                                                        : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                                                }`}
                                            >
                                                <ChevronLeftIcon className="w-4 h-4" />
                                                Zurück
                                            </button>

                                            {/* Page Numbers */}
                                            <div className="flex items-center gap-1">
                                                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                                                    let pageNum;
                                                    if (pagination.totalPages <= 5) {
                                                        pageNum = i + 1;
                                                    } else if (pagination.currentPage <= 3) {
                                                        pageNum = i + 1;
                                                    } else if (pagination.currentPage >= pagination.totalPages - 2) {
                                                        pageNum = pagination.totalPages - 4 + i;
                                                    } else {
                                                        pageNum = pagination.currentPage - 2 + i;
                                                    }

                                                    return (
                                                        <button
                                                            key={pageNum}
                                                            onClick={() => handlePageChange(pageNum)}
                                                            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                                                                pageNum === pagination.currentPage
                                                                    ? 'bg-indigo-600 text-white'
                                                                    : 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                                                            }`}
                                                        >
                                                            {pageNum}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            {/* Next Button */}
                                            <button
                                                onClick={() => handlePageChange(pagination.currentPage + 1)}
                                                disabled={!pagination.hasNextPage}
                                                className={`flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                                                    pagination.hasNextPage
                                                        ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                                                        : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                                                }`}
                                            >
                                                Weiter
                                                <ChevronRightIcon className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </Card>
            </div>
        </CPLayout>
    );
}