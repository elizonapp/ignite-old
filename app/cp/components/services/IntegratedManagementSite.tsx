"use client";
import { useState, useEffect } from "react";
import { 
    Activity, 
    Banknote, 
    CogIcon, 
    ListRestart, 
    Power, 
    Globe, 
    Loader2, 
    AlertTriangle,
    Server,
    FileText,
    Monitor,
    Network,
    HardDrive,
    Cpu,
    MemoryStick,
    Calendar,
    Clock,
    CheckCircle2,
    XCircle,
    Download,
    Settings,
    PowerOff,
    ChevronDown,
    Eye,
    UserPlus
} from "lucide-react";
import DashboardFormat from "../main/DashboardFormat";
import InfoModal from "../common/InfoModal";
import ServicePermissions from "./ServicePermissions";
import { Service, Invoice } from "@/lib/api-client";

// Modern color palette
const colors = {
    bg: "",
    card: "bg-gray-800 border border-gray-700 shadow-2xl",
    accent: "bg-gray-700 hover:bg-gray-600",
    button: "bg-blue-500 hover:bg-blue-600 hover:cursor-pointer",
    buttonDanger: "bg-red-500 hover:bg-red-600 hover:cursor-pointer",
    buttonSecondary: "bg-gray-700 hover:bg-gray-600 hover:cursor-pointer",
    buttonSuccess: "bg-green-600 hover:bg-green-700 hover:cursor-pointer",
    textPrimary: "text-gray-100",
    textSecondary: "text-gray-400",
};

interface ActivityLog {
    id: string;
    activityType: string;
    title: string;
    description?: string;
    createdAt: string;
}

interface IPAssignment {
    id: string;
    ipAddress: string;
    assignedAt: string;
    ipv4Block: {
        name: string;
        datacenter: string;
    };
}

const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE', { 
        day: '2-digit', 
        month: 'long', 
        year: 'numeric' 
    });
};

