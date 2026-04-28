"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { 
    XMarkIcon,
    CheckCircleIcon,
    ClockIcon,
    ExclamationTriangleIcon,
    ServerIcon,
    CpuChipIcon,
    MapPinIcon
} from "@heroicons/react/24/outline";
import { useAdminOrders, type AdminOrder, type FulfillOrderData } from "@/lib/hooks/useAdminOrders";

interface AdminOrderViewModalProps {
    isOpen: boolean;
    onClose: () => void;
    orderId: string;
    onOrderFulfilled: () => void;
}

export default function AdminOrderViewModal({ 
    isOpen, 
    onClose, 
    orderId, 
    onOrderFulfilled 
}: AdminOrderViewModalProps) {
    const [order, setOrder] = useState<AdminOrder | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fulfilling, setFulfilling] = useState(false);
    const [isRequesting, setIsRequesting] = useState(false);
    const [fulfillmentData, setFulfillmentData] = useState<FulfillOrderData>({
        rackNumber: '',
        unitPosition: '',
        unitHeight: '',
        ipAddress: '',
        serverUsername: '',
        serverPassword: '',
        notes: ''
    });

    const { fulfillOrder } = useAdminOrders();
    const isRequestingRef = useRef(false);

    useEffect(() => {
        if (!isOpen) {
            // Reset state when modal closes to prevent stale data
            setOrder(null);
            setError(null);
            setLoading(false);
            setIsRequesting(false);
            isRequestingRef.current = false;
            setFulfillmentData({
                rackNumber: '',
                unitPosition: '',
                unitHeight: '',
                ipAddress: '',
                serverUsername: '',
                serverPassword: '',
                notes: ''
            });
            return;
        }

        if (!orderId || isRequestingRef.current) return;
        
        // Load order data
        const loadOrder = async () => {
            isRequestingRef.current = true;
            setIsRequesting(true);
            setLoading(true);
            setError(null);
            
            try {
                const response = await fetch(`/api/admin/orders/${orderId}`);
                
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                
                const data = await response.json();
                const orderData = data.order;
                
                if (orderData) {
                    setOrder(orderData);
                    // Pre-fill with existing data if available
                    if (orderData.status === 'FULFILLED') {
                        setFulfillmentData({
                            rackNumber: orderData.rackNumber || '',
                            unitPosition: orderData.unitPosition || '',
                            unitHeight: orderData.unitHeight || '',
                            ipAddress: orderData.ipAddress || '',
                            serverUsername: orderData.serverUsername || '',
                            serverPassword: orderData.serverPassword || '',
                            notes: orderData.notes || ''
                        });
                    }
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Laden der Bestellung fehlgeschlagen');
            } finally {
                setLoading(false);
                isRequestingRef.current = false;
                setIsRequesting(false);
            }
        };
        
        loadOrder();
    }, [isOpen, orderId]);

    const handleFulfillOrder = async () => {
        if (!order || order.status !== 'PENDING') return;

        // Validate required fields
        if (!fulfillmentData.rackNumber || !fulfillmentData.unitPosition || 
            !fulfillmentData.unitHeight || !fulfillmentData.ipAddress || 
            !fulfillmentData.serverUsername || !fulfillmentData.serverPassword) {
            alert('Bitte füllen Sie alle erforderlichen Felder aus');
            return;
        }

        try {
            setFulfilling(true);
            await fulfillOrder(orderId, fulfillmentData);
            onOrderFulfilled();
            onClose();
        } catch (err) {
            alert(`Erfüllung der Bestellung fehlgeschlagen: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`);
        } finally {
            setFulfilling(false);
        }
    };

    // Memoize status colors and icons to prevent unnecessary re-renders
    const statusColors = useMemo(() => ({
        PENDING: "bg-yellow-100 text-yellow-800",
        FULFILLED: "bg-green-100 text-green-800", 
        CANCELLED: "bg-red-100 text-red-800"
    }), []);

    const statusIcons = useMemo(() => ({
        PENDING: <ClockIcon className="h-5 w-5 text-yellow-500" />,
        FULFILLED: <CheckCircleIcon className="h-5 w-5 text-green-500" />,
        CANCELLED: <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
    }), []);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden border border-gray-700 relative">
                {/* Loading Overlay */}
                {loading && (
                    <div className="absolute inset-0 bg-gray-800 bg-opacity-75 flex items-center justify-center z-10 rounded-2xl">
                        <div className="flex items-center gap-3">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
                            <span className="text-gray-100">Loading order details...</span>
                        </div>
                    </div>
                )}
                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-700/50 flex justify-between items-center">
                    <h2 className="text-xl font-semibold text-gray-100">
Bestelldetails - #{orderId.slice(0, 8)}
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-300 p-2"
                    >
                        <XMarkIcon className="h-6 w-6" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
                    {error ? (
                        <div className="text-red-400 text-center py-8">
                            <ExclamationTriangleIcon className="h-12 w-12 mx-auto mb-4" />
                            <p>Fehler beim Laden der Bestellung: {error}</p>
                        </div>
                    ) : !order ? (
                        <div className="text-gray-400 text-center py-8">
                            <p>Bestellung nicht gefunden</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {/* Order Status */}
                            <div className="flex items-center gap-3 mb-6">
                                {statusIcons[order.status]}
                                <span className={`px-3 py-1 text-sm font-semibold rounded-full ${statusColors[order.status]}`}>
                                    {order.status}
                                </span>
                                {order.fulfilledAt && (
                                    <span className="text-sm text-gray-400">
                                        • Erfüllt {new Date(order.fulfilledAt).toLocaleString()}
                                    </span>
                                )}
                            </div>

                            {/* Order Information */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Customer Details */}
                                <div className="bg-gray-700/30 rounded-xl p-4">
                                    <h3 className="text-lg font-semibold text-gray-100 mb-4 flex items-center gap-2">
                                        <div className="w-2 h-6 bg-blue-500 rounded-full"></div>
                                        Kundeninformationen
                                    </h3>
                                    <div className="space-y-3">
                                        <div>
                                            <label className="text-sm text-gray-400">Name</label>
                                            <p className="text-gray-100 font-medium">{order.customerName}</p>
                                        </div>
                                        <div>
                                            <label className="text-sm text-gray-400">E-Mail</label>
                                            <p className="text-gray-100 font-medium">{order.customerEmail}</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Order Details */}
                                <div className="bg-gray-700/30 rounded-xl p-4">
                                    <h3 className="text-lg font-semibold text-gray-100 mb-4 flex items-center gap-2">
                                        <div className="w-2 h-6 bg-green-500 rounded-full"></div>
                                        Bestellinformationen
                                    </h3>
                                    <div className="space-y-3">
                                        <div>
                                            <label className="text-sm text-gray-400">Service</label>
                                            <p className="text-gray-100 font-medium">{order.serviceName}</p>
                                        </div>
                                        <div>
                                            <label className="text-sm text-gray-400">Produkt</label>
                                            <p className="text-gray-100 font-medium">{order.productName}</p>
                                        </div>
                                        <div>
                                            <label className="text-sm text-gray-400">Betrag</label>
                                            <p className="text-gray-100 font-medium">
                                                €{(() => {
                                                    const amount = typeof order.amount === 'string' 
                                                        ? parseFloat(order.amount) 
                                                        : order.amount;
                                                    return isNaN(amount) ? '0.00' : amount.toFixed(2);
                                                })()}
                                            </p>
                                        </div>
                                        <div>
                                            <label className="text-sm text-gray-400">Erstellt</label>
                                            <p className="text-gray-100 font-medium">{new Date(order.createdAt).toLocaleString()}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Fulfillment Section */}
                            <div className="bg-gray-700/30 rounded-xl p-6">
                                <h3 className="text-lg font-semibold text-gray-100 mb-6 flex items-center gap-2">
                                    <ServerIcon className="h-6 w-6 text-orange-500" />
                                    Server-Konfiguration
                                </h3>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {/* Physical Location */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">
                                            <MapPinIcon className="h-4 w-4 inline mr-1" />
                                            Rack-Nummer *
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="z.B. 0_1"
                                            value={fulfillmentData.rackNumber}
                                            onChange={(e) => setFulfillmentData(prev => ({ ...prev, rackNumber: e.target.value }))}
                                            disabled={order.status !== 'PENDING'}
                                            className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">
                                            Einheitsposition *
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="z.B. 14-16"
                                            value={fulfillmentData.unitPosition}
                                            onChange={(e) => setFulfillmentData(prev => ({ ...prev, unitPosition: e.target.value }))}
                                            disabled={order.status !== 'PENDING'}
                                            className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">
                                            <CpuChipIcon className="h-4 w-4 inline mr-1" />
                                            Einheitshöhe *
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="z.B. 2U"
                                            value={fulfillmentData.unitHeight}
                                            onChange={(e) => setFulfillmentData(prev => ({ ...prev, unitHeight: e.target.value }))}
                                            disabled={order.status !== 'PENDING'}
                                            className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">
                                            IP-Adresse *
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="z.B. 192.168.1.100"
                                            value={fulfillmentData.ipAddress}
                                            onChange={(e) => setFulfillmentData(prev => ({ ...prev, ipAddress: e.target.value }))}
                                            disabled={order.status !== 'PENDING'}
                                            className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">
                                            Benutzername *
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="z.B. root"
                                            value={fulfillmentData.serverUsername}
                                            onChange={(e) => setFulfillmentData(prev => ({ ...prev, serverUsername: e.target.value }))}
                                            disabled={order.status !== 'PENDING'}
                                            className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">
                                            Passwort *
                                        </label>
                                        <input
                                            type="password"
                                            placeholder="Sicheres Passwort"
                                            value={fulfillmentData.serverPassword}
                                            onChange={(e) => setFulfillmentData(prev => ({ ...prev, serverPassword: e.target.value }))}
                                            disabled={order.status !== 'PENDING'}
                                            className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                                        />
                                    </div>
                                </div>

                                {/* Notes */}
                                <div className="mt-6">
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Admin-Notizen
                                    </label>
                                    <textarea
                                        rows={3}
                                        placeholder="Optionale Notizen für den Kunden oder interne Verwendung"
                                        value={fulfillmentData.notes}
                                        onChange={(e) => setFulfillmentData(prev => ({ ...prev, notes: e.target.value }))}
                                        disabled={order.status !== 'PENDING'}
                                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                                    />
                                </div>
                            </div>

                            {/* Fulfillment Status */}
                            {order.fulfilledBy && order.fulfillerName && (
                                <div className="bg-green-900/20 border border-green-700/50 rounded-xl p-4">
                                    <h4 className="text-green-400 font-semibold mb-2">Erfüllungsinformationen</h4>
                                    <p className="text-gray-300">
                                        Erfüllt von {order.fulfillerName} am {new Date(order.fulfilledAt!).toLocaleString()}
                                    </p>
                                </div>
                            )}

                            {/* Action Buttons */}
                            {order.status === 'PENDING' && (
                                <div className="flex gap-3 pt-6 border-t border-gray-700/50">
                                    <button
                                        onClick={handleFulfillOrder}
                                        disabled={fulfilling}
                                        className="flex-1 bg-green-600 hover:bg-green-500 disabled:bg-green-800 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                                    >
                                        {fulfilling ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                                Bestellung wird erfüllt...
                                            </>
                                        ) : (
                                            <>
                                                <CheckCircleIcon className="h-5 w-5" />
                                                Bestellung erfüllen
                                            </>
                                        )}
                                    </button>
                                    <button
                                        onClick={onClose}
                                        disabled={fulfilling}
                                        className="px-6 py-3 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-colors"
                                    >
                                        Abbrechen
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}