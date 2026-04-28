"use client";

import { useState, useEffect } from "react";
import { XMarkIcon, PlayIcon, StopIcon, ArrowPathIcon, CogIcon } from "@heroicons/react/24/outline";
import { adminApiClient } from "@/lib/hooks/admin-api-client";
import RequestableManagementSite from "./services/RequestableManagementSite";
import DedicatedServerFulfillmentModal from "./DedicatedServerFulfillmentModal";

interface AdminServiceViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceId: string;
  onServiceAction?: (action: 'start' | 'stop' | 'restart') => Promise<void>;
}

export default function AdminServiceViewModal({
  isOpen,
  onClose,
  serviceId,
  onServiceAction
}: AdminServiceViewModalProps) {
  const [serviceData, setServiceData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [showFulfillmentModal, setShowFulfillmentModal] = useState(false);

  const fetchServiceDetails = async () => {
    if (!serviceId) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await adminApiClient.getServiceDetails(serviceId);
      if (response.error) {
        throw new Error(response.error);
      }
      setServiceData(response.data?.service);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Laden der Service-Details fehlgeschlagen');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && serviceId) {
      fetchServiceDetails();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, serviceId]);

  const handleServiceAction = async (action: 'start' | 'stop' | 'restart') => {
    if (!serviceData) return;
    
    setActionLoading(true);
    try {
      if (onServiceAction) {
        await onServiceAction(action);
      } else {
        const response = await adminApiClient.performServiceAction(serviceId, action);
        if (response.error) {
          throw new Error(response.error);
        }
      }
      // Refresh service data after action
      await fetchServiceDetails();
    } catch (err) {
      console.error(`Failed to ${action} service:`, err);
      alert(`Fehler beim ${action} des Services. Bitte versuchen Sie es erneut.`);
    } finally {
      setActionLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-2xl w-full max-w-7xl max-h-[95vh] overflow-y-auto border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-semibold text-gray-100">
Service-Details {serviceData && `- ${serviceData.name}`}
              </h2>
              <p className="text-gray-400 mt-1">
                {serviceData && `${serviceData.product?.name || 'Unbekanntes Produkt'} • ${serviceData.status}`}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-300 p-2"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        {loading && (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-400">Service-Details werden geladen...</p>
          </div>
        )}

        {error && (
          <div className="p-6 bg-red-900/20 border-b border-red-700/50">
            <div className="text-red-400 font-medium mb-2">Fehler beim Laden des Services</div>
            <p className="text-gray-300">{error}</p>
            <button
              onClick={fetchServiceDetails}
              className="mt-3 bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg"
            >
              Erneut versuchen
            </button>
          </div>
        )}

        {serviceData && !loading && (
          <div className="p-6 space-y-6">
            {/* Admin Actions */}
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-100 mb-4">Admin-Aktionen</h3>
              <div className="flex flex-wrap gap-3">
                {serviceData.status !== 'ACTIVE' && (
                  <button
                    onClick={() => handleServiceAction('start')}
                    disabled={actionLoading}
                    className="bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                  >
                    <PlayIcon className="w-4 h-4" />
                    {actionLoading ? 'Wird gestartet...' : 'Service starten'}
                  </button>
                )}
                {serviceData.status === 'ACTIVE' && (
                  <button
                    onClick={() => handleServiceAction('stop')}
                    disabled={actionLoading}
                    className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                  >
                    <StopIcon className="w-4 h-4" />
                    {actionLoading ? 'Wird gestoppt...' : 'Service stoppen'}
                  </button>
                )}
                <button
                  onClick={() => handleServiceAction('restart')}
                  disabled={actionLoading}
                  className="bg-yellow-600 hover:bg-yellow-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                >
                  <ArrowPathIcon className="w-4 h-4" />
                  {actionLoading ? 'Wird neu gestartet...' : 'Service neu starten'}
                </button>
                
                {/* Dedicated Server Fulfillment */}
                {serviceData.type === 'DEDICATED' && serviceData.status === 'ACTIVE' && !serviceData.rackNumber && (
                  <button
                    onClick={() => setShowFulfillmentModal(true)}
                    className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                  >
                    <CogIcon className="w-4 h-4" />
                    Server erfüllen
                  </button>
                )}
                
                {/* Show fulfillment status if already fulfilled */}
                {serviceData.type === 'DEDICATED' && serviceData.rackNumber && (
                  <div className="bg-green-900/20 border border-green-700/50 px-4 py-2 rounded-lg flex items-center gap-2">
                    <CogIcon className="w-4 h-4 text-green-400" />
                    <span className="text-green-400 font-medium">Server erfüllt</span>
                    <span className="text-green-300 text-sm">({serviceData.rackNumber} - {serviceData.unitPosition})</span>
                  </div>
                )}
              </div>
            </div>

            {/* Dedicated Server Fulfillment Information */}
            {serviceData.type === 'DEDICATED' && serviceData.rackNumber && (
              <div className="bg-gray-700/50 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-100 mb-4">Server-Fulfillment Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm text-gray-400">Rack-Nummer</label>
                    <div className="text-gray-100 font-mono">{serviceData.rackNumber}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">Unit-Position</label>
                    <div className="text-gray-100 font-mono">{serviceData.unitPosition}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">Unit-Höhe</label>
                    <div className="text-gray-100 font-mono">{serviceData.unitHeight}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">IP-Adresse</label>
                    <div className="text-gray-100 font-mono">{serviceData.ipAddress}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">Server-Benutzername</label>
                    <div className="text-gray-100 font-mono">{serviceData.serverUsername}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">Erfüllt am</label>
                    <div className="text-gray-100">{serviceData.fulfilledAt ? new Date(serviceData.fulfilledAt).toLocaleDateString() : 'N/A'}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Service Overview */}
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-100 mb-4">Service-Informationen</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm text-gray-400">Service-ID</label>
                  <div className="text-gray-100 font-mono">{serviceData.id}</div>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Besitzer</label>
                  <div className="text-gray-100">
                    {serviceData.user?.firstName && serviceData.user?.lastName 
                      ? `${serviceData.user.firstName} ${serviceData.user.lastName}`
                      : serviceData.user?.username || serviceData.user?.email || 'Unbekannt'}
                  </div>
                  <div className="text-xs text-gray-400">{serviceData.user?.email}</div>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Status</label>
                  <div className={`inline-block px-2 py-1 rounded text-sm font-medium ${
                    serviceData.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                    serviceData.status === 'SUSPENDED' ? 'bg-red-100 text-red-800' :
                    serviceData.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {serviceData.status}
                  </div>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Produkt</label>
                  <div className="text-gray-100">{serviceData.product?.name || 'Unbekanntes Produkt'}</div>
                  <div className="text-xs text-gray-400">{serviceData.product?.type}</div>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Erstellt</label>
                  <div className="text-gray-100">{new Date(serviceData.createdAt).toLocaleDateString()}</div>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Zuletzt aktualisiert</label>
                  <div className="text-gray-100">{new Date(serviceData.updatedAt).toLocaleDateString()}</div>
                </div>
              </div>
            </div>

            {/* Resource Usage */}
            {serviceData.computedData?.resourceUsage && (
              <div className="bg-gray-700/50 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-100 mb-4">Ressourcenverbrauch</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="text-sm text-gray-400">CPU-Verbrauch</label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-600 rounded-full h-2">
                        <div 
                          className="bg-blue-500 h-2 rounded-full"
                          style={{ width: `${serviceData.computedData.resourceUsage.cpu}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-100">{serviceData.computedData.resourceUsage.cpu}%</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">RAM-Verbrauch</label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-600 rounded-full h-2">
                        <div 
                          className="bg-green-500 h-2 rounded-full"
                          style={{ width: `${serviceData.computedData.resourceUsage.ram}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-100">{serviceData.computedData.resourceUsage.ram}%</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">Speicherverbrauch</label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-600 rounded-full h-2">
                        <div 
                          className="bg-yellow-500 h-2 rounded-full"
                          style={{ width: `${serviceData.computedData.resourceUsage.storage}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-100">{serviceData.computedData.resourceUsage.storage}%</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">Netzwerkverbrauch</label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-600 rounded-full h-2">
                        <div 
                          className="bg-purple-500 h-2 rounded-full"
                          style={{ width: `${serviceData.computedData.resourceUsage.network}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-100">{serviceData.computedData.resourceUsage.network}%</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Financial Information */}
            {serviceData.computedData && (
              <div className="bg-gray-700/50 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-100 mb-4">Finanzinformationen</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm text-gray-400">Monatlicher Umsatz</label>
                    <div className="text-lg font-semibold text-green-400">
                      €{serviceData.computedData.monthlyRevenue?.toFixed(2) || '0.00'}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">Gesamte Rechnungen</label>
                    <div className="text-lg font-semibold text-gray-100">
                      {serviceData.computedData.totalInvoices || 0}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">Betriebszeit</label>
                    <div className="text-lg font-semibold text-blue-400">
                      {serviceData.computedData.uptime || 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Related Invoices */}
            {serviceData.relatedInvoices && serviceData.relatedInvoices.length > 0 && (
              <div className="bg-gray-700/50 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-100 mb-4">Zugehörige Rechnungen</h3>
                <div className="space-y-2">
                  {serviceData.relatedInvoices.slice(0, 5).map((invoice: any) => (
                    <div key={invoice.id} className="flex justify-between items-center p-3 bg-gray-600/50 rounded">
                      <div>
                        <div className="text-sm font-medium text-gray-100">{invoice.number}</div>
                        <div className="text-xs text-gray-400">{new Date(invoice.createdAt).toLocaleDateString()}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-gray-100">€{invoice.amount}</div>
                        <div className={`text-xs px-2 py-1 rounded ${
                          invoice.status === 'PAID' ? 'bg-green-100 text-green-800' :
                          invoice.status === 'UNPAID' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {invoice.status}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Service History */}
            {serviceData.serviceHistory && serviceData.serviceHistory.length > 0 && (
              <div className="bg-gray-700/50 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-100 mb-4">Service-Verlauf</h3>
                <div className="space-y-2">
                  {serviceData.serviceHistory.map((event: any, index: number) => (
                    <div key={index} className="flex justify-between items-center p-3 bg-gray-600/50 rounded">
                      <div>
                        <div className="text-sm font-medium text-gray-100">{event.action}</div>
                        <div className="text-xs text-gray-400">
                          {new Date(event.timestamp).toLocaleString()}
                        </div>
                      </div>
                      <div className="text-xs text-gray-400">
                        von {event.performedBy}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Management Interface */}
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-100 mb-4">Service-Verwaltung</h3>
              <p className="text-gray-400 mb-4">
                Vollständige Service-Verwaltungsoberfläche mit allen Standard-Steuerungen
              </p>
              <RequestableManagementSite 
                serviceId={serviceData.id}
                serviceData={serviceData}
              />
            </div>
          </div>
        )}

        <div className="p-6 border-t border-gray-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
          >
            Schließen
          </button>
        </div>
      </div>
      
      {/* Dedicated Server Fulfillment Modal */}
      <DedicatedServerFulfillmentModal
        isOpen={showFulfillmentModal}
        onClose={() => setShowFulfillmentModal(false)}
        onSuccess={async () => {
          await fetchServiceDetails(); // Refresh service data
        }}
        serviceId={serviceId}
        serviceName={serviceData?.name || ''}
      />
    </div>
  );
}