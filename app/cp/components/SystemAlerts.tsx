"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  ExclamationTriangleIcon, 
  XMarkIcon, 
  CheckCircleIcon, 
  ServerIcon,
  UserIcon,
  CurrencyDollarIcon,
  ClockIcon,
  ArrowPathIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import RequestableManagementSite from "./services/RequestableManagementSite";
import { Service } from "@/lib/api-client";

// Utility function for consistent date formatting across server and client
const formatDateTime = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toLocaleString('de-DE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

const formatTime = (date: Date): string => {
  return date.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

interface SystemAlert {
  id: string;
  type: 'service' | 'billing' | 'user' | 'system';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  serviceId?: string;
  userId?: string;
  timestamp: string;
  actionRequired: boolean;
  dismissed?: boolean;
}

interface SystemAlertsProps {
  statistics: {
    pendingTickets: number;
    systemHealth: number;
    activeServices: number;
    totalUsers: number;
    monthlyRevenue: number;
    pendingInvoices?: number;
  };
  onAlertDismiss?: (alertId: string) => void;
}

export default function SystemAlerts({ statistics, onAlertDismiss }: SystemAlertsProps) {
  const [showManagementSite, setShowManagementSite] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serviceData, setServiceData] = useState<Service | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [services, setServices] = useState<Service[]>([]);
  const [realStatistics, setRealStatistics] = useState(statistics);
  const [dismissingAlert, setDismissingAlert] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [lastRefreshTime, setLastRefreshTime] = useState<Date | null>(null);
  const [isClient, setIsClient] = useState(false);

  // Set client flag to prevent hydration mismatch
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Load dismissed alerts from server and localStorage on component mount
  useEffect(() => {
    const loadDismissedAlerts = async () => {
      try {
        // First load from localStorage for immediate UI update
        const savedDismissed = localStorage.getItem('dismissedSystemAlerts');
        if (savedDismissed) {
          try {
            const parsed = JSON.parse(savedDismissed);
            setDismissedAlerts(new Set(parsed));
          } catch (error) {
            console.warn('Failed to parse dismissed alerts from localStorage:', error);
          }
        }

        // Then fetch from server to get the latest dismissed alerts
        const response = await fetch('/api/admin/alerts/dismiss');
        if (response.ok) {
          const data = await response.json();
          const serverDismissed = new Set<string>(data.dismissedAlerts.map((alert: { alertId: string }) => alert.alertId));
          
          // Get current dismissed alerts from state
          setDismissedAlerts(currentDismissed => {
            const mergedDismissed = new Set<string>();
            currentDismissed.forEach(alertId => mergedDismissed.add(alertId));
            serverDismissed.forEach((alertId: string) => mergedDismissed.add(alertId));
            // Update localStorage with server data
            localStorage.setItem('dismissedSystemAlerts', JSON.stringify([...mergedDismissed]));
            return mergedDismissed;
          });
        }
      } catch (error) {
        console.warn('Failed to load dismissed alerts from server:', error);
      }
    };

    loadDismissedAlerts();
  }, []);

  // Fetch real statistics and services
  const fetchRealData = useCallback(async () => {
    try {
      setRefreshing(true);
      setError(null);
      
      // Fetch services
      const servicesResponse = await fetch('/api/admin/services');
      if (servicesResponse.ok) {
        const servicesData = await servicesResponse.json();
        setServices(servicesData.services || []);
      } else {
        console.warn('Failed to fetch services:', servicesResponse.statusText);
      }

      // Fetch statistics
      const statsResponse = await fetch('/api/admin/statistics');
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setRealStatistics(statsData.statistics || statistics);
      } else {
        console.warn('Failed to fetch statistics:', statsResponse.statusText);
      }
    } catch (error) {
      console.error('Failed to fetch real data:', error);
      setError('Failed to fetch latest data. Using cached data.');
    } finally {
      setRefreshing(false);
      setLastRefreshTime(new Date());
    }
  }, [statistics]);

  // Load real data on component mount
  useEffect(() => {
    fetchRealData();
  }, [fetchRealData]);

  // Auto-refresh data every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      fetchRealData();
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [fetchRealData]);

  // Generate alerts based on real statistics
  const generateAlerts = (): SystemAlert[] => {
    const alerts: SystemAlert[] = [];
    const stats = realStatistics;

    // System health alerts
    if (stats.systemHealth < 95) {
      alerts.push({
        id: 'system-health-low',
        type: 'system',
        severity: stats.systemHealth < 90 ? 'critical' : 'high',
        title: 'System-Status Warnung',
        description: `Der System-Status beträgt ${stats.systemHealth}%. Dies kann auf Leistungsprobleme oder Ressourcenbeschränkungen hinweisen.`,
        timestamp: new Date().toISOString(),
        actionRequired: true
      });
    }

    // Pending tickets
    if (stats.pendingTickets > 0) {
      alerts.push({
        id: 'pending-tickets',
        type: 'user',
        severity: stats.pendingTickets > 10 ? 'high' : 'medium',
        title: `${stats.pendingTickets} Offene Support-Tickets`,
        description: `Es gibt ${stats.pendingTickets} Support-Tickets, die administrative Aufmerksamkeit erfordern.`,
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
        actionRequired: true
      });
    }

    // Service alerts - check for specific service issues
    if (services.length > 0) {
      // Check for suspended services
      const suspendedServices = services.filter(s => s.status === 'SUSPENDED');
      if (suspendedServices.length > 0) {
        alerts.push({
          id: 'suspended-services',
          type: 'service',
          severity: 'high',
          title: `${suspendedServices.length} Gesperrte Services`,
          description: `${suspendedServices.length} Services sind gesperrt und benötigen Aufmerksamkeit.`,
          timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
          actionRequired: true
        });
      }

      // Check for services expiring soon
      const expiringSoon = services.filter(s => {
        const expiresAt = new Date(s.expiresAt);
        const now = new Date();
        const daysUntilExpiry = (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
        return daysUntilExpiry <= 7 && daysUntilExpiry > 0;
      });
      
      if (expiringSoon.length > 0) {
        alerts.push({
          id: 'expiring-services',
          type: 'service',
          severity: 'medium',
          title: `${expiringSoon.length} Services laufen bald ab`,
          description: `${expiringSoon.length} Services laufen innerhalb der nächsten 7 Tage ab.`,
          timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
          actionRequired: true
        });
      }

      // General service monitoring alert
      if (stats.activeServices > 0) {
        alerts.push({
          id: 'service-monitoring',
          type: 'service',
          severity: 'low',
          title: 'Service-Überwachung',
          description: `${stats.activeServices} aktive Services werden überwacht.`,
          timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
          actionRequired: false
        });
      }
    } else if (stats.activeServices > 0) {
      // Fallback alert when we have active services but couldn't fetch service details
      alerts.push({
        id: 'service-data-unavailable',
        type: 'service',
        severity: 'medium',
        title: 'Service-Daten nicht verfügbar',
        description: `${stats.activeServices} aktive Services vorhanden, aber Details konnten nicht geladen werden.`,
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        actionRequired: true
      });
    }

    // Revenue/billing alerts
    if (stats.pendingInvoices && stats.pendingInvoices > 0) {
      alerts.push({
        id: 'pending-invoices',
        type: 'billing',
        severity: stats.pendingInvoices > 5 ? 'high' : 'medium',
        title: `${stats.pendingInvoices} Ausstehende Rechnungen`,
        description: `Es gibt ${stats.pendingInvoices} ausstehende Rechnungen, die Aufmerksamkeit erfordern.`,
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        actionRequired: true
      });
    }

    // Low revenue alert
    if (stats.monthlyRevenue > 0 && stats.monthlyRevenue < 1000) {
      alerts.push({
        id: 'low-revenue',
        type: 'billing',
        severity: 'low',
        title: 'Niedrige Monatsumsätze',
        description: `Der aktuelle Monatsumsatz beträgt €${stats.monthlyRevenue.toFixed(2)}.`,
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        actionRequired: false
      });
    }

    return alerts.filter(alert => !dismissedAlerts.has(alert.id));
  };

  const alerts = generateAlerts();

  const handleDismissAlert = async (alertId: string, alertType: string) => {
    setDismissingAlert(alertId);
    try {
      // Call API to dismiss alert permanently
      const response = await fetch('/api/admin/alerts/dismiss', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          alertId,
          alertType
        })
      });

      if (response.ok) {
        const newDismissed = new Set(dismissedAlerts).add(alertId);
        setDismissedAlerts(newDismissed);
        
        // Also persist to localStorage for immediate UI update
        localStorage.setItem('dismissedSystemAlerts', JSON.stringify([...newDismissed]));
        
        setSuccessMessage('Alert dismissed successfully');
        setTimeout(() => setSuccessMessage(null), 3000);
        
        onAlertDismiss?.(alertId);
      } else {
        const errorText = await response.text();
        console.error('Failed to dismiss alert:', errorText);
        setError(`Failed to dismiss alert: ${errorText}`);
        
        // Still update UI locally even if API fails
        const newDismissed = new Set(dismissedAlerts).add(alertId);
        setDismissedAlerts(newDismissed);
        localStorage.setItem('dismissedSystemAlerts', JSON.stringify([...newDismissed]));
        onAlertDismiss?.(alertId);
      }
    } catch (error) {
      console.error('Error dismissing alert:', error);
      setError(`Network error dismissing alert: ${error instanceof Error ? error.message : 'Unknown error'}`);
      
      // Still update UI locally even if API fails
      const newDismissed = new Set(dismissedAlerts).add(alertId);
      setDismissedAlerts(newDismissed);
      localStorage.setItem('dismissedSystemAlerts', JSON.stringify([...newDismissed]));
      onAlertDismiss?.(alertId);
    } finally {
      setDismissingAlert(null);
    }
  };

  const handleViewService = async (serviceId: string) => {
    setSelectedServiceId(serviceId);
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/admin/services/${serviceId}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to fetch service data: ${response.statusText}`);
      }
      
      const data = await response.json();
      if (!data.service) {
        throw new Error('Service data not found in response');
      }
      
      setServiceData(data.service);
      setShowManagementSite(true);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load service data';
      setError(errorMessage);
      console.error('Error fetching service data:', err);
      
      // Show error in modal instead of preventing modal from opening
      setShowManagementSite(true);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    await fetchRealData();
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-900/20 border-red-700/50 text-red-400';
      case 'high':
        return 'bg-orange-900/20 border-orange-700/50 text-orange-400';
      case 'medium':
        return 'bg-yellow-900/20 border-yellow-700/50 text-yellow-400';
      case 'low':
        return 'bg-blue-900/20 border-blue-700/50 text-blue-400';
      default:
        return 'bg-gray-900/20 border-gray-700/50 text-gray-400';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'service':
        return <ServerIcon className="w-5 h-5" />;
      case 'user':
        return <UserIcon className="w-5 h-5" />;
      case 'billing':
        return <CurrencyDollarIcon className="w-5 h-5" />;
      case 'system':
        return <ExclamationTriangleIcon className="w-5 h-5" />;
      default:
        return <ClockIcon className="w-5 h-5" />;
    }
  };

  // Show loading state while fetching initial data
  if (refreshing && services.length === 0) {
    return (
      <div className="mt-8 bg-gray-900/20 border border-gray-700/50 rounded-2xl p-6">
        <div className="flex items-center gap-4">
          <ArrowPathIcon className="w-6 h-6 text-gray-400 animate-spin flex-shrink-0" />
          <div>
            <h3 className="text-lg font-semibold text-gray-400 mb-1">
              Loading System Alerts
            </h3>
            <p className="text-gray-300">
              Fetching latest system data and generating alerts...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <div className="mt-8 bg-green-900/20 border border-green-700/50 rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <CheckCircleIcon className="w-6 h-6 text-green-400 flex-shrink-0" />
            <div>
              <h3 className="text-lg font-semibold text-green-400 mb-1">
                All Systems Operational
              </h3>
              <p className="text-gray-300">
                No active alerts or issues requiring attention.
              </p>
            </div>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="p-2 text-gray-400 hover:text-gray-300 disabled:opacity-50"
            title="Refresh alerts"
          >
            <ArrowPathIcon className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mt-8 space-y-4">
        {/* Global error display */}
        {error && (
          <div className="bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <ExclamationTriangleIcon className="w-5 h-5 text-yellow-400" />
              <div>
                <h3 className="text-yellow-400 font-medium">Data Update Warning</h3>
                <p className="text-gray-300 text-sm mt-1">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="ml-auto text-gray-400 hover:text-gray-300"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Success message display */}
        {successMessage && (
          <div className="bg-green-900/20 border border-green-700/50 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <CheckCircleIcon className="w-5 h-5 text-green-400" />
              <div>
                <h3 className="text-green-400 font-medium">Success</h3>
                <p className="text-gray-300 text-sm mt-1">{successMessage}</p>
              </div>
              <button
                onClick={() => setSuccessMessage(null)}
                className="ml-auto text-gray-400 hover:text-gray-300"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-100 flex items-center gap-3">
              <span className="inline-block w-2 h-6 bg-gradient-to-b from-red-400 to-orange-500 rounded-full"></span>
              System Alerts ({alerts.length})
            </h2>
            {lastRefreshTime && (
              <p className="text-xs text-gray-400 mt-1">
                Last updated: {isClient ? formatTime(lastRefreshTime) : 'Loading...'}
              </p>
            )}
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
          >
            <ArrowPathIcon className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
        
        {alerts.map((alert) => (
          <div key={alert.id} className={`rounded-2xl p-6 border ${getSeverityColor(alert.severity)}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4 flex-1">
                <div className={`p-2 rounded-lg ${getSeverityColor(alert.severity)} opacity-80`}>
                  {getTypeIcon(alert.type)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="text-lg font-semibold text-gray-100">
                      {alert.title}
                    </h4>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      alert.severity === 'critical' ? 'bg-red-100 text-red-800' :
                      alert.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                      alert.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {alert.severity.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-gray-300 mb-3">
                    {alert.description}
                  </p>
                  <div className="text-xs text-gray-400 mb-4">
                    {isClient ? formatDateTime(alert.timestamp) : 'Loading...'}
                  </div>
                  
                  {/* Action buttons */}
                  <div className="flex flex-wrap gap-2">
                    {alert.type === 'user' && (
                      <Link 
                        href="/cp/admin/services"
                        className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded text-sm font-medium transition-colors"
                      >
                        Review Tickets
                      </Link>
                    )}
                    {alert.type === 'service' && (
                      <button
                        onClick={() => {
                          // For service alerts, show the first available service or a general services page
                          if (services.length > 0) {
                            handleViewService(services[0].id);
                          } else {
                            window.location.href = '/cp/admin/services';
                          }
                        }}
                        disabled={loading}
                        className="bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white px-3 py-1 rounded text-sm font-medium transition-colors"
                      >
                        {loading ? 'Loading...' : 'Manage Services'}
                      </button>
                    )}
                    {alert.type === 'billing' && (
                      <Link 
                        href="/cp/admin/invoices"
                        className="bg-yellow-600 hover:bg-yellow-500 text-white px-3 py-1 rounded text-sm font-medium transition-colors"
                      >
                        View Invoices
                      </Link>
                    )}
                    {alert.type === 'system' && (
                      <Link 
                        href="/cp/admin/services"
                        className="bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded text-sm font-medium transition-colors"
                      >
                        Check Services
                      </Link>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Dismiss button */}
              <button
                onClick={() => handleDismissAlert(alert.id, alert.type)}
                disabled={dismissingAlert === alert.id}
                className="text-gray-400 hover:text-gray-300 p-1 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                title={dismissingAlert === alert.id ? "Dismissing..." : "Dismiss Alert"}
              >
                {dismissingAlert === alert.id ? (
                  <ArrowPathIcon className="w-5 h-5 animate-spin" />
                ) : (
                  <XMarkIcon className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Service Management Modal */}
      {showManagementSite && selectedServiceId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto border border-gray-700">
            <div className="p-6 border-b border-gray-700">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-semibold text-gray-100">
                  Service Management - {selectedServiceId}
                </h2>
                <button
                  onClick={() => {
                    setShowManagementSite(false);
                    setSelectedServiceId(null);
                  }}
                  className="text-gray-400 hover:text-gray-300 p-2"
                >
                  <XMarkIcon className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6">
              {error ? (
                <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <ExclamationTriangleIcon className="w-5 h-5 text-red-400" />
                    <div>
                      <h3 className="text-red-400 font-medium">Error Loading Service Data</h3>
                      <p className="text-gray-300 text-sm mt-1">{error}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => handleViewService(selectedServiceId!)}
                      disabled={loading}
                      className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white px-3 py-1 rounded text-sm font-medium transition-colors"
                    >
                      {loading ? 'Retrying...' : 'Retry'}
                    </button>
                    <button
                      onClick={() => {
                        setShowManagementSite(false);
                        setSelectedServiceId(null);
                        setError(null);
                      }}
                      className="bg-gray-600 hover:bg-gray-500 text-white px-3 py-1 rounded text-sm font-medium transition-colors"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : serviceData ? (
                <RequestableManagementSite 
                  serviceId={selectedServiceId!}
                  serviceData={serviceData}
                />
              ) : (
                <div className="flex items-center justify-center py-8">
                  <div className="flex items-center gap-3">
                    <ArrowPathIcon className="w-5 h-5 animate-spin text-gray-400" />
                    <span className="text-gray-400">Loading service data...</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}