"use client";

import Footer from "@/app/components/Footer";
import CPNavbar from "@/app/cp/components/CPNavbar";
import { useEffect, useState } from "react";
import { useUser } from "@/lib/hooks";
import Link from "next/link";
import { LoadingState, ErrorState } from "@/app/cp/components/LoadingStates";

interface Invoice {
    id: string;
    number: string;
    amount: number;
    status: 'UNPAID' | 'PAID' | 'OVERDUE' | 'CANCELLED';
    dueDate: string;
    paidAt?: string | null;
    description: string;
    items: string;
    createdAt: string;
    userId: string;
    sevdeskSynced?: boolean;
}

export default function ViewInvoicePage({ params }: { params: Promise<{ id: string }> }) {
    const { user, loading } = useUser();
    const [invoice, setInvoice] = useState<Invoice | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [invoiceId, setInvoiceId] = useState<string | null>(null);
    const [sevdeskSyncing, setSevdeskSyncing] = useState(false);
    const [sevdeskConfigured, setSevdeskConfigured] = useState(false);

    useEffect(() => {
        const getParams = async () => {
            const resolvedParams = await params;
            setInvoiceId(resolvedParams.id);
        };
        getParams();
    }, [params]);

    useEffect(() => {
        const fetchInvoice = async () => {
            if (!invoiceId) return;
            
            try {
                const response = await fetch(`/api/invoices/${invoiceId}`, {
                    credentials: 'include'
                });
                
                if (response.ok) {
                    const data = await response.json();
                    setInvoice(data.invoice);
                } else {
                    setError('Rechnung nicht gefunden');
                }
            } catch (error) {
                console.error('Fehler beim Laden der Rechnung:', error);
                setError('Fehler beim Laden der Rechnung');
            } finally {
                setIsLoading(false);
            }
        };

        const checkSevdeskStatus = async () => {
            if (!invoiceId) return;
            
            try {
                const response = await fetch(`/api/invoices/${invoiceId}/sevdesk`, {
                    credentials: 'include'
                });
                
                if (response.ok) {
                    const data = await response.json();
                    setSevdeskConfigured(data.configured);
                }
            } catch (error) {
                console.error('Fehler beim Überprüfen des SevDesk-Status:', error);
            }
        };

        if (!loading && invoiceId) {
            fetchInvoice();
            checkSevdeskStatus();
        }
    }, [loading, invoiceId]);

    const handleSevdeskSync = async () => {
        if (!invoiceId || sevdeskSyncing) return;
        
        setSevdeskSyncing(true);
        try {
            const response = await fetch(`/api/invoices/${invoiceId}/sevdesk`, {
                method: 'POST',
                credentials: 'include'
            });
            
            if (response.ok) {
                const data = await response.json();
                console.log('SevDesk-Synchronisation erfolgreich:', data);
                // Rechnungsdaten aktualisieren
                const invoiceResponse = await fetch(`/api/invoices/${invoiceId}`, {
                    credentials: 'include'
                });
                if (invoiceResponse.ok) {
                    const invoiceData = await invoiceResponse.json();
                    setInvoice(invoiceData.invoice);
                }
            } else {
                const errorData = await response.json();
                console.error('SevDesk-Synchronisation fehlgeschlagen:', errorData.error);
            }
        } catch (error) {
            console.error('SevDesk-Synchronisationsfehler:', error);
        } finally {
            setSevdeskSyncing(false);
        }
    };

    const formatDate = (dateString: string) => {
        try {
            return new Date(dateString).toLocaleDateString('de-DE');
        } catch {
            return 'Unbekannt';
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'PAID':
                return 'text-green-400 bg-green-900/20 border-green-700';
            case 'UNPAID':
                return 'text-yellow-400 bg-yellow-900/20 border-yellow-700';
            case 'OVERDUE':
                return 'text-red-400 bg-red-900/20 border-red-700';
            case 'CANCELLED':
                return 'text-gray-400 bg-gray-900/20 border-gray-700';
            default:
                return 'text-gray-400 bg-gray-900/20 border-gray-700';
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'PAID':
                return 'Bezahlt';
            case 'UNPAID':
                return 'Unbezahlt';
            case 'OVERDUE':
                return 'Überfällig';
            case 'CANCELLED':
                return 'Storniert';
            default:
                return status;
        }
    };

    if (loading || isLoading) {
        return (
            <div className="bg-gray-900 min-h-screen">
                <CPNavbar />
                <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                    <div className="mx-auto max-w-7xl">
                        <LoadingState message="Rechnung wird geladen..." />
                    </div>
                </div>
            </div>
        );
    }

    if (error || !invoice) {
        return (
            <div className="bg-gray-900 min-h-screen">
                <CPNavbar />
                <div className="pt-32 px-2 sm:px-4 lg:px-8 w-full pb-16 min-h-screen">
                    <div className="max-w-7xl mx-auto text-center">
                        <h1 className="text-4xl font-bold text-gray-100 mb-4">
                            Rechnung nicht gefunden
                        </h1>
                        <p className="text-gray-400 mb-8">{error}</p>
                        <Link 
                            href="/cp/invoices"
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                        >
                            Zurück zu Rechnungen
                        </Link>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }
    return (
        <div className="bg-gray-900 min-h-screen">
            <CPNavbar />
            <div className="pt-32 px-2 sm:px-4 lg:px-8 w-full pb-16 min-h-screen">
                <div className="flex flex-col lg:flex-row gap-8 mx-auto max-w-7xl w-full">
                    <div className="w-full lg:w-3/4 lg:pr-4">
                        <div className="mb-8">
                            <h1 className="text-4xl font-bold text-gray-100 mb-4 flex items-center gap-4">
                                <span className="inline-block w-2 h-12 bg-gradient-to-b from-indigo-400 to-purple-500 rounded-full"></span>
                                Rechnung {invoice.number}
                            </h1>
                            <p className="text-gray-300 text-lg">Rechnungsdetails und Zahlungsinformationen</p>
                        </div>

                        {/* Rechnungsdetails */}
                        <div className="bg-gray-800/50 rounded-2xl p-8 mb-6 border border-gray-700/40">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-200 mb-4">Rechnungsinformationen</h3>
                                    <div className="space-y-3">
                                        <div>
                                            <span className="text-gray-400">Rechnungsnummer:</span>
                                            <span className="text-gray-200 ml-2 font-mono">{invoice.number}</span>
                                        </div>
                                        <div>
                                            <span className="text-gray-400">Erstellt am:</span>
                                            <span className="text-gray-200 ml-2">{formatDate(invoice.createdAt)}</span>
                                        </div>
                                        <div>
                                            <span className="text-gray-400">Fällig am:</span>
                                            <span className="text-gray-200 ml-2">{formatDate(invoice.dueDate)}</span>
                                        </div>
                                        {invoice.paidAt && (
                                            <div>
                                                <span className="text-gray-400">Bezahlt am:</span>
                                                <span className="text-gray-200 ml-2">{formatDate(invoice.paidAt)}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-200 mb-4">Rechnungsbetrag</h3>
                                    <div className="space-y-3">
                                        <div>
                                            <span className="text-gray-400">Gesamtbetrag:</span>
                                            <span className="text-gray-200 ml-2 text-2xl font-bold">€{invoice.amount.toFixed(2)}</span>
                                        </div>
                                        <div>
                                            <span className="text-gray-400">Status:</span>
                                            <span className={`ml-2 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(invoice.status)}`}>
                                                {getStatusText(invoice.status)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="border-t border-gray-700 pt-6">
                                <h3 className="text-lg font-semibold text-gray-200 mb-4">Beschreibung</h3>
                                <p className="text-gray-300">{invoice.description}</p>
                            </div>

                            {/* SevDesk-Integrationsstatus */}
                            {sevdeskConfigured && (
                                <div className="border-t border-gray-700 pt-6">
                                    <h3 className="text-lg font-semibold text-gray-200 mb-4">SevDesk Integration</h3>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-2">
                                            {(invoice as any).sevdeskSynced ? (
                                                <>
                                                    <span className="w-3 h-3 bg-green-400 rounded-full"></span>
                                                    <span className="text-green-400">Mit SevDesk synchronisiert</span>
                                                </>
                                            ) : (
                                                <>
                                                    <span className="w-3 h-3 bg-yellow-400 rounded-full"></span>
                                                    <span className="text-yellow-400">Nicht synchronisiert</span>
                                                </>
                                            )}
                                        </div>
                                        {!(invoice as any).sevdeskSynced && (
                                            <button
                                                onClick={handleSevdeskSync}
                                                disabled={sevdeskSyncing}
                                                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                                            >
                                                {sevdeskSyncing ? 'Synchronisiere...' : 'Mit SevDesk synchronisieren'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="space-y-6">
                            {/* PDF-Viewer */}
                            <div className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/40">
                                <h3 className="text-lg font-semibold text-gray-200 mb-4">Rechnung als PDF</h3>
                                <iframe
                                    src={`/api/invoices/${invoiceId}/pdf`}
                                    title="Rechnung PDF"
                                    className="w-full h-[70vh] min-h-[400px] bg-white rounded-xl"
                                />
                            </div>

                            {/* Aktionen */}
                            <div className="bg-gray-800/50 rounded-2xl p-8 border border-gray-700/40">
                                <h2 className="text-xl font-semibold text-gray-200 mb-4">Aktionen</h2>
                                <div className="flex flex-wrap gap-4">
                                    <a 
                                        href={`/api/invoices/${invoiceId}/pdf`} 
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
                                    >
                                        PDF herunterladen
                                    </a>
                                    {invoice.status === 'UNPAID' && (
                                        <button className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-semibold transition-colors">
                                            Jetzt bezahlen
                                        </button>
                                    )}
                                    <Link 
                                        href="/cp/support"
                                        className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
                                    >
                                        Support kontaktieren
                                    </Link>
                                </div>
                            </div>

                            {/* Zahlungsinformationen */}
                            {invoice.status === 'UNPAID' && (
                                <div className="bg-yellow-900/20 border border-yellow-700/50 rounded-2xl p-8">
                                    <h2 className="text-xl font-semibold text-yellow-400 mb-4">Zahlungsinformationen</h2>
                                    <p className="text-gray-300 mb-4">
                                        Diese Rechnung ist noch nicht bezahlt. Sie können die Zahlung über Ihr Guthaben oder eine andere Zahlungsmethode vornehmen.
                                    </p>
                                    <div className="space-y-2 text-sm text-gray-400">
                                        <p>• Zahlung per Guthaben</p>
                                        <p>• Zahlung per Mollie (Kreditkarte, SEPA, etc.)</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="w-full lg:w-1/4">
                        <div className="border border-gray-700/50 rounded-2xl p-8 bg-gray-800/50 backdrop-blur-lg shadow-2xl h-full w-full lg:w-auto mt-4 lg:mt-0">
                            <h2 className="text-xl font-bold text-gray-100 mb-6 flex items-center gap-3">
                                <span className="inline-block w-2 h-8 bg-gradient-to-b from-indigo-400 to-purple-500 rounded-full"></span>
                                Schnellaktionen
                            </h2>
                            <ul className="space-y-4">
                                <li>
                                    <Link href="/cp/support" className="block text-indigo-400 hover:text-indigo-300 transition-colors duration-200 p-3 rounded-lg hover:bg-gray-700/30 border border-transparent hover:border-gray-600/30">
                                        Support-Ticket erstellen
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/cp/invoices" className="block text-indigo-400 hover:text-indigo-300 transition-colors duration-200 p-3 rounded-lg hover:bg-gray-700/30 border border-transparent hover:border-gray-600/30">
                                        Alle Rechnungen
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/cp/services" className="block text-indigo-400 hover:text-indigo-300 transition-colors duration-200 p-3 rounded-lg hover:bg-gray-700/30 border border-transparent hover:border-gray-600/30">
                                        Services verwalten
                                    </Link>
                                </li>
                            </ul>
                            <div className="mt-8 p-4 bg-gray-800/50 rounded-lg border border-gray-600/30">
                                <p className="text-sm text-gray-300 leading-relaxed">
                                    Benötigen Sie Hilfe?<br />
                                    <span className="text-xs">Eröffnen Sie ein Support-Ticket.</span>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <Footer />
        </div>
    );
}
