"use client";

import { useState, useEffect } from "react";
import CPNavbar from "../../components/CPNavbar";
import DashboardFormat from "../../components/main/DashboardFormat";
import { 
    PencilIcon,
    CheckIcon,
    XMarkIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Footer from "@/app/components/Footer";

interface CPUFamily {
    id: string;
    cpuFamily: string;
    name: string;
    description: string;
    basePrice: number;
    ramPricePerGB: number;
    cpuPricePerVCore: number;
    storagePricePer10GB: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

interface IPv4Option {
    id: number;
    name: string;
    price: number;
    setup: number;
}

export default function PricingManagement() {
    const [editingCPU, setEditingCPU] = useState<string | null>(null);
    const [editingIPv4, setEditingIPv4] = useState<number | null>(null);
    const [showSaveModal, setShowSaveModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // CPU Families pricing (fetched from API)
    const [cpuFamilies, setCpuFamilies] = useState<CPUFamily[]>([]);

    // IPv4 options pricing
    const [ipv4Options, setIPv4Options] = useState<IPv4Option[]>([
        { id: 1, name: "IPv4 1x", price: 0, setup: 0 },
        { id: 2, name: "IPv4 2x", price: 1, setup: 0 },
        { id: 3, name: "IPv4 3x", price: 2, setup: 2 },
        { id: 4, name: "IPv4 4x", price: 3, setup: 3 },
        { id: 5, name: "IPv4 5x", price: 4, setup: 4 },
    ]);

    // Fetch pricing plans from API
    useEffect(() => {
        const fetchPricingPlans = async () => {
            try {
                setLoading(true);
                const response = await fetch('/api/admin/pricing');
                if (response.ok) {
                    const data = await response.json();
                    setCpuFamilies(data.pricingPlans || []);
                } else {
                    console.error('Failed to fetch pricing plans');
                }
            } catch (error) {
                console.error('Error fetching pricing plans:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchPricingPlans();
    }, []);

    const [tempCPUValues, setTempCPUValues] = useState<CPUFamily | null>(null);
    const [tempIPv4Values, setTempIPv4Values] = useState<IPv4Option | null>(null);

    const handleEditCPU = (family: CPUFamily) => {
        setEditingCPU(family.cpuFamily);
        setTempCPUValues({ ...family });
    };

    const handleSaveCPU = async () => {
        if (tempCPUValues && !saving) {
            try {
                setSaving(true);
                
                const response = await fetch('/api/admin/pricing', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        cpuFamily: tempCPUValues.cpuFamily,
                        name: tempCPUValues.name,
                        description: tempCPUValues.description,
                        basePrice: tempCPUValues.basePrice,
                        ramPricePerGB: tempCPUValues.ramPricePerGB,
                        cpuPricePerVCore: tempCPUValues.cpuPricePerVCore,
                        storagePricePer10GB: tempCPUValues.storagePricePer10GB,
                        isActive: tempCPUValues.isActive
                    }),
                });

                if (response.ok) {
                    const result = await response.json();
                    // Update local state with the returned data
                    setCpuFamilies(prev => 
                        prev.map(family => 
                            family.cpuFamily === tempCPUValues.cpuFamily 
                                ? { ...result.plan, id: result.plan.id } 
                                : family
                        )
                    );
                    setEditingCPU(null);
                    setTempCPUValues(null);
                    setShowSaveModal(true);
                } else {
                    const error = await response.json();
                    console.error('Fehler beim Speichern des Preisplans:', error);
                    alert('Fehler beim Speichern des Preisplans: ' + (error.error || 'Unbekannter Fehler'));
                }
            } catch (error) {
                console.error('Fehler beim Speichern des Preisplans:', error);
                alert('Fehler beim Speichern des Preisplans: ' + error);
            } finally {
                setSaving(false);
            }
        }
    };

    const handleCancelCPU = () => {
        setEditingCPU(null);
        setTempCPUValues(null);
    };

    const handleEditIPv4 = (option: IPv4Option) => {
        setEditingIPv4(option.id);
        setTempIPv4Values({ ...option });
    };

    const handleSaveIPv4 = () => {
        if (tempIPv4Values) {
            setIPv4Options(prev => 
                prev.map(option => 
                    option.id === tempIPv4Values.id ? tempIPv4Values : option
                )
            );
            setEditingIPv4(null);
            setTempIPv4Values(null);
            setShowSaveModal(true);
        }
    };

    const handleCancelIPv4 = () => {
        setEditingIPv4(null);
        setTempIPv4Values(null);
    };

    const updateTempCPU = (field: keyof CPUFamily, value: string | number) => {
        if (tempCPUValues) {
            setTempCPUValues({ 
                ...tempCPUValues, 
                [field]: typeof value === "string" ? parseFloat(value) || 0 : value 
            });
        }
    };

    const updateTempIPv4 = (field: keyof IPv4Option, value: string | number) => {
        if (tempIPv4Values) {
            setTempIPv4Values({ 
                ...tempIPv4Values, 
                [field]: typeof value === "string" ? parseFloat(value) || 0 : value 
            });
        }
    };

    return (
        <div className="bg-gray-900 min-h-screen">
            <CPNavbar />
            <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                <div className="mx-auto max-w-7xl">
                    {/* Header */}
                    <div className="mb-8 flex justify-between items-center">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-100 mb-4 flex items-center gap-3">
                                <span className="inline-block w-2 h-8 bg-gradient-to-b from-yellow-400 to-yellow-500 rounded-full"></span>
                                Preismanagement
                            </h1>
                            <p className="text-gray-400">Konfigurieren Sie Preise für CPU-Familien, IPv4-Adressen und Services</p>
                        </div>
                        <Link 
                            href="/cp/admin"
                            className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                        >
                            ← Zurück zum Admin
                        </Link>
                    </div>

                    <DashboardFormat>
                        {/* CPU Families Pricing */}
                        <div className="col-span-full mb-8">
                            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-700/50">
                                    <h2 className="text-xl font-semibold text-gray-100">
                                        CPU-Familien Preise
                                    </h2>
                                    <p className="text-gray-400 text-sm">Konfigurieren Sie Grundpreise und Kosten pro Einheit für CPU-Familien</p>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-700/30">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    CPU-Familie
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Grundpreis (€)
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    RAM/GB (€)
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    CPU/vCore (€)
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Speicher/10GB (€)
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Aktionen
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-700/50">
                                            {loading ? (
                                                <tr>
                                                    <td colSpan={6} className="px-6 py-8 text-center text-gray-400">
                                                        Preispläne werden geladen...
                                                    </td>
                                                </tr>
                                            ) : cpuFamilies.length === 0 ? (
                                                <tr>
                                                    <td colSpan={6} className="px-6 py-8 text-center text-gray-400">
                                                        Keine Preispläne gefunden
                                                    </td>
                                                </tr>
                                            ) : (
                                                cpuFamilies.map((family) => (
                                                <tr key={family.cpuFamily} className="hover:bg-gray-700/20">
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div>
                                                            <div className="text-sm font-medium text-gray-100">
                                                                {family.name}
                                                            </div>
                                                            <div className="text-sm text-gray-400">
                                                                {family.description}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        {editingCPU === family.cpuFamily ? (
                                                            <input
                                                                type="number"
                                                                step="0.01"
                                                                value={tempCPUValues?.basePrice || 0}
                                                                onChange={(e) => updateTempCPU("basePrice", e.target.value)}
                                                                className="w-20 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-gray-100 text-sm focus:ring-2 focus:ring-blue-500"
                                                            />
                                                        ) : (
                                                            <span className="text-sm text-gray-100">{(family.basePrice || 0).toFixed(2)}</span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        {editingCPU === family.cpuFamily ? (
                                                            <input
                                                                type="number"
                                                                step="0.01"
                                                                value={tempCPUValues?.ramPricePerGB || 0}
                                                                onChange={(e) => updateTempCPU("ramPricePerGB", e.target.value)}
                                                                className="w-20 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-gray-100 text-sm focus:ring-2 focus:ring-blue-500"
                                                            />
                                                        ) : (
                                                            <span className="text-sm text-gray-100">{(family.ramPricePerGB || 0).toFixed(2)}</span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        {editingCPU === family.cpuFamily ? (
                                                            <input
                                                                type="number"
                                                                step="0.01"
                                                                value={tempCPUValues?.cpuPricePerVCore || 0}
                                                                onChange={(e) => updateTempCPU("cpuPricePerVCore", e.target.value)}
                                                                className="w-20 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-gray-100 text-sm focus:ring-2 focus:ring-blue-500"
                                                            />
                                                        ) : (
                                                            <span className="text-sm text-gray-100">{(family.cpuPricePerVCore || 0).toFixed(2)}</span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        {editingCPU === family.cpuFamily ? (
                                                            <input
                                                                type="number"
                                                                step="0.001"
                                                                value={tempCPUValues?.storagePricePer10GB || 0}
                                                                onChange={(e) => updateTempCPU("storagePricePer10GB", e.target.value)}
                                                                className="w-20 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-gray-100 text-sm focus:ring-2 focus:ring-blue-500"
                                                            />
                                                        ) : (
                                                            <span className="text-sm text-gray-100">{(family.storagePricePer10GB || 0).toFixed(3)}</span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                        {editingCPU === family.cpuFamily ? (
                                                            <div className="flex space-x-2">
                                                                <button
                                                                    onClick={handleSaveCPU}
                                                                    disabled={saving}
                                                                    className="text-green-400 hover:text-green-300 disabled:opacity-50 p-1 rounded"
                                                                    title="Änderungen speichern"
                                                                >
                                                                    <CheckIcon className="h-4 w-4" />
                                                                </button>
                                                                <button
                                                                    onClick={handleCancelCPU}
                                                                    disabled={saving}
                                                                    className="text-red-400 hover:text-red-300 disabled:opacity-50 p-1 rounded"
                                                                    title="Abbrechen"
                                                                >
                                                                    <XMarkIcon className="h-4 w-4" />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button
                                                                onClick={() => handleEditCPU(family)}
                                                                className="text-blue-400 hover:text-blue-300 p-1 rounded"
                                                                title="Preise bearbeiten"
                                                            >
                                                                <PencilIcon className="h-4 w-4" />
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            )))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* IPv4 Options Pricing */}
                        <div className="col-span-full">
                            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-700/50">
                                    <h2 className="text-xl font-semibold text-gray-100">
                                        IPv4-Adressen Preise
                                    </h2>
                                    <p className="text-gray-400 text-sm">Konfigurieren Sie monatliche und Einrichtungskosten für IPv4-Adressen</p>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-700/30">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Option
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Monatspreis (€)
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Einrichtungsgebühr (€)
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Aktionen
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-700/50">
                                            {ipv4Options.map((option) => (
                                                <tr key={option.id} className="hover:bg-gray-700/20">
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <span className="text-sm font-medium text-gray-100">
                                                            {option.name}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        {editingIPv4 === option.id ? (
                                                            <input
                                                                type="number"
                                                                step="0.01"
                                                                value={tempIPv4Values?.price || 0}
                                                                onChange={(e) => updateTempIPv4("price", e.target.value)}
                                                                className="w-20 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-gray-100 text-sm focus:ring-2 focus:ring-blue-500"
                                                            />
                                                        ) : (
                                                            <span className="text-sm text-gray-100">{option.price.toFixed(2)}</span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        {editingIPv4 === option.id ? (
                                                            <input
                                                                type="number"
                                                                step="0.01"
                                                                value={tempIPv4Values?.setup || 0}
                                                                onChange={(e) => updateTempIPv4("setup", e.target.value)}
                                                                className="w-20 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-gray-100 text-sm focus:ring-2 focus:ring-blue-500"
                                                            />
                                                        ) : (
                                                            <span className="text-sm text-gray-100">{option.setup.toFixed(2)}</span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                        {editingIPv4 === option.id ? (
                                                            <div className="flex space-x-2">
                                                                <button
                                                                    onClick={handleSaveIPv4}
                                                                    className="text-green-400 hover:text-green-300 p-1 rounded"
                                                                    title="Änderungen speichern"
                                                                >
                                                                    <CheckIcon className="h-4 w-4" />
                                                                </button>
                                                                <button
                                                                    onClick={handleCancelIPv4}
                                                                    className="text-red-400 hover:text-red-300 p-1 rounded"
                                                                    title="Abbrechen"
                                                                >
                                                                    <XMarkIcon className="h-4 w-4" />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button
                                                                onClick={() => handleEditIPv4(option)}
                                                                className="text-blue-400 hover:text-blue-300 p-1 rounded"
                                                                title="Preise bearbeiten"
                                                            >
                                                                <PencilIcon className="h-4 w-4" />
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </DashboardFormat>

                    {/* Save Confirmation Modal */}
                    {showSaveModal && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                            <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md border border-gray-700">
                                <h3 className="text-xl font-semibold text-gray-100 mb-4">
                                    Preise aktualisiert
                                </h3>
                                <p className="text-gray-400 mb-6">
                                    Die Preise wurden erfolgreich aktualisiert. Änderungen treten sofort für neue Bestellungen in Kraft.
                                </p>
                                <button
                                    onClick={() => setShowSaveModal(false)}
                                    className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold transition-colors"
                                >
                                    OK
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            <Footer />
        </div>
    );
}