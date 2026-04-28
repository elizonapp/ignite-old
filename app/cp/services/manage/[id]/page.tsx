'use client';

import React, { useEffect, useState, useCallback } from 'react';
import CPLayout from '@/app/cp/components/layout/CPLayout';
import Card from '@/app/cp/components/ui/Card';
import StatCard from '@/app/cp/components/ui/StatCard';
import StatusIndicator from '@/app/cp/components/ui/StatusIndicator';
import Button from '@/app/cp/components/ui/Button';
import { LoadingState, ErrorState } from '@/app/cp/components/ui/LoadingStates';
import IntegratedManagementSite from "@/app/cp/components/services/IntegratedManagementSite";
import RequestableManagementSite from "@/app/cp/components/services/RequestableManagementSite";
import { 
  ServerIcon,
  CalendarIcon,
  CurrencyEuroIcon,
  CogIcon,
  ExclamationTriangleIcon,
  ChatBubbleLeftRightIcon,
  DocumentTextIcon,
  ArrowLeftIcon
} from '@heroicons/react/24/outline';
import Link from 'next/link';

interface ManageServicePageProps {
  params: Promise<{ id: string }>;
}

export default function ManageServicePage({ params }: ManageServicePageProps) {
  const [serviceId, setServiceId] = useState<string>('');

  useEffect(() => {
    params.then(({ id }) => setServiceId(id));
  }, [params]);

  const [serviceData, setServiceData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchServiceData = useCallback(async () => {
    if (!serviceId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/services/${serviceId}`, {
        credentials: 'include'
      });
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Service nicht gefunden');
        }
        throw new Error('Failed to fetch service');
      }
      const data = await response.json();
      setServiceData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ein Fehler ist aufgetreten');
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  // Load data only when serviceId changes
  useEffect(() => {
    if (serviceId) {
      fetchServiceData();
    }
  }, [serviceId, fetchServiceData]);

  const refetch = useCallback(() => {
    fetchServiceData();
  }, [fetchServiceData]);

  const service = serviceData?.service || null;

  if (!serviceId) {
    return <LoadingState message="Service wird geladen..." />;
  }

  if (loading) {
    return <LoadingState message="Service-Details werden geladen..." />;
  }

  if (error) {
    const isNotFound = error === 'Service nicht gefunden';
    
    return (
      <CPLayout
        title={isNotFound ? "Service nicht gefunden" : "Service-Fehler"}
        description={isNotFound ? "Der angeforderte Service wurde nicht gefunden" : "Fehler beim Laden des Services"}
        showSidebar={false}
      >
        {isNotFound ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] space-y-6">
            <div className="text-center">
              <ServerIcon className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <h2 className="text-2xl font-semibold text-gray-200 mb-2">
                Service nicht gefunden
              </h2>
              <p className="text-gray-400 mb-6">
                Der angeforderte Service wurde nicht gefunden oder Sie haben keinen Zugriff darauf.
              </p>
              <div className="flex gap-4 justify-center">
                <Link href="/cp/services">
                  <Button variant="primary">
                    Zurück zu Services
                  </Button>
                </Link>
                <Link href="/cp/services/new">
                  <Button variant="secondary">
                    Neuen Service erstellen
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <ErrorState 
            error={error} 
            onRetry={refetch}
          />
        )}
      </CPLayout>
    );
  }

  // Parse service configuration to determine service type
  let config = {};
  let serviceType: 'integrated' | 'requestable' = 'integrated';
  
  // Default rule: All dedicated servers are requestable
  if (service?.type === 'DEDICATED') {
    serviceType = 'requestable';
  }
  
  if (service?.configuration) {
    try {
      config = JSON.parse(service.configuration);
      // Override with explicit serviceType if set
      if ((config as any).serviceType) {
        serviceType = (config as any).serviceType;
      }
    } catch (e) {
      console.warn('Failed to parse service configuration:', e);
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  const sidebarItems = [
    {
      name: 'Zurück zu Services',
      href: '/cp/services',
      icon: ArrowLeftIcon
    },
    {
      name: 'Support-Ticket erstellen',
      href: `/cp/support/create?service=${serviceId}`,
      icon: ChatBubbleLeftRightIcon
    },
    {
      name: 'Rechnungen anzeigen',
      href: '/cp/invoices',
      icon: DocumentTextIcon
    }
  ];

  const quickActions = [
    {
      name: 'Support-Ticket erstellen',
      href: `/cp/support/create?service=${serviceId}`,
      icon: ChatBubbleLeftRightIcon,
      color: 'text-purple-400'
    },
    {
      name: 'Service verlängern',
      href: '#',
      icon: CalendarIcon,
      color: 'text-green-400'
    },
    {
      name: 'Konfiguration ändern',
      href: '#',
      icon: CogIcon,
      color: 'text-blue-400'
    }
  ];

  const renderManagementComponent = () => {
    if (serviceType === 'integrated') {
      return <IntegratedManagementSite serviceId={serviceId} serviceData={service} />;
    } else {
      return <RequestableManagementSite serviceId={serviceId} serviceData={service} />;
    }
  };

  return (
    <CPLayout
      title={`${service?.name || 'Service'} (#${serviceId})`}
      description={serviceType === 'integrated' 
        ? 'Proxmox-verwalteter Service mit vollständigen Automatisierungsmöglichkeiten'
        : 'Anfragbarer Service - Aktionen erfordern manuelle Bearbeitung durch Datacenter-Mitarbeiter'
      }
      sidebarItems={sidebarItems}
      quickActions={quickActions}
    >
      <div className="space-y-8">
        {/* Service Type Badge */}
        <div className="flex items-center gap-4">
          <div className={`px-4 py-2 rounded-full text-sm font-medium ${
            serviceType === 'integrated' 
              ? 'bg-green-600/20 text-green-400 border border-green-600/30' 
              : 'bg-blue-600/20 text-blue-400 border border-blue-600/30'
          }`}>
            {serviceType === 'integrated' ? '🤖 Integriert' : '📋 Anfragbar'}
          </div>
          <StatusIndicator status={service?.status || 'UNKNOWN'} />
        </div>

        {/* Service Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Service-Status"
            value={service?.status === 'ACTIVE' ? 'Aktiv' : service?.status || 'Unbekannt'}
            subtitle="Aktueller Status"
            icon={ServerIcon}
            color={service?.status === 'ACTIVE' ? 'green' : 'yellow'}
          />
          
          <StatCard
            title="Service-Typ"
            value={service?.type || 'Unbekannt'}
            subtitle="Service-Kategorie"
            icon={CogIcon}
            color="blue"
          />
          
          <StatCard
            title="Monatliche Kosten"
            value={service?.monthlyPrice ? formatCurrency(service.monthlyPrice) : 'Unbekannt'}
            subtitle="Preis pro Monat"
            icon={CurrencyEuroIcon}
            color="green"
          />
        </div>

        {/* Service Information */}
        <Card>
          <div className="flex items-center gap-3 mb-6">
            <ServerIcon className="w-6 h-6 text-indigo-400" />
            <h3 className="text-xl font-semibold text-gray-100">Service-Informationen</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Service-Name</label>
                <span className="text-gray-200">{service?.name || 'Unbekannt'}</span>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Service-ID</label>
                <span className="text-gray-200 font-mono text-sm">{serviceId}</span>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Erstellt am</label>
                <span className="text-gray-200">
                  {service?.createdAt ? formatDate(service.createdAt) : 'Unbekannt'}
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Letzte Aktualisierung</label>
                <span className="text-gray-200">
                  {service?.updatedAt ? formatDate(service.updatedAt) : 'Unbekannt'}
                </span>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Konfiguration</label>
                <span className="text-gray-200">
                  {service?.configuration ? 'Verfügbar' : 'Nicht verfügbar'}
                </span>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Verwaltungstyp</label>
                <span className="text-gray-200">
                  {serviceType === 'integrated' ? 'Integriert (Proxmox)' : 'Anfragbar (Manuell)'}
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* Management Component */}
        <Card>
          <div className="flex items-center gap-3 mb-6">
            <CogIcon className="w-6 h-6 text-indigo-400" />
            <h3 className="text-xl font-semibold text-gray-100">Service-Verwaltung</h3>
          </div>

          {renderManagementComponent()}
        </Card>
      </div>
    </CPLayout>
  );
}