const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('de-DE', { 
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
        ACTIVE: { bg: 'bg-green-700/30', text: 'text-green-400', icon: <CheckCircle2 className="w-4 h-4" /> },
        PENDING: { bg: 'bg-yellow-700/30', text: 'text-yellow-400', icon: <Clock className="w-4 h-4" /> },
        SUSPENDED: { bg: 'bg-red-700/30', text: 'text-red-400', icon: <XCircle className="w-4 h-4" /> },
        CANCELLED: { bg: 'bg-gray-700/30', text: 'text-gray-400', icon: <XCircle className="w-4 h-4" /> },
        EXPIRED: { bg: 'bg-orange-700/30', text: 'text-orange-400', icon: <XCircle className="w-4 h-4" /> },
    };
    const style = statusMap[status] || statusMap.PENDING;
    return (
        <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${style.bg} ${style.text} font-semibold text-sm`}>
            {style.icon}
            {status}
        </span>
    );
};

interface IntegratedManagementSiteProps {
    serviceId: string;
    serviceData?: Service;
}

export default function IntegratedManagementSite({ serviceId, serviceData }: IntegratedManagementSiteProps) {
    const [service, setService] = useState<Service | null>(serviceData || null);
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [activities, setActivities] = useState<ActivityLog[]>([]);
    const [ipAddresses, setIpAddresses] = useState<IPAssignment[]>([]);
    const [loading, setLoading] = useState(!serviceData);
    const [error, setError] = useState<string | null>(null);

    const [settingsModalOpen, setSettingsModalOpen] = useState(false);
    const [permissionsModalOpen, setPermissionsModalOpen] = useState(false);
    const [invoicesModalOpen, setInvoicesModalOpen] = useState(false);
    const [restartModalOpen, setRestartModalOpen] = useState(false);
    const [powerOffModalOpen, setPowerOffModalOpen] = useState(false);
    const [consoleModalOpen, setConsoleModalOpen] = useState(false);
    const [autoRenewModalOpen, setAutoRenewModalOpen] = useState(false);
    
    // Lade Service-Daten
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                setError(null);

                if (!serviceData) {
                    const serviceRes = await fetch(`/api/services/${serviceId}`);
                    if (serviceRes.ok) {
                        const serviceData = await serviceRes.json();
                        setService(serviceData.service);
                    } else {
                        throw new Error('Service konnte nicht geladen werden');
                    }
                }

                const invoicesRes = await fetch('/api/invoices');
                if (invoicesRes.ok) {
                    const invoicesData = await invoicesRes.json();
                    const serviceInvoices = invoicesData.invoices.filter((inv: Invoice) => 
                        inv.description.includes(serviceId) || inv.description.includes(service?.name || '')
                    );
                    setInvoices(serviceInvoices);
                }

                const ipRes = await fetch(`/api/user/ipv4/assignments?serviceId=${serviceId}`);
                if (ipRes.ok) {
                    const ipData = await ipRes.json();
                    setIpAddresses(ipData.assignments || []);
                }

                try {
                    const activityRes = await fetch('/api/account/activities?limit=10');
                    if (activityRes.ok) {
                        const activityData = await activityRes.json();
                        const serviceActivities = activityData.activities?.filter((act: ActivityLog) => 
                            act.description?.includes(serviceId) || 
                            act.description?.includes(service?.name || '') ||
                            act.activityType.includes('SERVICE')
                        ) || [];
                        setActivities(serviceActivities.slice(0, 10));
                    }
                } catch (actError) {
                    console.log('Activities API nicht verfügbar:', actError);
                }

            } catch (err) {
                console.error('Fehler beim Laden der Daten:', err);
                setError(err instanceof Error ? err.message : 'Ein Fehler ist aufgetreten');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [serviceId, serviceData, service?.name]);

    // Popover Handler für verschiedene Aktionen
    const showServerRestartModal = () => {
        setRestartModalOpen(true);
    };

    const showPowerOffModal = () => {
        setPowerOffModalOpen(true);
    };

    const showProxmoxConsoleModal = () => {
        setConsoleModalOpen(true);
    };

    const showSettingsModal = () => {
        setSettingsModalOpen(true);
    };

    const showDisableAutoRenewModal = () => {
        setAutoRenewModalOpen(true);
    };

    const showPermissionsModal = () => {
        setPermissionsModalOpen(true);
    };

    const showInvoicesModal = () => {
        setInvoicesModalOpen(true);
    };

    if (error) {
        return (
            <div className={`${colors.bg}`}>
                <div className="w-full">
                    <DashboardFormat>
                        <div className={`${colors.card} rounded-3xl p-10 backdrop-blur-lg`}>
                            <div className="flex items-center gap-3 text-red-400 mb-4">
                                <AlertTriangle className="w-8 h-8" />
                                <h2 className="text-2xl font-bold">Fehler beim Laden</h2>
                            </div>
                            <p className={colors.textSecondary}>{error}</p>
                            <button 
                                onClick={() => window.location.reload()}
                                className={`${colors.button} mt-6 text-white px-6 py-3 rounded-xl font-semibold shadow-lg`}
                            >
                                Seite neu laden
                            </button>
                        </div>
                    </DashboardFormat>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className={`${colors.bg}`}>
                <div className="w-full">
                    <DashboardFormat>
                        <div className={`${colors.card} rounded-3xl p-10 backdrop-blur-lg flex items-center justify-center min-h-[400px]`}>
                            <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
                        </div>
                    </DashboardFormat>
                </div>
            </div>
        );
    }

    const config = service?.configuration && typeof service.configuration === 'string' 
        ? JSON.parse(service.configuration) 
        : service?.configuration || {};

    const unpaidInvoices = invoices.filter(inv => inv.status === 'UNPAID' || inv.status === 'OVERDUE');
    const isActive = service?.status === 'ACTIVE';

    return (
        <div className={`${colors.bg}`}>
            <div className="w-full">
                <DashboardFormat>
            {/* Service Info */}
            <div className="mb-8">
                <h3 className="text-2xl font-semibold text-gray-100 mb-3">{service?.name}</h3>
                <div className="flex items-center gap-4 mb-4">
                            {service && getStatusBadge(service.status)}
                    <span className="text-sm text-gray-400">Service ID: <span className="font-mono text-blue-400">{serviceId}</span></span>
                        </div>
                <p className="text-gray-400">
                    Hier finden Sie alle wichtigen Informationen und Aktionen für Ihren Service.
                </p>
                    </div>
                    
            {/* Service Details als Text */}
            <div className="mb-8 space-y-3">
                <div className="flex items-center gap-3 text-gray-300">
                    <Server className="w-5 h-5 text-gray-400" />
                    <span className="text-gray-400">Typ:</span>
                    <span className="font-semibold">{service?.type}</span>
                                </div>
                <div className="flex items-center gap-3 text-gray-300">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <span className="text-gray-400">Erstellt am:</span>
                    <span className="font-semibold">{service?.createdAt && formatDate(service.createdAt)}</span>
                            </div>
                <div className="flex items-center gap-3 text-gray-300">
                    <Clock className="w-5 h-5 text-gray-400" />
                    <span className="text-gray-400">Läuft ab am:</span>
                    <span className="font-semibold">{service?.expiresAt && formatDate(service.expiresAt)}</span>
                        </div>
                <div className="flex items-center gap-3 text-gray-300">
                    <CheckCircle2 className="w-5 h-5 text-gray-400" />
                    <span className="text-gray-400">Auto-Renewal:</span>
                    <span className={`font-semibold ${service?.autoRenew ? 'text-green-400' : 'text-red-400'}`}>
                        {service?.autoRenew ? 'Aktiv' : 'Inaktiv'}
                    </span>
                                </div>
                {config.monthlyPrice && (
                    <div className="bg-gray-700/30 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <Banknote className="w-4 h-4 text-green-400" />
                            <span className="text-xs text-gray-400">Monatlich</span>
                        </div>
                        <p className="text-sm font-semibold text-green-400">{config.monthlyPrice}</p>
                    </div>
                )}

                {ipAddresses.length > 0 && (
                    <div className="bg-gray-700/30 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <Globe className="w-4 h-4 text-cyan-400" />
                            <span className="text-xs text-gray-400">IP-Adressen</span>
                        </div>
                        <p className="text-sm font-semibold text-cyan-400">{ipAddresses.length}x zugewiesen</p>
                    </div>
                )}

                {unpaidInvoices.length > 0 && (
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle className="w-4 h-4 text-red-400" />
                            <span className="text-xs text-red-400">Offen</span>
                        </div>
                        <p className="text-sm font-semibold text-red-400">{unpaidInvoices.length}x Rechnung</p>
                    </div>
                )}
            </div>

            {/* Action Buttons */}
            <div className="border-t border-gray-700 pt-6 mt-8">
                <h3 className="text-lg font-semibold text-gray-200 mb-4">Verfügbare Aktionen</h3>
                <div className="flex flex-wrap gap-3">
                    <button
                        onClick={showServerRestartModal}
                        disabled={!isActive}
                        className={`${colors.button} text-white px-6 py-3 rounded-xl font-semibold shadow-lg flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        <ListRestart className="w-5 h-5" />
                        Server neu starten
                    </button>
                <button
                    onClick={showPowerOffModal}
                    disabled={!isActive}
                        className={`${colors.buttonDanger} text-white px-6 py-3 rounded-xl font-semibold shadow-lg flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        <PowerOff className="w-5 h-5" />
                        Server ausschalten
                    </button>
                    <button
                        onClick={showProxmoxConsoleModal}
                        className={`${colors.buttonSecondary} text-white px-6 py-3 rounded-xl font-semibold shadow-lg flex items-center gap-2`}
                    >
                        <Monitor className="w-5 h-5" />
                        Proxmox Console
                    </button>
                    <button
                        onClick={async () => {
                            try {
                                const datacenterId = config.proxmox?.datacenterId || config.datacenterId;
                                const vmid = config.proxmox?.vmid || config.vmid;
                                
                                if (!datacenterId || !vmid) {
                                    console.error('Missing datacenter ID or VM ID');
                                    return;
                                }
                                
                                // Fetch datacenter info to get the URL from database
                                const response = await fetch('/api/admin/proxmox');
                                if (response.ok) {
                                    const data = await response.json();
                                    const datacenter = data.datacenters?.find((dc: any) => dc.id === datacenterId);
                                    
                                    if (datacenter) {
                                        const proxmoxUrl = datacenter.url.replace(/\/$/, '');
                                        const node = config.node || config.proxmox?.node || 'pve';
                                        const vmType = service?.type?.toLowerCase() === 'lxc' ? 'lxc' : 'qemu';
                                        window.open(`${proxmoxUrl}/#v1:0:=node/${node}/${vmType}/${vmid}`, '_blank');
                                    } else {
                                        console.error('Datacenter not found');
                                    }
                                }
                            } catch (error) {
                                console.error('Error opening Proxmox host:', error);
                            }
                        }}
                        disabled={!(config.proxmox?.vmid || config.vmid)}
                        className={`${colors.buttonSuccess} text-white px-6 py-3 rounded-xl font-semibold shadow-lg flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        <Globe className="w-5 h-5" />
                        Proxmox Host öffnen
                    </button>
                    <button
                        onClick={showSettingsModal}
                        className={`${colors.buttonSecondary} text-white px-6 py-3 rounded-xl font-semibold shadow-lg flex items-center gap-2`}
                    >
                        <Settings className="w-5 h-5" />
                        Einstellungen
                    </button>
                    <button
                        onClick={showPermissionsModal}
                        className={`${colors.buttonSecondary} text-white px-6 py-3 rounded-xl font-semibold shadow-lg flex items-center gap-2`}
                    >
                        <UserPlus className="w-5 h-5" />
                        Berechtigungen
                    </button>
                    <button
                        onClick={showInvoicesModal}
                        className={`${colors.buttonSuccess} text-white px-6 py-3 rounded-xl font-semibold shadow-lg flex items-center gap-2`}
                    >
                        <Banknote className="w-5 h-5" />
                        Alle Rechnungen
                    </button>
                        </div>
                    </div>
        </DashboardFormat>
                        </div>
            {/* Server Restart Modal */}
            <InfoModal
                isOpen={restartModalOpen}
                onClose={() => setRestartModalOpen(false)}
                title="Server neu starten"
                icon={<ListRestart className="w-7 h-7 text-blue-400" />}
            >
                <div className="space-y-6">
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                        <p className="text-gray-300 leading-relaxed">
                            Diese Funktion startet Ihren Server <span className="font-semibold text-blue-400">{service?.name}</span> neu.
                        </p>
                    </div>

                            <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3">Was passiert beim Neustart?</h4>
                        <div className="space-y-3">
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <CheckCircle2 className="w-5 h-5 text-green-400 mt-0.5" />
                                <div>
                                    <p className="text-gray-300">Alle laufenden Prozesse werden sauber beendet</p>
                                </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <CheckCircle2 className="w-5 h-5 text-green-400 mt-0.5" />
                                <div>
                                    <p className="text-gray-300">Der Server wird neu gebootet</p>
                            </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <Clock className="w-5 h-5 text-yellow-400 mt-0.5" />
                                <div>
                                    <p className="text-gray-300">Ausfallzeit: ca. 2-5 Minuten</p>
                                </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <CheckCircle2 className="w-5 h-5 text-green-400 mt-0.5" />
                                <div>
                                    <p className="text-gray-300">Alle Dienste starten automatisch neu</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3">Service-Informationen</h4>
                        <div className="bg-gray-700/50 rounded-xl p-4 space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Service:</span>
                                <span className="font-semibold text-gray-100">{service?.name}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">VM ID:</span>
                                <span className="font-mono font-semibold text-blue-400">{config.vmid || 'Nicht verfügbar'}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Aktueller Status:</span>
                                {service && getStatusBadge(service.status)}
                            </div>
                        </div>
                    </div>
                </div>
            </InfoModal>
            {/* Power Off Modal */}
            <InfoModal
                isOpen={powerOffModalOpen}
                onClose={() => setPowerOffModalOpen(false)}
                title="Server ausschalten"
                icon={<PowerOff className="w-7 h-7 text-red-400" />}
            >
                <div className="space-y-6">
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5" />
                            <p className="text-gray-300 leading-relaxed">
                                Diese Funktion fährt Ihren Server <span className="font-semibold text-red-400">{service?.name}</span> herunter.
                            </p>
                        </div>
                    </div>

                            <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3">Was passiert beim Ausschalten?</h4>
                        <div className="space-y-3">
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <XCircle className="w-5 h-5 text-red-400 mt-0.5" />
                                <div>
                                    <p className="text-gray-300">Alle laufenden Prozesse werden gestoppt</p>
                                </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <XCircle className="w-5 h-5 text-red-400 mt-0.5" />
                                <div>
                                    <p className="text-gray-300">Der Service wird komplett unverfügbar</p>
                            </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <XCircle className="w-5 h-5 text-red-400 mt-0.5" />
                                <div>
                                    <p className="text-gray-300">Keine automatische Wiederherstellung</p>
                                </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <Settings className="w-5 h-5 text-yellow-400 mt-0.5" />
                                <div>
                                    <p className="text-gray-300">Manuelles Einschalten über Proxmox Console erforderlich</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3">Service-Informationen</h4>
                        <div className="bg-gray-700/50 rounded-xl p-4 space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Service:</span>
                                <span className="font-semibold text-gray-100">{service?.name}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">VM ID:</span>
                                <span className="font-mono font-semibold text-blue-400">{config.vmid || 'Nicht verfügbar'}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Typ:</span>
                                <span className="font-semibold text-gray-100">{service?.type}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </InfoModal>
            {/* Proxmox Console Modal */}
            <InfoModal
                isOpen={consoleModalOpen}
                onClose={() => setConsoleModalOpen(false)}
                title="Proxmox Console"
                icon={<Monitor className="w-7 h-7 text-purple-400" />}
            >
                <div className="space-y-6">
                    <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
                        <p className="text-gray-300 leading-relaxed">
                            Die Proxmox Console bietet direkten Zugriff auf die Verwaltungsoberfläche Ihrer virtuellen Maschine.
                        </p>
                    </div>

                    <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3">Funktionen der Console</h4>
                        <div className="space-y-3">
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <Monitor className="w-5 h-5 text-blue-400 mt-0.5" />
                                <div>
                                    <h5 className="font-semibold text-gray-100 mb-1">Shell-Zugriff</h5>
                                    <p className="text-sm text-gray-400">Direkter Zugriff auf die Kommandozeile Ihres Servers</p>
                                </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <CogIcon className="w-5 h-5 text-orange-400 mt-0.5" />
                                <div>
                                    <h5 className="font-semibold text-gray-100 mb-1">Hardware-Einstellungen</h5>
                                    <p className="text-sm text-gray-400">CPU, RAM, Festplatten und Netzwerk verwalten</p>
                                </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <Power className="w-5 h-5 text-green-400 mt-0.5" />
                                <div>
                                    <h5 className="font-semibold text-gray-100 mb-1">Server-Steuerung</h5>
                                    <p className="text-sm text-gray-400">Ein/Aus/Neustart direkt aus der Console</p>
                                </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <Activity className="w-5 h-5 text-yellow-400 mt-0.5" />
                                <div>
                                    <h5 className="font-semibold text-gray-100 mb-1">Live-Monitoring</h5>
                                    <p className="text-sm text-gray-400">Echtzeit-Überwachung von CPU, RAM und Netzwerk</p>
                                </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <Download className="w-5 h-5 text-purple-400 mt-0.5" />
                                <div>
                                    <h5 className="font-semibold text-gray-100 mb-1">Snapshot-Verwaltung</h5>
                                    <p className="text-sm text-gray-400">Backups erstellen und wiederherstellen</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3">Server-Details</h4>
                        <div className="bg-gray-700/50 rounded-xl p-4 space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Service:</span>
                                <span className="font-semibold text-gray-100">{service?.name}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">VM ID:</span>
                                <span className="font-mono font-semibold text-blue-400">{config.vmid || 'Nicht verfügbar'}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Typ:</span>
                                <span className="font-semibold text-gray-100">{service?.type}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Status:</span>
                                        {service && getStatusBadge(service.status)}
                                    </div>
                                </div>
                    </div>
                </div>
            </InfoModal>
            {/* Auto-Renewal Modal */}
            <InfoModal
                isOpen={autoRenewModalOpen}
                onClose={() => setAutoRenewModalOpen(false)}
                title="Auto-Renewal"
                icon={<CheckCircle2 className="w-7 h-7 text-green-400" />}
            >
                <div className="space-y-6">
                    <div className={`${service?.autoRenew ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'} border rounded-xl p-4`}>
                        <p className="text-gray-300 leading-relaxed">
                            Die automatische Verlängerung für <span className="font-semibold text-blue-400">{service?.name}</span> ist aktuell{' '}
                            <span className={`font-semibold ${service?.autoRenew ? 'text-green-400' : 'text-red-400'}`}>
                                {service?.autoRenew ? 'AKTIV' : 'INAKTIV'}
                            </span>.
                        </p>
                    </div>

                                    <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3">Was ist Auto-Renewal?</h4>
                        <div className="space-y-3">
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <CheckCircle2 className="w-5 h-5 text-green-400 mt-0.5" />
                                <div>
                                    <p className="text-gray-300">Automatische Verlängerung vor Ablauf des Services</p>
                                    </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <CheckCircle2 className="w-5 h-5 text-green-400 mt-0.5" />
                                    <div>
                                    <p className="text-gray-300">Keine Unterbrechung des Services</p>
                                    </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <Banknote className="w-5 h-5 text-yellow-400 mt-0.5" />
                                    <div>
                                    <p className="text-gray-300">Automatische Rechnung wird erstellt</p>
                                    </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-xl p-4 flex items-start gap-3">
                                <Banknote className="w-5 h-5 text-yellow-400 mt-0.5" />
                                    <div>
                                    <p className="text-gray-300">Zahlung per hinterlegter Zahlungsmethode</p>
                                    </div>
                            </div>
                        </div>
                    </div>

                                    <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3">Aktueller Status</h4>
                        <div className="bg-gray-700/50 rounded-xl p-4 space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Service:</span>
                                <span className="font-semibold text-gray-100">{service?.name}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Auto-Renewal:</span>
                                            <span className={`px-3 py-1 rounded-lg text-sm font-bold ${
                                                service?.autoRenew 
                                                    ? 'bg-green-700/30 text-green-400' 
                                                    : 'bg-red-700/30 text-red-400'
                                            }`}>
                                    {service?.autoRenew ? 'Aktiv ✓' : 'Inaktiv ✗'}
                                            </span>
                            </div>
                            {config.monthlyPrice && (
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-400">Monatlicher Preis:</span>
                                    <span className="font-semibold text-green-400">{config.monthlyPrice}</span>
                                </div>
                                            )}
                                        </div>
                                    </div>

                    {!service?.autoRenew && (
                        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
                            <div className="flex items-start gap-3">
                                <AlertTriangle className="w-5 h-5 text-yellow-400 mt-0.5" />
                                    <div>
                                    <h5 className="font-semibold text-yellow-400 mb-1">Wichtiger Hinweis</h5>
                                    <p className="text-sm text-gray-300">
                                        Da Auto-Renewal deaktiviert ist, müssen Sie den Service manuell verlängern, 
                                        um eine Unterbrechung zu vermeiden.
                                    </p>
                                    </div>
                                </div>
                        </div>
                    )}
                </div>
            </InfoModal>
            {/* Settings Modal */}
            <InfoModal
                isOpen={settingsModalOpen}
                onClose={() => setSettingsModalOpen(false)}
                title="Service-Einstellungen"
                icon={<Settings className="w-7 h-7 text-blue-400" />}
            >
                <div className="space-y-6">
                    {/* Allgemeine Informationen */}
                    <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3 flex items-center gap-2">
                            <Server className="w-5 h-5 text-blue-400" />
                            Allgemeine Informationen
                        </h4>
                        <div className="bg-gray-700/50 rounded-xl p-4 space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Service-Name:</span>
                                <span className="font-semibold text-gray-100">{service?.name}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Service-ID:</span>
                                <span className="font-mono font-semibold text-blue-400">{serviceId}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Typ:</span>
                                <span className="font-semibold text-gray-100">{service?.type}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Status:</span>
                                {service && getStatusBadge(service.status)}
                            </div>
                        </div>
                    </div>

                    {/* Laufzeit & Abrechnung */}
                    <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3 flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-purple-400" />
                            Laufzeit & Abrechnung
                        </h4>
                        <div className="bg-gray-700/50 rounded-xl p-4 space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Erstellt am:</span>
                                <span className="font-semibold text-gray-100">
                                    {service?.createdAt && formatDate(service.createdAt)}
                                </span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Läuft ab am:</span>
                                <span className="font-semibold text-gray-100">
                                    {service?.expiresAt && formatDate(service.expiresAt)}
                                </span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-400">Auto-Renewal:</span>
                                <span className={`px-3 py-1 rounded-lg text-sm font-bold ${
                                    service?.autoRenew 
                                        ? 'bg-green-700/30 text-green-400' 
                                        : 'bg-red-700/30 text-red-400'
                                }`}>
                                    {service?.autoRenew ? 'Aktiv ✓' : 'Inaktiv ✗'}
                                </span>
                            </div>
                            {config.monthlyPrice && (
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-400">Monatlicher Preis:</span>
                                    <span className="font-semibold text-green-400">{config.monthlyPrice}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Hardware-Konfiguration */}
                                            {config.vmid && (
                                                <div>
                            <h4 className="text-lg font-semibold text-gray-100 mb-3 flex items-center gap-2">
                                <Cpu className="w-5 h-5 text-orange-400" />
                                Hardware-Konfiguration
                            </h4>
                            <div className="bg-gray-700/50 rounded-xl p-4 space-y-3">
                                {config.vmid && (
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-400">VM ID:</span>
                                        <span className="font-mono font-semibold text-blue-400">{config.vmid}</span>
                                                </div>
                                            )}
                                            {config.cores && (
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-400">CPU Kerne:</span>
                                        <span className="font-semibold text-gray-100">{config.cores}</span>
                                                </div>
                                            )}
                                            {config.memory && (
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-400">RAM:</span>
                                        <span className="font-semibold text-gray-100">{config.memory} MB</span>
                                                </div>
                                            )}
                                            {config.disk && (
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-400">Speicher:</span>
                                        <span className="font-semibold text-gray-100">{config.disk} GB</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                </div>
            </InfoModal>
            {/* Permissions Modal */}
            <InfoModal
                isOpen={permissionsModalOpen}
                onClose={() => setPermissionsModalOpen(false)}
                title="Berechtigungsverwaltung"
                icon={<UserPlus className="w-7 h-7 text-purple-400" />}
            >
                <div className="space-y-6">
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                        <p className="text-gray-300 leading-relaxed">
                            Verwalten Sie Benutzerzugriffe für <span className="font-semibold text-blue-400">{service?.name}</span>
                        </p>
                    </div>

                    {/* Benutzer hinzufügen */}
                    <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3 flex items-center gap-2">
                            <UserPlus className="w-5 h-5 text-purple-400" />
                            Neuen Benutzer einladen
                        </h4>
                        <div className="bg-gray-700/50 rounded-xl p-4">
                            <div className="space-y-3">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-2">E-Mail-Adresse</label>
                                    <input
                                        type="email"
                                        className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-gray-100 focus:outline-none focus:border-blue-500"
                                        placeholder="benutzer@example.com"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-2">Berechtigungsstufe</label>
                                    <select className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-gray-100 focus:outline-none focus:border-blue-500">
                                        <option value="view">Ansehen - Nur lesender Zugriff</option>
                                        <option value="manage">Verwalten - Einstellungen ändern</option>
                                        <option value="restart">Neustart - Server steuern</option>
                                        <option value="full">Vollzugriff - Alle Rechte</option>
                                    </select>
                                </div>
                                <button className="w-full bg-purple-600 hover:bg-purple-500 text-white px-4 py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2">
                                    <UserPlus className="w-5 h-5" />
                                    Benutzer einladen
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Berechtigungstypen Info */}
                    <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3">Berechtigungstypen</h4>
                        <div className="space-y-2">
                            <div className="bg-gray-700/50 rounded-lg p-3 flex items-center gap-3">
                                <Eye className="w-4 h-4 text-blue-400" />
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-gray-100">Ansehen</p>
                                    <p className="text-xs text-gray-400">Nur lesender Zugriff</p>
                                </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-lg p-3 flex items-center gap-3">
                                <CogIcon className="w-4 h-4 text-yellow-400" />
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-gray-100">Verwalten</p>
                                    <p className="text-xs text-gray-400">Einstellungen ändern</p>
                                </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-lg p-3 flex items-center gap-3">
                                <Power className="w-4 h-4 text-orange-400" />
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-gray-100">Neustart</p>
                                    <p className="text-xs text-gray-400">Server steuern</p>
                                </div>
                            </div>
                            <div className="bg-gray-700/50 rounded-lg p-3 flex items-center gap-3">
                                <CheckCircle2 className="w-4 h-4 text-green-400" />
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-gray-100">Vollzugriff</p>
                                    <p className="text-xs text-gray-400">Alle Rechte</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Aktuelle Berechtigungen */}
                    <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3">Aktive Berechtigungen</h4>
                        <div className="bg-gray-700/50 rounded-xl p-6 text-center">
                            <UserPlus className="w-12 h-12 text-gray-500 mx-auto mb-3" />
                            <p className="text-gray-400">Keine Berechtigungen vergeben</p>
                            <p className="text-sm text-gray-500 mt-2">Laden Sie Benutzer über das Formular oben ein</p>
                        </div>
                    </div>
                </div>
            </InfoModal>
            {/* Invoices Modal */}
            <InfoModal
                isOpen={invoicesModalOpen}
                onClose={() => setInvoicesModalOpen(false)}
                title="Rechnungen"
                icon={<Banknote className="w-7 h-7 text-green-400" />}
            >
                        <div className="space-y-6">
                    {/* Statistik */}
                    <div className="grid grid-cols-3 gap-4">
                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                            <div className="text-2xl font-bold text-blue-400 mb-1">{invoices.length}</div>
                            <div className="text-sm text-gray-400">Gesamt</div>
                        </div>
                        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                            <div className="text-2xl font-bold text-red-400 mb-1">{unpaidInvoices.length}</div>
                            <div className="text-sm text-gray-400">Offen</div>
                        </div>
                        <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4">
                            <div className="text-2xl font-bold text-green-400 mb-1">
                                €{invoices.reduce((sum, inv) => sum + inv.amount, 0).toFixed(2)}
                            </div>
                            <div className="text-sm text-gray-400">Gesamt</div>
                        </div>
                    </div>

                    {/* Rechnungsliste */}
                    <div>
                        <h4 className="text-lg font-semibold text-gray-100 mb-3">Alle Rechnungen</h4>
                                {invoices.length > 0 ? (
                            <div className="space-y-3 max-h-96 overflow-y-auto">
                                {invoices.map((invoice) => (
                                            <div 
                                                key={invoice.id} 
                                        className={`bg-gray-700/50 rounded-xl p-4 border-l-4 ${
                                                    invoice.status === 'PAID' ? 'border-green-500' : 
                                                    invoice.status === 'OVERDUE' ? 'border-red-500' : 'border-yellow-500'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between mb-3">
                                            <div>
                                                <div className="font-semibold text-gray-100 mb-1">{invoice.number}</div>
                                                <div className="text-sm text-gray-400">{formatDate(invoice.createdAt)}</div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-xl font-bold text-green-400 mb-1">
                                                    €{invoice.amount.toFixed(2)}
                                                </div>
                                                <span className={`text-xs px-3 py-1 rounded-lg font-semibold ${
                                                        invoice.status === 'PAID' ? 'bg-green-700/30 text-green-400' :
                                                        invoice.status === 'OVERDUE' ? 'bg-red-700/30 text-red-400' :
                                                        'bg-yellow-700/30 text-yellow-400'
                                                    }`}>
                                                        {invoice.status === 'PAID' ? 'Bezahlt' : 
                                                         invoice.status === 'OVERDUE' ? 'Überfällig' : 'Offen'}
                                                    </span>
                                                </div>
                                        </div>
                                        {invoice.description && (
                                            <p className="text-sm text-gray-400 mb-3">{invoice.description}</p>
                                        )}
                                                    <button 
                                                        onClick={() => window.open(`/cp/invoices/${invoice.id}`, '_blank')}
                                            className="w-full bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                            Rechnung ansehen
                                            </button>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                            <div className="bg-gray-700/50 rounded-xl p-6 text-center">
                                <Banknote className="w-12 h-12 text-gray-500 mx-auto mb-3" />
                                <p className="text-gray-400">Keine Rechnungen vorhanden</p>
                                <p className="text-sm text-gray-500 mt-2">Rechnungen werden hier angezeigt</p>
                                    </div>
                                )}
                            </div>

                    {unpaidInvoices.length > 0 && (
                        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                            <div className="flex items-start gap-3">
                                <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5" />
                                <div>
                                    <h5 className="font-semibold text-red-400 mb-1">Offene Rechnungen</h5>
                                    <p className="text-sm text-gray-300">
                                        Sie haben {unpaidInvoices.length} offene Rechnung{unpaidInvoices.length > 1 ? 'en' : ''}. 
                                        Bitte begleichen Sie diese rechtzeitig, um eine Unterbrechung des Services zu vermeiden.
                                    </p>
                                        </div>
                                    </div>
                                </div>
                    )}
                            </div>
            </InfoModal>
        </div>
    );
}