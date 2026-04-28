"use client";

import { useState } from "react";
import CPNavbar from "../../components/CPNavbar";
import DashboardFormat from "../../components/main/DashboardFormat";
import BoxWithNumber from "../../components/BoxWithNumber";
import { 
    ArrowTrendingUpIcon,
    ArrowTrendingDownIcon,
    BanknotesIcon,
    UsersIcon,
    ServerIcon,
    CpuChipIcon,
    CircleStackIcon,
    GlobeAltIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Footer from "@/app/components/Footer";
import { useApi } from "@/lib/hooks";
import { adminApiClient } from "@/lib/hooks/admin-api-client";
import { LoadingState, ErrorState } from "../../components/LoadingStates";

export default function StatisticsPage() {
    const [timeRange, setTimeRange] = useState("30d");
    
    // Fetch real statistics data
    const { data: statsData, loading, error } = useApi<{ statistics: any }>(
        () => adminApiClient.getStatistics()
    );

    const stats = statsData?.statistics;

    // Use Proxmox data if available, otherwise fall back to mock data
    const resourceStats = stats?.proxmox?.resources ? {
        resources: {
            totalCPUCores: stats.proxmox.resources.totalCPUCores,
            usedCPUCores: stats.proxmox.resources.usedCPUCores,
            totalRAM: stats.proxmox.resources.totalRAM,
            usedRAM: stats.proxmox.resources.usedRAM,
            totalStorage: stats.proxmox.resources.totalStorage,
            usedStorage: stats.proxmox.resources.usedStorage
        },
        performance: {
            avgUptime: stats.proxmox.performance.avgUptime,
            avgResponseTime: stats.proxmox.performance.avgResponseTime,
            avgResolutionTime: stats.proxmox.performance.avgResolutionTime
        }
    } : {
        resources: {
            totalCPUCores: 3456,
            usedCPUCores: 2789,
            totalRAM: 8760, // GB
            usedRAM: 6945,
            totalStorage: 450000, // GB
            usedStorage: 342000
        },
        performance: {
            avgUptime: 99.7,
            avgResponseTime: 145, // ms
            avgResolutionTime: 4.2 // hours
        }
    };

    const utilizationPercentages = {
        cpu: resourceStats.resources.totalCPUCores > 0 ? 
            Math.round((resourceStats.resources.usedCPUCores / resourceStats.resources.totalCPUCores) * 100) : 0,
        ram: resourceStats.resources.totalRAM > 0 ? 
            Math.round((resourceStats.resources.usedRAM / resourceStats.resources.totalRAM) * 100) : 0,
        storage: resourceStats.resources.totalStorage > 0 ? 
            Math.round((resourceStats.resources.usedStorage / resourceStats.resources.totalStorage) * 100) : 0
    };

    const timeRanges = [
        { value: "7d", label: "Letzte 7 Tage" },
        { value: "30d", label: "Letzte 30 Tage" },
        { value: "90d", label: "Letzte 90 Tage" },
        { value: "1y", label: "Letztes Jahr" }
    ];

    return (
        <div className="bg-gray-900 min-h-screen">
            <CPNavbar />
            <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                <div className="mx-auto max-w-7xl">
                    {/* Header */}
                    <div className="mb-8 flex justify-between items-center">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-100 mb-4 flex items-center gap-3">
                                <span className="inline-block w-2 h-8 bg-gradient-to-b from-indigo-400 to-indigo-500 rounded-full"></span>
                                Nutzungsstatistiken
                            </h1>
                            <p className="text-gray-400">Plattform-Analysen und Leistungsmetriken</p>
                        </div>
                        <div className="flex gap-4">
                            <select
                                value={timeRange}
                                onChange={(e) => setTimeRange(e.target.value)}
                                className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500"
                            >
                                {timeRanges.map(range => (
                                    <option key={range.value} value={range.value}>
                                        {range.label}
                                    </option>
                                ))}
                            </select>
                            <Link 
                                href="/cp/admin"
                                className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                            >
                                ← Zurück zum Admin
                            </Link>
                        </div>
                    </div>

                    {/* Loading and Error States */}
                    {loading && (
                        <LoadingState message="Statistiken werden geladen..." />
                    )}
                    {error && !loading && (
                        <ErrorState 
                            error={error} 
                            onRetry={() => window.location.reload()}
                        />
                    )}

                    {!loading && !error && (
                        <>
                    {/* Revenue & Growth */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <BoxWithNumber 
                            label="Umsatz" 
                            text={`${timeRange} Umsatz`}
                            number={loading ? "..." : (stats?.monthlyRevenue || 0)}
                            numberPosition="right"
                            prefix="€"
                        />
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 min-h-[192px] flex flex-col justify-center">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-semibold text-gray-200">Wachstum</h3>
                                <ArrowTrendingUpIcon className="w-6 h-6 text-green-400" />
                            </div>
                            <div className="text-3xl font-bold mb-2 text-green-400">
                                {loading ? "..." : "+7.9%"}
                            </div>
                            <p className="text-gray-400 text-sm">
                                vs. vorheriger Zeitraum
                            </p>
                        </div>
                        <BoxWithNumber 
                            label="Aktive Benutzer" 
                            text="Derzeit aktive Benutzer"
                            number={loading ? "..." : (stats?.totalUsers || 0)}
                            numberPosition="right"
                        />
                    </div>

                    <DashboardFormat>
                        {/* User Statistics */}
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
                            <h3 className="text-xl font-semibold text-gray-100 mb-6 flex items-center gap-2">
                                <UsersIcon className="w-6 h-6 text-blue-400" />
                                Benutzerstatistiken
                            </h3>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Gesamtbenutzer</span>
                                    <span className="text-xl font-semibold text-gray-100">
                                        {loading ? "..." : (stats?.totalUsers?.toLocaleString() || 0)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Neu in diesem Zeitraum</span>
                                    <span className="text-xl font-semibold text-green-400">
                                        {loading ? "..." : `+${stats?.userGrowth?.thisMonth - stats?.userGrowth?.lastMonth || 0}`}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Gesamtbenutzer</span>
                                    <span className="text-xl font-semibold text-blue-400">
                                        {loading ? "..." : (stats?.totalUsers?.toLocaleString() || 0)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Service Statistics */}
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
                            <h3 className="text-xl font-semibold text-gray-100 mb-6 flex items-center gap-2">
                                <ServerIcon className="w-6 h-6 text-green-400" />
                                Service-Statistiken
                            </h3>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Gesamtprodukte</span>
                                    <span className="text-xl font-semibold text-gray-100">
                                        {loading ? "..." : (stats?.totalProducts || 0)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Aktive Services</span>
                                    <span className="text-xl font-semibold text-blue-400">
                                        {loading ? "..." : (stats?.activeServices || 0)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Systemgesundheit</span>
                                    <span className="text-xl font-semibold text-green-400">
                                        {loading ? "..." : `${stats?.systemHealth || 0}%`}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Resource Utilization */}
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
                            <h3 className="text-xl font-semibold text-gray-100 mb-6 flex items-center gap-2">
                                <CpuChipIcon className="w-6 h-6 text-yellow-400" />
                                Ressourcennutzung
                            </h3>
                            <div className="space-y-6">
                                {/* CPU Usage */}
                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-gray-300">CPU-Kerne</span>
                                        <span className="text-sm text-gray-400">
                                            {resourceStats.resources.usedCPUCores} / {resourceStats.resources.totalCPUCores}
                                        </span>
                                    </div>
                                    <div className="w-full bg-gray-700 rounded-full h-3">
                                        <div 
                                            className="bg-blue-500 h-3 rounded-full transition-all duration-500"
                                            style={{ width: `${utilizationPercentages.cpu}%` }}
                                        />
                                    </div>
                                    <div className="text-right text-sm text-blue-400 font-semibold mt-1">
                                        {utilizationPercentages.cpu}%
                                    </div>
                                </div>

                                {/* RAM Usage */}
                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-gray-300">Arbeitsspeicher (RAM)</span>
                                        <span className="text-sm text-gray-400">
                                            {(resourceStats.resources.usedRAM/1000).toFixed(1)}TB / {(resourceStats.resources.totalRAM/1000).toFixed(1)}TB
                                        </span>
                                    </div>
                                    <div className="w-full bg-gray-700 rounded-full h-3">
                                        <div 
                                            className="bg-green-500 h-3 rounded-full transition-all duration-500"
                                            style={{ width: `${utilizationPercentages.ram}%` }}
                                        />
                                    </div>
                                    <div className="text-right text-sm text-green-400 font-semibold mt-1">
                                        {utilizationPercentages.ram}%
                                    </div>
                                </div>

                                {/* Storage Usage */}
                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-gray-300">Speicher</span>
                                        <span className="text-sm text-gray-400">
                                            {(resourceStats.resources.usedStorage/1000).toFixed(1)}TB / {(resourceStats.resources.totalStorage/1000).toFixed(1)}TB
                                        </span>
                                    </div>
                                    <div className="w-full bg-gray-700 rounded-full h-3">
                                        <div 
                                            className="bg-purple-500 h-3 rounded-full transition-all duration-500"
                                            style={{ width: `${utilizationPercentages.storage}%` }}
                                        />
                                    </div>
                                    <div className="text-right text-sm text-purple-400 font-semibold mt-1">
                                        {utilizationPercentages.storage}%
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Performance Metrics */}
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
                            <h3 className="text-xl font-semibold text-gray-100 mb-6 flex items-center gap-2">
                                <GlobeAltIcon className="w-6 h-6 text-indigo-400" />
                                Leistungsmetriken
                            </h3>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Durchschnittliche Verfügbarkeit</span>
                                    <span className="text-xl font-semibold text-green-400">
                                        {resourceStats.performance.avgUptime}%
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Durchschnittliche Antwortzeit</span>
                                    <span className="text-xl font-semibold text-blue-400">
                                        {resourceStats.performance.avgResponseTime}ms
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Ausstehende Tickets</span>
                                    <span className="text-xl font-semibold text-gray-100">
                                        {loading ? "..." : (stats?.pendingTickets || 0)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Durchschnittliche Lösungszeit</span>
                                    <span className="text-xl font-semibold text-yellow-400">
                                        {resourceStats.performance.avgResolutionTime}h
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Financial Summary */}
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
                            <h3 className="text-xl font-semibold text-gray-100 mb-6 flex items-center gap-2">
                                <BanknotesIcon className="w-6 h-6 text-green-400" />
                                Finanzübersicht
                            </h3>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Monatlicher Umsatz</span>
                                    <span className="text-xl font-semibold text-green-400">
                                        €{loading ? "..." : (stats?.monthlyRevenue?.toLocaleString() || 0)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Ausstehende Rechnungen</span>
                                    <span className="text-xl font-semibold text-yellow-400">
                                        {loading ? "..." : (stats?.pendingInvoices || 0)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Wachstum</span>
                                    <span className="text-xl font-semibold text-green-400">
                                        +7.9%
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Durchschnittlicher Umsatz/Benutzer</span>
                                    <span className="text-xl font-semibold text-blue-400">
                                        €{loading ? "..." : (stats?.totalUsers > 0 ? Math.round((stats?.monthlyRevenue || 0) / stats.totalUsers) : 0)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* System Health */}
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
                            <h3 className="text-xl font-semibold text-gray-100 mb-6 flex items-center gap-2">
                                <CircleStackIcon className="w-6 h-6 text-red-400" />
                                Systemgesundheit
                            </h3>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Gesamtgesundheit</span>
                                    <span className="text-xl font-semibold text-green-400">Ausgezeichnet</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Systemgesundheits-Score</span>
                                    <span className="text-xl font-semibold text-green-400">
                                        {loading ? "..." : `${stats?.systemHealth || 0}%`}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Aktive Services</span>
                                    <span className="text-xl font-semibold text-green-400">
                                        {loading ? "..." : (stats?.activeServices || 0)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-300">Letzter Vorfall</span>
                                    <span className="text-xl font-semibold text-gray-400">vor 5 Tagen</span>
                                </div>
                            </div>
                        </div>
                    </DashboardFormat>
                        </>
                    )}
                </div>
            </div>
            <Footer />
        </div>
    );
}