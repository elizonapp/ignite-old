"use client";

import { useState, useEffect, useCallback } from "react";
import { 
    XMarkIcon,
    CheckCircleIcon,
    ClockIcon,
    ExclamationTriangleIcon,
    TrashIcon,
    ServerIcon,
    UserIcon,
    CalendarIcon
} from "@heroicons/react/24/outline";
import { useAdminDeletionRequests, type AdminDeletionRequest } from "@/lib/hooks/useAdminDeletionRequests";

interface AdminDeletionRequestModalProps {
    isOpen: boolean;
    onClose: () => void;
    requestId: string;
    onRequestProcessed: () => void;
}

export default function AdminDeletionRequestModal({ 
    isOpen, 
    onClose, 
    requestId, 
    onRequestProcessed 
}: AdminDeletionRequestModalProps) {
    const [request, setRequest] = useState<AdminDeletionRequest | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [processing, setProcessing] = useState(false);
    const [rejectReason, setRejectReason] = useState('');
    const [showRejectForm, setShowRejectForm] = useState(false);

    const { getRequest, approveRequest, rejectRequest, completeRequest } = useAdminDeletionRequests();

    const loadRequest = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const requestData = await getRequest(requestId);
            setRequest(requestData);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Laden der Löschanfrage fehlgeschlagen');
        } finally {
            setLoading(false);
        }
    }, [getRequest, requestId]);

    useEffect(() => {
        if (isOpen && requestId) {
            loadRequest();
        } else if (!isOpen) {
            // Reset state when modal closes to prevent flickering
            setRequest(null);
            setError(null);
            setProcessing(false);
            setShowRejectForm(false);
            setRejectReason('');
        }
    }, [isOpen, requestId, loadRequest]);

    const handleApproveRequest = async () => {
        if (!request || request.status !== 'PENDING') return;

        if (!confirm('Sind Sie sicher, dass Sie diese Löschanfrage genehmigen möchten? Dies markiert den Service zur Löschung und benachrichtigt den Kunden, dass die Datenlöschung fortgesetzt werden kann.')) {
            return;
        }

        try {
            setProcessing(true);
            await approveRequest(requestId);
            onRequestProcessed();
            onClose();
        } catch (err) {
            alert(`Genehmigung der Löschanfrage fehlgeschlagen: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`);
        } finally {
            setProcessing(false);
        }
    };

    const handleRejectRequest = async () => {
        if (!request || request.status !== 'PENDING') return;

        try {
            setProcessing(true);
            await rejectRequest(requestId, rejectReason);
            onRequestProcessed();
            onClose();
        } catch (err) {
            alert(`Ablehnung der Löschanfrage fehlgeschlagen: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`);
        } finally {
            setProcessing(false);
            setShowRejectForm(false);
            setRejectReason('');
        }
    };

    const handleCompleteRequest = async () => {
        if (!request || request.status !== 'APPROVED') return;

        if (!confirm('Sind Sie sicher, dass Sie diese Löschung als abgeschlossen markieren möchten? Dies sendet die finale rechtliche Bestätigungs-E-Mail an den Kunden.')) {
            return;
        }

        try {
            setProcessing(true);
            await completeRequest(requestId);
            onRequestProcessed();
            onClose();
        } catch (err) {
            alert(`Abschluss der Löschanfrage fehlgeschlagen: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`);
        } finally {
            setProcessing(false);
        }
    };

    if (!isOpen) return null;

    const statusColors = {
        PENDING: "bg-yellow-100 text-yellow-800",
        APPROVED: "bg-blue-100 text-blue-800",
        REJECTED: "bg-red-100 text-red-800",
        COMPLETED: "bg-green-100 text-green-800"
    };

    const statusIcons = {
        PENDING: <ClockIcon className="h-5 w-5 text-yellow-500" />,
        APPROVED: <CheckCircleIcon className="h-5 w-5 text-blue-500" />,
        REJECTED: <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />,
        COMPLETED: <CheckCircleIcon className="h-5 w-5 text-green-500" />
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden border border-gray-700">
                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-700/50 flex justify-between items-center">
                    <h2 className="text-xl font-semibold text-gray-100 flex items-center gap-2">
                        <TrashIcon className="h-6 w-6 text-red-400" />
Löschanfrage - #{requestId.slice(0, 8)}
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-300 p-2"
                    >
                        <XMarkIcon className="h-6 w-6" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
                    {loading ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                            <span className="ml-3 text-gray-300">Löschanfrage wird geladen...</span>
                        </div>
                    ) : error ? (
                        <div className="text-red-400 text-center py-8">
                            <ExclamationTriangleIcon className="h-12 w-12 mx-auto mb-4" />
                            <p>Fehler beim Laden der Löschanfrage: {error}</p>
                        </div>
                    ) : !request ? (
                        <div className="text-gray-400 text-center py-8">
                            <p>Löschanfrage nicht gefunden</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {/* Request Status */}
                            <div className="flex items-center gap-3 mb-6">
                                {statusIcons[request.status]}
                                <span className={`px-3 py-1 text-sm font-semibold rounded-full ${statusColors[request.status]}`}>
                                    {request.status}
                                </span>
                                {request.processedAt && (
                                    <span className="text-sm text-gray-400">
                                        • Verarbeitet {new Date(request.processedAt).toLocaleString()}
                                    </span>
                                )}
                            </div>

                            {/* Request Information */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Customer Details */}
                                <div className="bg-gray-700/30 rounded-xl p-4">
                                    <h3 className="text-lg font-semibold text-gray-100 mb-4 flex items-center gap-2">
                                        <UserIcon className="h-5 w-5 text-blue-500" />
                                        Kundeninformationen
                                    </h3>
                                    <div className="space-y-3">
                                        <div>
                                            <label className="text-sm text-gray-400">Name</label>
                                            <p className="text-gray-100 font-medium">{request.customerName}</p>
                                        </div>
                                        <div>
                                            <label className="text-sm text-gray-400">E-Mail</label>
                                            <p className="text-gray-100 font-medium">{request.customerEmail}</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Service Details */}
                                <div className="bg-gray-700/30 rounded-xl p-4">
                                    <h3 className="text-lg font-semibold text-gray-100 mb-4 flex items-center gap-2">
                                        <ServerIcon className="h-5 w-5 text-green-500" />
                                        Service-Informationen
                                    </h3>
                                    <div className="space-y-3">
                                        <div>
                                            <label className="text-sm text-gray-400">Service-Name</label>
                                            <p className="text-gray-100 font-medium">{request.serviceName}</p>
                                        </div>
                                        <div>
                                            <label className="text-sm text-gray-400">Service-Typ</label>
                                            <p className="text-gray-100 font-medium">{request.serviceType}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Request Details */}
                            <div className="bg-gray-700/30 rounded-xl p-6">
                                <h3 className="text-lg font-semibold text-gray-100 mb-4 flex items-center gap-2">
                                    <CalendarIcon className="h-5 w-5 text-orange-500" />
                                    Anfragedetails
                                </h3>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="text-sm text-gray-400">Anfragedatum</label>
                                        <p className="text-gray-100 font-medium">{new Date(request.requestedAt).toLocaleString()}</p>
                                    </div>
                                    
                                    {request.processedBy && request.processorName && (
                                        <div>
                                            <label className="text-sm text-gray-400">Verarbeitet von</label>
                                            <p className="text-gray-100 font-medium">{request.processorName}</p>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-4">
                                    <label className="text-sm text-gray-400">Kundengrund</label>
                                    <p className="text-gray-100 mt-1 p-3 bg-gray-600/50 rounded-lg">
                                        {request.reason || "Kein Grund angegeben"}
                                    </p>
                                </div>

                                {request.notes && (
                                    <div className="mt-4">
                                        <label className="text-sm text-gray-400">Admin-Notizen</label>
                                        <p className="text-gray-100 mt-1 p-3 bg-gray-600/50 rounded-lg">
                                            {request.notes}
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Data Deletion Warning */}
                            <div className="bg-red-900/20 border border-red-700/50 rounded-xl p-4">
                                <h4 className="text-red-400 font-semibold mb-2 flex items-center gap-2">
                                    <ExclamationTriangleIcon className="h-5 w-5" />
                                    Datenlöschung-Warnung
                                </h4>
                                <p className="text-gray-300 text-sm">
                                    Die Genehmigung dieser Anfrage autorisiert die dauerhafte Löschung aller mit diesem Service verbundenen Daten. 
                                    Diese Aktion kann nicht rückgängig gemacht werden. Stellen Sie sicher, dass alle Daten ordnungsgemäß gesichert oder exportiert wurden, falls erforderlich.
                                </p>
                            </div>

                            {/* Rejection Form */}
                            {showRejectForm && (
                                <div className="bg-gray-700/30 rounded-xl p-4">
                                    <h4 className="text-gray-100 font-semibold mb-3">Ablehnungsgrund</h4>
                                    <textarea
                                        value={rejectReason}
                                        onChange={(e) => setRejectReason(e.target.value)}
                                        placeholder="Bitte geben Sie einen Grund für die Ablehnung dieser Löschanfrage an..."
                                        rows={3}
                                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                    <div className="flex gap-3 mt-3">
                                        <button
                                            onClick={handleRejectRequest}
                                            disabled={processing || !rejectReason.trim()}
                                            className="bg-red-600 hover:bg-red-500 disabled:bg-red-800 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                                        >
                                            {processing ? 'Wird abgelehnt...' : 'Ablehnung bestätigen'}
                                        </button>
                                        <button
                                            onClick={() => {
                                                setShowRejectForm(false);
                                                setRejectReason('');
                                            }}
                                            className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                                        >
                                            Abbrechen
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex gap-3 pt-6 border-t border-gray-700/50">
                                {request.status === 'PENDING' && (
                                    <>
                                        <button
                                            onClick={handleApproveRequest}
                                            disabled={processing}
                                            className="bg-green-600 hover:bg-green-500 disabled:bg-green-800 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                                        >
                                            {processing ? (
                                                <>
                                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                                    Wird verarbeitet...
                                                </>
                                            ) : (
                                                <>
                                                    <CheckCircleIcon className="h-5 w-5" />
                                                    Löschung genehmigen
                                                </>
                                            )}
                                        </button>
                                        <button
                                            onClick={() => setShowRejectForm(true)}
                                            disabled={processing}
                                            className="bg-red-600 hover:bg-red-500 disabled:bg-red-800 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                                        >
                                            Anfrage ablehnen
                                        </button>
                                    </>
                                )}
                                
                                {request.status === 'APPROVED' && (
                                    <button
                                        onClick={handleCompleteRequest}
                                        disabled={processing}
                                        className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                                    >
                                        {processing ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                                Wird abgeschlossen...
                                            </>
                                        ) : (
                                            <>
                                                <CheckCircleIcon className="h-5 w-5" />
                                                Als abgeschlossen markieren
                                            </>
                                        )}
                                    </button>
                                )}
                                
                                <button
                                    onClick={onClose}
                                    disabled={processing}
                                    className="px-6 py-3 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-colors"
                                >
                                    Schließen
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}