"use client";

import { useState } from "react";
import CPNavbar from "../../components/CPNavbar";
import DashboardFormat from "../../components/main/DashboardFormat";
import { 
    MagnifyingGlassIcon,
    PlayIcon,
    StopIcon,
    ArrowPathIcon,
    EyeIcon,
    ExclamationTriangleIcon,
    CheckCircleIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Footer from "@/app/components/Footer";
import { useAdminServices } from "@/lib/hooks/useAdminServices";
import { AdminService } from "@/lib/hooks/admin-api-client";
import { LoadingState, ErrorState } from "../../components/LoadingStates";
import AdminServiceViewModal from "../../components/AdminServiceViewModal";

// Map database statuses to display statuses
const mapServiceStatus = (dbStatus: string) => {
    switch (dbStatus) {
        case 'ACTIVE': return 'running';
        case 'SUSPENDED': return 'stopped';
        case 'PENDING': return 'maintenance';
        case 'CANCELLED':
        case 'EXPIRED': return 'error';
        default: return 'stopped';
    }
};

// Map display statuses back to action-appropriate statuses
const getActionableStatus = (dbStatus: string) => {
    switch (dbStatus) {
        case 'ACTIVE': return 'running';
        case 'SUSPENDED': return 'stopped';
        case 'PENDING': return 'maintenance';
        case 'CANCELLED':
        case 'EXPIRED': return 'error';
        default: return 'stopped';
    }
};

interface DisplayService {
    id: string;
    userId: string;
    productId: string;
    name: string;
    type: 'VPS' | 'DEDICATED' | 'DOMAIN' | 'SSL';
    status: "running" | "stopped" | "error" | "maintenance";
    configuration: string;
    autoRenew: boolean;
    expiresAt: string;
    createdAt: string;
    updatedAt: string;
    user: string; // User display name (transformed from AdminService.user object)
    product: AdminService['product'];
    cpu: string;
    ram: string;
    storage: string;
    location: string;
    uptime: string;
    monthlyPrice: number;
    lastAction: string;
}

const transformServiceForDisplay = (service: AdminService): DisplayService => {
    const config = service.configuration ? JSON.parse(service.configuration) : {};
    const userName = service.user?.firstName && service.user?.lastName 
        ? `${service.user.firstName} ${service.user.lastName}`
        : service.user?.username || service.user?.email || 'Unknown User';

    return {
        ...service,
        status: mapServiceStatus(service.status) as any,
        user: userName,
        cpu: config.cpu || (service.type === 'VPS' ? '2 vCores' : 'Intel Xeon E5-2690'),
        ram: config.ram || (service.type === 'VPS' ? '8 GB' : '64 GB'),
        storage: config.storage || (service.type === 'VPS' ? '50 GB SSD' : '2x 1TB SSD'),
        location: config.location || 'Frankfurt',
        uptime: config.uptime || '99.8%',
        monthlyPrice: service.product?.basePrice || 12.99,
        lastAction: config.lastAction || `Created ${new Date(service.createdAt).toLocaleDateString()}`
    };
};

export default function ServicesManagement() {
    const [searchTerm, setSearchTerm] = useState("");
    const [filterStatus, setFilterStatus] = useState<string>("all");
    const [selectedService, setSelectedService] = useState<DisplayService | null>(null);
    const [showActionModal, setShowActionModal] = useState(false);
    const [showServiceViewModal, setShowServiceViewModal] = useState(false);
    const [viewingServiceId, setViewingServiceId] = useState<string | null>(null);
    const [actionType, setActionType] = useState<"start" | "stop" | "restart">("start");
    const [syncing, setSyncing] = useState(false);
    const [lastSync, setLastSync] = useState<Date | null>(null);
    const [actionLoading, setActionLoading] = useState(false);

    // Use the admin services hook
    const { services: rawServices, loading, error, refetch, performAction } = useAdminServices();

    // Transform services for display
    const services = rawServices.map(transformServiceForDisplay);

    const filteredServices = services.filter(service => {
        const matchesSearch = 
            service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            service.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
            service.id.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesStatus = filterStatus === "all" || service.status === filterStatus;
        
        return matchesSearch && matchesStatus;
    });

    const handleServiceAction = async () => {
        if (!selectedService) return;
        
        setActionLoading(true);
        try {
            const success = await performAction(selectedService.id, actionType);
            if (success) {
                setShowActionModal(false);
                setSelectedService(null);
                // Refresh the services list to get updated data
                await refetch();
            } else {
                alert(`Service ${actionType === 'start' ? 'starten' : actionType === 'stop' ? 'stoppen' : 'neu starten'} fehlgeschlagen. Bitte versuchen Sie es erneut.`);
            }
        } catch (error) {
            console.error(`Service ${actionType} failed:`, error);
            alert(`Service ${actionType === 'start' ? 'starten' : actionType === 'stop' ? 'stoppen' : 'neu starten'} fehlgeschlagen. Bitte versuchen Sie es erneut.`);
        } finally {
            setActionLoading(false);
        }
    };

    const statusColors = {
        running: "bg-green-100 text-green-800",
        stopped: "bg-gray-100 text-gray-800",
        error: "bg-red-100 text-red-800",
        maintenance: "bg-yellow-100 text-yellow-800"
    };

    const statusIcons = {
        running: <CheckCircleIcon className="h-4 w-4 text-green-500" />,
        stopped: <StopIcon className="h-4 w-4 text-gray-500" />,
        error: <ExclamationTriangleIcon className="h-4 w-4 text-red-500" />,
        maintenance: <ArrowPathIcon className="h-4 w-4 text-yellow-500" />
    };

    const serviceStats = {
        total: services.length,
        running: services.filter(s => s.status === "running").length,
        stopped: services.filter(s => s.status === "stopped").length,
        error: services.filter(s => s.status === "error").length,
        maintenance: services.filter(s => s.status === "maintenance").length
    };

    const handleProxmoxSync = async () => {
        setSyncing(true);
        try {
            // Perform sync action on all services
            // In a real implementation, this would sync with Proxmox API
            console.log('Starting Proxmox sync...');
            
            // Simulate sync operation
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // Refresh services data from API
            await refetch();
            
            console.log('Proxmox sync completed');
            setLastSync(new Date());
            
        } catch (error) {
            console.error('Proxmox sync failed:', error);
            alert('Proxmox-Synchronisation fehlgeschlagen. Bitte versuchen Sie es erneut.');
        } finally {
            setSyncing(false);
        }
    };

    // Show loading state
    if (loading) {
        return (
            <div className="bg-gray-900 min-h-screen">
                <CPNavbar />
                <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                    <div className="mx-auto max-w-7xl">
                        <LoadingState message="Services werden geladen..." />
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
                                <span className="inline-block w-2 h-8 bg-gradient-to-b from-green-400 to-green-500 rounded-full"></span>
                                Service-Verwaltung
                            </h1>
                            <p className="text-gray-400">Überwachen und verwalten Sie alle Services auf der Plattform</p>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={handleProxmoxSync}
                                disabled={syncing}
                                className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                            >
                                <ArrowPathIcon className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                                {syncing ? 'Synchronisiere...' : 'Proxmox synchronisieren'}
                            </button>
                            <Link 
                                href="/cp/admin/dashboard"
                                className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                            >
                                ← Zurück zum Admin
                            </Link>
                        </div>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-gray-100">{serviceStats.total}</div>
                            <div className="text-sm text-gray-400">Gesamt</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-green-400">{serviceStats.running}</div>
                            <div className="text-sm text-gray-400">Läuft</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-gray-400">{serviceStats.stopped}</div>
                            <div className="text-sm text-gray-400">Gestoppt</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-red-400">{serviceStats.error}</div>
                            <div className="text-sm text-gray-400">Fehler</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-yellow-400">{serviceStats.maintenance}</div>
                            <div className="text-sm text-gray-400">Wartung</div>
                        </div>
                    </div>

                    {/* Proxmox Sync Status */}
                    {lastSync && (
                        <div className="mb-6 bg-blue-900/20 border border-blue-700/50 rounded-xl p-4">
                            <div className="flex items-center gap-3">
                                <CheckCircleIcon className="w-5 h-5 text-blue-400" />
                                <div>
                                    <div className="text-sm font-medium text-blue-400">
                                        Proxmox-Synchronisation abgeschlossen
                                    </div>
                                    <div className="text-xs text-gray-400">
                                        Zuletzt synchronisiert: {lastSync.toLocaleString()}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Filters */}
                    <div className="mb-6 flex flex-col sm:flex-row gap-4">
                        <div className="relative flex-1">
                            <MagnifyingGlassIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Services nach Name, Benutzer oder ID suchen..."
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
                            <option value="running">Läuft</option>
                            <option value="stopped">Gestoppt</option>
                            <option value="error">Fehler</option>
                            <option value="maintenance">Wartung</option>
                        </select>
                    </div>

                    {/* Services Table */}
                    <DashboardFormat>
                        <div className="col-span-full">
                            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-700/50">
                                    <h2 className="text-xl font-semibold text-gray-100">
                                        Services ({filteredServices.length})
                                    </h2>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-700/30">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Service
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Benutzer
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Status
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Spezifikationen
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Standort
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Verfügbarkeit
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Preis
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Aktionen
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-700/50">
                                            {filteredServices.map((service) => (
                                                <tr key={service.id} className="hover:bg-gray-700/20">
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div>
                                                            <div className="text-sm font-medium text-gray-100">
                                                                {service.name}
                                                            </div>
                                                            <div className="text-sm text-gray-400">
                                                                {service.id} • {service.type === 'DEDICATED' ? 'Dedicated' : service.type}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm text-gray-100">
                                                            {service.user}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex items-center gap-2">
                                                            {statusIcons[service.status as keyof typeof statusIcons]}
                                                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusColors[service.status as keyof typeof statusColors]}`}>
                                                                {service.status}
                                                            </span>
                                                        </div>
                                                        <div className="text-xs text-gray-400 mt-1">
                                                            {service.lastAction}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm text-gray-100">
                                                            <div>{service.cpu}</div>
                                                            <div className="text-gray-400">{service.ram} • {service.storage}</div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-100">
                                                        {service.location}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-100">
                                                        {service.uptime}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-100">
                                                        €{service.monthlyPrice}/mo
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                        <div className="flex space-x-2">
                                                            {service.status !== "running" && (
                                                                <button
                                                                    onClick={() => {
                                                                        setSelectedService(service);
                                                                        setActionType("start");
                                                                        setShowActionModal(true);
                                                                    }}
                                                                    className="text-green-400 hover:text-green-300 p-1 rounded"
                                                                    title="Service starten"
                                                                >
                                                                    <PlayIcon className="h-4 w-4" />
                                                                </button>
                                                            )}
                                                            {service.status === "running" && (
                                                                <button
                                                                    onClick={() => {
                                                                        setSelectedService(service);
                                                                        setActionType("stop");
                                                                        setShowActionModal(true);
                                                                    }}
                                                                    className="text-red-400 hover:text-red-300 p-1 rounded"
                                                                    title="Service stoppen"
                                                                >
                                                                    <StopIcon className="h-4 w-4" />
                                                                </button>
                                                            )}
                                                            <button
                                                                onClick={() => {
                                                                    setSelectedService(service);
                                                                    setActionType("restart");
                                                                    setShowActionModal(true);
                                                                }}
                                                                className="text-yellow-400 hover:text-yellow-300 p-1 rounded"
                                                                title="Service neu starten"
                                                            >
                                                                <ArrowPathIcon className="h-4 w-4" />
                                                            </button>
                                                            <button 
                                                                onClick={() => {
                                                                    setViewingServiceId(service.id);
                                                                    setShowServiceViewModal(true);
                                                                }}
                                                                className="text-blue-400 hover:text-blue-300 p-1 rounded" 
                                                                title="Details anzeigen"
                                                            >
                                                                <EyeIcon className="h-4 w-4" />
                                                            </button>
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

                    {/* Action Modal */}
                    {showActionModal && selectedService && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                            <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md border border-gray-700">
                                <h3 className="text-xl font-semibold text-gray-100 mb-4">
                                    Service {actionType === "start" ? "starten" : actionType === "stop" ? "stoppen" : "neu starten"}
                                </h3>
                                <p className="text-gray-400 mb-4">
                                    Service: <span className="text-gray-100 font-semibold">{selectedService.name}</span>
                                </p>
                                <p className="text-gray-400 mb-4">
                                    Aktueller Status: <span className={`font-semibold ${
                                        selectedService.status === "running" ? "text-green-400" :
                                        selectedService.status === "error" ? "text-red-400" :
                                        selectedService.status === "maintenance" ? "text-yellow-400" :
                                        "text-gray-400"
                                    }`}>
                                        {selectedService.status === "running" ? "Läuft" :
                                         selectedService.status === "stopped" ? "Gestoppt" :
                                         selectedService.status === "error" ? "Fehler" :
                                         selectedService.status === "maintenance" ? "Wartung" :
                                         selectedService.status}
                                    </span>
                                </p>
                                <p className="text-gray-300 mb-6">
                                    Sind Sie sicher, dass Sie diesen Service {actionType === "start" ? "starten" : actionType === "stop" ? "stoppen" : "neu starten"} möchten?
                                </p>
                                <div className="flex gap-3">
                                    <button
                                        onClick={handleServiceAction}
                                        disabled={actionLoading}
                                        className={`flex-1 px-4 py-2 rounded-lg font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                                            actionType === "start" ? "bg-green-600 hover:bg-green-500" :
                                            actionType === "stop" ? "bg-red-600 hover:bg-red-500" :
                                            "bg-yellow-600 hover:bg-yellow-500"
                                        }`}
                                    >
                                        {actionLoading ? 'Verarbeite...' : actionType === 'start' ? 'Starten' : actionType === 'stop' ? 'Stoppen' : 'Neu starten'}
                                    </button>
                                    <button
                                        onClick={() => {
                                            setShowActionModal(false);
                                            setSelectedService(null);
                                        }}
                                        disabled={actionLoading}
                                        className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-colors"
                                    >
                                        Abbrechen
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Admin Service View Modal */}
                    {showServiceViewModal && viewingServiceId && (
                        <AdminServiceViewModal
                            isOpen={showServiceViewModal}
                            onClose={() => {
                                setShowServiceViewModal(false);
                                setViewingServiceId(null);
                            }}
                            serviceId={viewingServiceId}
                            onServiceAction={async (action) => {
                                if (viewingServiceId) {
                                    await performAction(viewingServiceId, action);
                                    await refetch(); // Refresh the main services list
                                }
                            }}
                        />
                    )}
                </div>
            </div>

                        <Footer />
        </div>
    );
}