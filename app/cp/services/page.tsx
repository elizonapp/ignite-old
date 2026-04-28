'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import CPLayout from '@/app/cp/components/layout/CPLayout';
import StatCard from '@/app/cp/components/ui/StatCard';
import StatusIndicator from '@/app/cp/components/ui/StatusIndicator';
import Button from '@/app/cp/components/ui/Button';
import { LoadingState, ErrorState, EmptyState } from '@/app/cp/components/ui/LoadingStates';
import { useServicesData } from '@/app/cp/hooks/usePageData';
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation';
import { 
  ServerIcon,
  EyeIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import Link from 'next/link';

interface Service {
  id: string;
  name: string;
  type: string;
  status: string;
  expiresAt: string;
}

function ServicesPageContent() {
  const { data, loading, errors } = useServicesData();
  const searchParams = useSearchParams();
  const router = useRouter();

  const services: Service[] = useMemo(() => (data as any)?.services?.services || [], [data]);

  // Filter states
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [selectedType, setSelectedType] = useState(searchParams.get('type') || '');
  const [selectedStatus, setSelectedStatus] = useState(searchParams.get('status') || '');
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchTerm) params.set('search', searchTerm);
    if (selectedType) params.set('type', selectedType);
    if (selectedStatus) params.set('status', selectedStatus);
    
    const newUrl = params.toString() ? `?${params.toString()}` : '';
    router.replace(`/cp/services${newUrl}`, { scroll: false });
  }, [searchTerm, selectedType, selectedStatus, router]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getServiceTypeLabel = (type: string) => {
    switch (type) {
      case 'VPS': return 'VPS (Virtueller Privater Server)';
      case 'DEDICATED': return 'DEDICATED (Dedizierter Server)';
      default: return type;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'green';
      case 'pending': return 'yellow';
      case 'suspended': return 'red';
      case 'cancelled': return 'gray';
      case 'expired': return 'red';
      case 'provisioning': return 'blue';
      case 'maintenance': return 'orange';
      case 'terminated': return 'gray';
      case 'failed': return 'red';
      default: return 'gray';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'Aktiv';
      case 'pending': return 'Ausstehend';
      case 'suspended': return 'Gesperrt';
      case 'cancelled': return 'Storniert';
      case 'expired': return 'Abgelaufen';
      case 'provisioning': return 'Bereitstellung';
      case 'maintenance': return 'Wartung';
      case 'terminated': return 'Beendet';
      case 'failed': return 'Fehlgeschlagen';
      default: return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
    }
  };

  // Filtered services
  const filteredServices = useMemo(() => {
    return services.filter(service => {
      const matchesSearch = !searchTerm || 
        service.name.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesType = !selectedType || service.type === selectedType;
      
      const matchesStatus = !selectedStatus || service.status === selectedStatus;
      
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [services, searchTerm, selectedType, selectedStatus]);

  // Pagination logic
  const totalPages = itemsPerPage === -1 ? 1 : Math.ceil(filteredServices.length / itemsPerPage);
  const paginatedServices = useMemo(() => {
    if (itemsPerPage === -1) return filteredServices; // Show all
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredServices.slice(startIndex, endIndex);
  }, [filteredServices, currentPage, itemsPerPage]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedType, selectedStatus]);

  // Get unique service types for filter dropdown
  const availableTypes = useMemo(() => {
    if (!services || services.length === 0) return [];
    const types = Array.from(new Set(services.map(s => s.type)));
    return types.map(type => ({
      value: type,
      label: getServiceTypeLabel(type)
    }));
  }, [services]);

  // Get unique statuses for filter dropdown
  const availableStatuses = useMemo(() => {
    if (!services || services.length === 0) return [];
    const statuses = Array.from(new Set(services.map(s => s.status)));
    return statuses.map(status => ({
      value: status,
      label: getStatusLabel(status)
    }));
  }, [services]);

  // Calculate stats based on filtered services
  const activeServices = filteredServices.filter(s => s.status === 'ACTIVE').length;
  const pendingServices = filteredServices.filter(s => s.status === 'PENDING').length;
  const expiringSoon = filteredServices.filter(s => {
    const expiryDate = new Date(s.expiresAt);
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    return expiryDate <= thirtyDaysFromNow && s.status === 'ACTIVE';
  }).length;

  // Clear all filters
  const clearFilters = () => {
    setSearchTerm('');
    setSelectedType('');
    setSelectedStatus('');
  };

  // Check if any filters are active
  const hasActiveFilters = searchTerm || selectedType || selectedStatus;

  const sidebarItems = GeneralNavigation();
  const quickActions = GeneralQuickActions();

  return (
    <CPLayout
      title="Services"
      description="Verwalten Sie Ihre Services, Server und Produkte"
      sidebarItems={sidebarItems}
      quickActions={quickActions}
    >
      <div className="space-y-8">
        {/* Error Display */}
        {errors.any && (
          <div className="bg-red-900/20 border border-red-700/50 rounded-2xl p-6">
            <h3 className="text-red-400 font-semibold mb-2">Fehler beim Laden der Daten</h3>
            {errors.messages.map((error, index) => (
              <p key={index} className="text-red-300 text-sm">{error}</p>
            ))}
          </div>
        )}

        {/* Service Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Aktive Services"
            value={loading.any ? '...' : activeServices}
            subtitle="Laufende Services"
            icon={CheckCircleIcon}
            color="green"
            loading={loading.any}
            error={!!errors.any}
          />
          
          <StatCard
            title="Ausstehende Services"
            value={loading.any ? '...' : pendingServices}
            subtitle="In Bearbeitung"
            icon={ClockIcon}
            color="yellow"
            loading={loading.any}
            error={!!errors.any}
          />
          
          <StatCard
            title="Läuft bald ab"
            value={loading.any ? '...' : expiringSoon}
            subtitle="In den nächsten 30 Tagen"
            icon={ExclamationTriangleIcon}
            color="red"
            loading={loading.any}
            error={!!errors.any}
          />
        </div>

        {/* Search and Filters */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl border border-gray-700/50 p-6 space-y-4">
          {/* Search */}
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Services durchsuchen..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-700/50 border border-gray-600/50 rounded-xl text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          {/* Filters Row */}
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Type Filter */}
            <div className="flex-1 sm:max-w-xs">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="">Alle Typen</option>
                {availableTypes.length > 0 ? (
                  availableTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="VPS">Cloud Compute</option>
                    <option value="DEDICATED">Bare Metal</option>
                  </>
                )}
              </select>
            </div>

            {/* Status Filter */}
            <div className="flex-1 sm:max-w-xs">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="">Alle Status</option>
                {availableStatuses.length > 0 ? (
                  availableStatuses.map(status => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="ACTIVE">Aktiv</option>
                    <option value="PENDING">Ausstehend</option>
                    <option value="SUSPENDED">Gesperrt</option>
                    <option value="CANCELLED">Storniert</option>
                    <option value="EXPIRED">Abgelaufen</option>
                    <option value="PROVISIONING">Bereitstellung</option>
                    <option value="MAINTENANCE">Wartung</option>
                    <option value="TERMINATED">Beendet</option>
                    <option value="FAILED">Fehlgeschlagen</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Active Filters Display */}
          {hasActiveFilters && (
            <div className="mt-4 flex flex-wrap gap-2">
              {searchTerm && (
                <span className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-900/30 border border-indigo-700/50 rounded-lg text-indigo-300 text-sm">
                  <MagnifyingGlassIcon className="w-4 h-4" />
                  Suche: &quot;{searchTerm}&quot;
                  <button
                    onClick={() => setSearchTerm('')}
                    className="hover:text-indigo-200"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </span>
              )}
              {selectedType && (
                <span className="inline-flex items-center gap-2 px-3 py-1 bg-blue-900/30 border border-blue-700/50 rounded-lg text-blue-300 text-sm">
                  <FunnelIcon className="w-4 h-4" />
                  Typ: {getServiceTypeLabel(selectedType)}
                  <button
                    onClick={() => setSelectedType('')}
                    className="hover:text-blue-200"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </span>
              )}
              {selectedStatus && (
                <span className="inline-flex items-center gap-2 px-3 py-1 bg-green-900/30 border border-green-700/50 rounded-lg text-green-300 text-sm">
                  <FunnelIcon className="w-4 h-4" />
                  Status: {getStatusLabel(selectedStatus)}
                  <button
                    onClick={() => setSelectedStatus('')}
                    className="hover:text-green-200"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </span>
              )}
            </div>
          )}
           {/* Clear Filters */}
           {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                icon={XMarkIcon}
                className="whitespace-nowrap self-start sm:self-auto"
              >
                Filter zurücksetzen
              </Button>
            )}
        </div>

        {/* Services List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <h3 className="text-xl font-semibold text-gray-100">
              Services {hasActiveFilters && `(${filteredServices.length} von ${services.length})`}
            </h3>
            
            {/* Items per page selector */}
            {filteredServices.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-400">Anzeigen:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value={5}>5 pro Seite</option>
                  <option value={10}>10 pro Seite</option>
                  <option value={25}>25 pro Seite</option>
                  <option value={50}>50 pro Seite</option>
                  <option value={-1}>Alle anzeigen</option>
                </select>
              </div>
            )}
          </div>

          {loading.any ? (
            <LoadingState message="Ihre Services werden geladen..." />
          ) : errors.any ? (
            <ErrorState 
              error={errors.any ? 'Fehler beim Laden der Services' : ''} 
              onRetry={() => window.location.reload()}
            />
          ) : filteredServices.length === 0 ? (
            <EmptyState
              title={hasActiveFilters ? "Keine Services gefunden" : "Keine Services gefunden"}
              description={
                hasActiveFilters 
                  ? "Keine Services entsprechen den aktuellen Filterkriterien. Versuchen Sie andere Suchbegriffe oder Filter."
                  : "Sie haben noch keine Services. Buchen Sie einen neuen Service, um zu starten."
              }
              icon={
                <ServerIcon className="w-12 h-12 mx-auto text-gray-400" />
              }
              action={
                hasActiveFilters ? {
                  label: 'Filter zurücksetzen',
                  onClick: clearFilters
                } : {
                  label: 'Service bestellen',
                  href: '/cp/services/new'
                }
              }
            />
          ) : (
            <>
              {/* Service Cards */}
              <div className="space-y-4">
                {paginatedServices.map((service) => {
                  const isExpiringSoon = new Date(service.expiresAt) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
                  return (
                    <div 
                      key={service.id} 
                      className="bg-gray-800/50 backdrop-blur-lg rounded-xl border border-gray-700/50 p-6 hover:border-gray-600/50 transition-all"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* Left side - Service Info */}
                        <div className="flex-1 space-y-3">
                          {/* Service Name and Status Indicator */}
                          <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full ${
                              service.status === 'ACTIVE' ? 'bg-green-400' : 
                              service.status === 'PENDING' ? 'bg-yellow-400' : 
                              'bg-red-400'
                            }`}></div>
                            <h4 className="text-lg font-semibold text-gray-100">{service.name}</h4>
                          </div>
                          
                          {/* Service Details */}
                          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                            <div className="flex items-center gap-2">
                              <ServerIcon className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-300">{getServiceTypeLabel(service.type)}</span>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <StatusIndicator status={service.status} />
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <ClockIcon className="w-4 h-4 text-gray-400" />
                              <span className={`text-gray-300 ${isExpiringSoon ? 'text-yellow-400 font-medium' : ''}`}>
                                {formatDate(service.expiresAt)}
                              </span>
                              {isExpiringSoon && service.status === 'ACTIVE' && (
                                <ExclamationTriangleIcon className="w-4 h-4 text-yellow-400" />
                              )}
                            </div>
                          </div>
                        </div>
                        
                        {/* Right side - Actions */}
                        <div className="flex items-center gap-3">
                          <Link href={`/cp/services/manage/${service.id}`}>
                            <Button variant="primary" icon={EyeIcon}>
                              Verwalten
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-700/50">
                  <div className="text-sm text-gray-400">
                    Zeige {((currentPage - 1) * itemsPerPage) + 1} bis {Math.min(currentPage * itemsPerPage, filteredServices.length)} von {filteredServices.length} Services
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                    >
                      Zurück
                    </Button>
                    
                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                        // Show first page, last page, current page, and pages around current
                        if (
                          page === 1 ||
                          page === totalPages ||
                          (page >= currentPage - 1 && page <= currentPage + 1)
                        ) {
                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                                currentPage === page
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                              }`}
                            >
                              {page}
                            </button>
                          );
                        } else if (
                          page === currentPage - 2 ||
                          page === currentPage + 2
                        ) {
                          return <span key={page} className="text-gray-500">...</span>;
                        }
                        return null;
                      })}
                    </div>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Weiter
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Expiring Soon Alert */}
        {expiringSoon > 0 && (
          <div className="bg-yellow-900/20 border border-yellow-700/50 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <ExclamationTriangleIcon className="w-6 h-6 text-yellow-400" />
              <h3 className="text-yellow-400 font-semibold">Services laufen bald ab</h3>
            </div>
            <p className="text-yellow-300 text-sm">
              {expiringSoon} Service{expiringSoon > 1 ? 's' : ''} läuft{expiringSoon > 1 ? 'en' : ''} 
              in den nächsten 30 Tagen ab. Verlängern Sie diese Services rechtzeitig.
            </p>
          </div>
        )}
      </div>
    </CPLayout>
  );
}

export default function ServicesPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ServicesPageContent />
    </Suspense>
  );
}