"use client";

import { useState, useEffect } from "react";
import CPNavbar from "../../components/CPNavbar";
import DashboardFormat from "../../components/main/DashboardFormat";
import BoxWithNumber from "../../components/BoxWithNumber";
import { 
    UsersIcon, 
    ServerIcon, 
    CubeIcon, 
    CurrencyDollarIcon,
    ChartBarIcon,
    ExclamationTriangleIcon,
    ClipboardDocumentListIcon,
    TrashIcon,
    ChatBubbleLeftRightIcon,
    CogIcon,
    ShieldExclamationIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Footer from "@/app/components/Footer";
import { useApi } from "@/lib/hooks";
import { adminApiClient } from "@/lib/hooks/admin-api-client";
import SystemAlerts from "../../components/SystemAlerts";

interface Statistics {
    totalUsers: number;
    activeServices: number;
    totalProducts: number;
    monthlyRevenue: number;
    pendingTickets: number;
    systemHealth: number;
}

function StatsBoxes() {
    const { 
        data: statsData, 
        loading, 
        error,
        refetch
    } = useApi<{ statistics: Statistics }>(
        () => adminApiClient.getStatistics()
    );

    const stats = statsData?.statistics || {
        totalUsers: 0,
        activeServices: 0,
        totalProducts: 0,
        monthlyRevenue: 0,
        pendingTickets: 0,
        systemHealth: 0
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <BoxWithNumber 
                label="System Health" 
                text="Overall system performance" 
                number={stats.systemHealth}
                numberPosition="right"
                suffix="%"
                loading={loading}
                error={!!error}
                onReload={refetch}
            />
            <BoxWithNumber 
                label="Monthly Revenue" 
                text="Current month earnings" 
                number={stats.monthlyRevenue}
                numberPosition="right"
                prefix="€"
                loading={loading}
                error={!!error}
                onReload={refetch}
            />
            <BoxWithNumber 
                label="Pending Issues" 
                text="Requires attention" 
                number={stats.pendingTickets}
                numberPosition="right"
                loading={loading}
                error={!!error}
                onReload={refetch}
            />
            {error && (
                <div className="col-span-full bg-red-900/20 border border-red-700/50 rounded-2xl p-6 mb-8">
                    <div className="flex items-start gap-4">
                        <ExclamationTriangleIcon className="w-6 h-6 text-red-400 flex-shrink-0 mt-1" />
                        <div className="flex-1">
                            <h3 className="text-lg font-semibold text-red-400 mb-2">
                                Fehler beim Laden der Statistiken
                            </h3>
                            <p className="text-gray-300 mb-4">
                                {error}
                            </p>
                            <button
                                onClick={refetch}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
                            >
                                Erneut versuchen
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function AdminDashboard() {
    // For admin sections, we need stats, so fetch once for those
    const { data: statsData } = useApi<{ statistics: Statistics }>(
        () => adminApiClient.getStatistics()
    );

    const stats = statsData?.statistics || {
        totalUsers: 0,
        activeServices: 0,
        totalProducts: 0,
        monthlyRevenue: 0,
        pendingTickets: 0,
        systemHealth: 0
    };

    const adminSections = [
        {
            title: "Benutzerverwaltung",
            description: "Verwalten Sie Benutzer und Guthaben",
            href: "/cp/admin/users",
            icon: UsersIcon,
            stats: `${stats.totalUsers} users`,
            color: "blue"
        },
        {
            title: "Support-Tickets",
            description: "Verwalten Sie Support-Tickets und Antworten",
            href: "/cp/admin/support",
            icon: ChatBubbleLeftRightIcon,
            stats: `${stats.pendingTickets} pending`,
            color: "cyan"
        },
        {
            title: "Service-Verwaltung", 
            description: "Verwalten Sie alle Dienste",
            href: "/cp/admin/services",
            icon: ServerIcon,
            stats: `${stats.activeServices} active`,
            color: "green"
        },
        {
            title: "Bestellverwaltung",
            description: "Verwalten Sie dedizierte Server-Bestellungen",
            href: "/cp/admin/orders",
            icon: ClipboardDocumentListIcon,
            stats: "Manuelles Erfüllen",
            color: "orange"
        },
        {
            title: "Löschanfragen",
            description: "Verwalten Sie Datenlöschanfragen",
            href: "/cp/admin/deletion-requests",
            icon: TrashIcon,
            stats: "Rechtliche Einhaltung",
            color: "red"
        },
        {
            title: "Produktverwaltung",
            description: "Verwalten Sie Produktkatalog",
            href: "/cp/admin/products", 
            icon: CubeIcon,
            stats: `${stats.totalProducts} Produkte`,
            color: "purple"
        },
        {
            title: "Rechnungsverwaltung",
            description: "Verwalten Sie Rechnungen",
            href: "/cp/admin/invoices",
            icon: CurrencyDollarIcon,
            stats: `€${(stats.monthlyRevenue/1000).toFixed(1)}k/Monat`,
            color: "yellow"
        },
        {
            title: "Statistiken",
            description: "Nutzung & Analytik",
            href: "/cp/admin/statistics",
            icon: ChartBarIcon,
            stats: `€${(stats.monthlyRevenue/1000).toFixed(1)}k/Monat`,
            color: "indigo"
        },
        {
            title: "Systemeinstellungen",
            description: "Konfigurieren Sie Systemparameter",
            href: "/cp/admin/settings",
            icon: CogIcon,
            stats: "Globale Konfiguration",
            color: "gray"
        },
        {
            title: "Proxmox-Konfiguration",
            description: "Verwalten Sie Proxmox-Datencenter",
            href: "/cp/admin/proxmox",
            icon: ServerIcon,
            stats: "Infrastrukturverwaltung",
            color: "purple"
        },
        {
            title: "IP-Management",
            description: "Verwalten Sie IP-Blöcke, MAC-Adressen und Netzwerke",
            href: "/cp/admin/ip",
            icon: ServerIcon,
            stats: "Netzwerkverwaltung",
            color: "indigo"
        },
        {
            title: "Kontoverifizierung",
            description: "Verwalten Sie Kontoverifizierungen und Dokumente",
            href: "/cp/admin/verification",
            icon: ClipboardDocumentListIcon,
            stats: "Dokumentenprüfung",
            color: "green"
        },
        {
            title: "Kontoupgradierungen",
            description: "Verwalten Sie Anträge auf Geschäftskonto-Upgrades",
            href: "/cp/admin/account-upgrades",
            icon: ExclamationTriangleIcon,
            stats: "Upgrade-Anträge",
            color: "orange"
        },
        {
            title: "Preisanpassungen",
            description: "Konfigurieren Sie Kontotyp-basierte Preisanpassungen",
            href: "/cp/admin/price-adjustments",
            icon: CurrencyDollarIcon,
            stats: "Preismanagement",
            color: "yellow"
        },
        {
            title: "Versicherungsmeldungen",
            description: "Verwalten Sie Versicherungsschäden und Schadensmeldungen",
            href: "/cp/admin/insurance-claims",
            icon: ShieldExclamationIcon,
            stats: "Schadensmeldungen",
            color: "red"
        }
    ];

    const colorMap = {
        blue: "from-blue-500 to-blue-600",
        cyan: "from-cyan-500 to-cyan-600",
        green: "from-green-500 to-green-600", 
        orange: "from-orange-500 to-orange-600",
        red: "from-red-500 to-red-600",
        purple: "from-purple-500 to-purple-600",
        yellow: "from-yellow-500 to-yellow-600",
        indigo: "from-indigo-500 to-indigo-600",
        gray: "from-gray-500 to-gray-600"
    };

    return (
        <div className="bg-gray-900 min-h-screen">
            <CPNavbar />
            <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                <div className="mx-auto max-w-7xl">
                    {/* Header */}
                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-gray-100 mb-4 flex items-center gap-3">
                            <span className="inline-block w-2 h-8 bg-gradient-to-b from-red-400 to-red-500 rounded-full"></span>
                            Admin-Dashboard
                        </h1>
                        <p className="text-gray-400">Systemübersicht und administrative Kontrolle</p>
                    </div>

                    {/* Quick Stats */}
                    <StatsBoxes />

                    {/* Admin Sections */}
                    <DashboardFormat>
                        <div className="col-span-full">
                            <h2 className="text-xl font-bold text-gray-100 mb-6 flex items-center gap-3">
                                <span className="inline-block w-2 h-6 bg-gradient-to-b from-indigo-400 to-purple-500 rounded-full"></span>
                                Administrative Funktionen
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {adminSections.map((section) => (
                                    <Link 
                                        key={section.title}
                                        href={section.href}
                                        className="group block"
                                    >
                                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 hover:bg-gray-800/70 transition-all duration-200 hover:scale-105 hover:shadow-xl">
                                            <div className="flex items-start justify-between mb-4">
                                                <div className={`p-3 rounded-xl bg-gradient-to-r ${colorMap[section.color as keyof typeof colorMap]} shadow-lg`}>
                                                    <section.icon className="w-6 h-6 text-white" />
                                                </div>
                                                <span className="text-xs text-gray-400 bg-gray-700/50 px-2 py-1 rounded-lg">
                                                    {section.stats}
                                                </span>
                                            </div>
                                            <h3 className="text-lg font-semibold text-gray-100 mb-2 group-hover:text-indigo-400 transition-colors">
                                                {section.title}
                                            </h3>
                                            <p className="text-gray-400 text-sm">
                                                {section.description}
                                            </p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </DashboardFormat>

                    {/* Enhanced System Alerts */}
                    <SystemAlerts 
                      statistics={stats}
                      onAlertDismiss={(alertId) => {
                        console.log('Alert dismissed:', alertId);
                        // Alert dismissal is now handled by the SystemAlerts component itself
                        // This callback can be used for additional logging or notifications
                      }}
                    />
                </div>
            </div>
            <Footer />
        </div>
    );
}