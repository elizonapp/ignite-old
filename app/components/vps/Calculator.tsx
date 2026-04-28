"use client";
import {
    Listbox,
    ListboxButton,
    ListboxOption,
    ListboxOptions,
} from "@headlessui/react";
import { ChevronUpDownIcon, ShoppingCartIcon } from "@heroicons/react/24/outline";
import Image from "next/image";
import * as React from "react";
import Link from "next/link";
import { useVPSConfig } from "@/lib/hooks/useVPSConfig";
import { useVPSCart } from "@/lib/hooks/useVPSCart";
import { useClientPing } from "@/lib/hooks/useClientPing";
import CartNotification from "../cart/CartNotification";

// Configuration options fetched from server to prevent client-side manipulation

function classNames(...classes: string[]) {
    return classes.filter(Boolean).join(" ");
}

// Custom slider component for better visuals and correct positioning
function PrettySlider({
    min,
    max,
    step,
    value,
    onChange,
    marks,
    label,
    valueLabel,
    included,
    unit,
}: {
    min: number;
    max: number;
    step: number;
    value: number;
    onChange: (v: number) => void;
    marks?: number[];
    label: string;
    valueLabel: string;
    included: string;
    unit: string;
}) {
    return (
        <div className="w-full">
            <label className="block text-sm font-semibold text-gray-300 mb-2 drop-shadow">
                {label} (
                <span className="text-gray-200 font-bold w-16 text-right">
                    {valueLabel}
                </span>
                )
            </label>
            <div className="flex items-center gap-4">
                <div className="relative w-full">
                    <input
                        type="range"
                        min={min}
                        max={max}
                        step={step}
                        value={value}
                        onChange={(e) => onChange(Number(e.target.value))}
                        className={classNames(
                            "w-full h-3 rounded-lg appearance-none outline-none transition-all duration-200 cursor-pointer",
                            "bg-gray-800/70",
                            "slider-thumb"
                        )}
                        style={{
                            background: `linear-gradient(90deg, #3b82f6 ${
                                ((value - min) / (max - min)) * 100
                            }%, #22223b ${((value - min) / (max - min)) * 100}%)`,
                        }}
                    />
                    {/* Marks */}
                    {marks && marks.length > 1 && (
                        <div
                            className="absolute left-0 right-0 top-1/2 pointer-events-none"
                            style={{ height: 0 }}
                        >
                            <div className="relative w-full" style={{ height: 0 }}>
                                {marks.map((mark, index) => {
                                    const percent = ((mark - min) / (max - min)) * 100;
                                    return (
                                        <span
                                            key={`mark-${index}-${mark}`}
                                            className="absolute"
                                            style={{
                                                left: `calc(${percent}% - 6px)`,
                                                top: 18,
                                            }}
                                        >
                                            <span
                                                className={classNames(
                                                    "block w-3 h-3 rounded-full border-2 border-white",
                                                    value === mark
                                                        ? "bg-blue-500 shadow-lg"
                                                        : "bg-gray-500/40"
                                                )}
                                            />
                                        </span>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

const virtualizationOptions = [
    { value: "Linux Container", label: "LXC" },
    { value: "KVM", label: "KVM" },
];

export default function VPSCalculator({
    ONLY_SSD,
    NVME,
    SOLD_OUT,
}: {
    ONLY_SSD: boolean | false;
    NVME: boolean | false;
    SOLD_OUT: boolean | false;
}) {
    // Fetch VPS configuration from new API
    const { data: vpsConfig, loading, error } = useVPSConfig();
    
    // VPS cart functionality
    const { addToCart, loading: cartLoading } = useVPSCart();
    const [showNotification, setShowNotification] = React.useState(false);
    const [notificationMessage, setNotificationMessage] = React.useState('');
    const [notificationType, setNotificationType] = React.useState<'success' | 'error' | 'info'>('success');
    
    // Client-side ping functionality
    const { datacenters, pingResults } = useClientPing();

    // Get CPU families from config
    const cpuFamilies = React.useMemo(() => {
        return vpsConfig?.cpuFamilies || [];
    }, [vpsConfig]);

    // Create a default VPS config for SSR and when no products are loaded
    const defaultFamily = React.useMemo(() => ({
        id: 'default',
        name: 'Lädt...',
        cpuFamily: 'default',
        description: 'Produktkonfiguration wird geladen...',
        basePrice: 0,
        ramPricePerGB: 0,
        cpuPricePerVCore: 0,
        storagePricePer10GB: 0,
        minRam: 1,
        maxRam: 128,
        minCpu: 1,
        maxCpu: 32,
        minStorage: 10,
        maxStorage: 1000,
        storageStep: 10,
        includedRam: 1,
        includedCpu: 1,
        includedStorage: 10,
        logo: '',
        tags: []
    }), []);

    const [selectedFamily, setSelectedFamily] = React.useState(defaultFamily);

    // Get templates and IPv4 options from config
    const templates = React.useMemo(() => {
        if (!selectedFamily || selectedFamily.id === 'default') return [];
        
        const familyTemplates = (selectedFamily as any).templates;
        
        if (!Array.isArray(familyTemplates)) {
            return [];
        }
        
        // Templates already come with display names from the API (set in /cp/admin/proxmox)
        return familyTemplates.map((template: any) => ({
            id: template.id || template,
            name: template.name || template, // Use the display name from the API
            logo: template.logo || '/default-logo.svg'
        }));
    }, [selectedFamily]);

    const ipv4ConfigOptions = React.useMemo(() => {
        return vpsConfig?.ipv4Options || [];
    }, [vpsConfig]);

    const [selectedTemplate, setSelectedTemplate] = React.useState<{ id: string; name: string; logo: string } | null>(null);
    const [ram, setRam] = React.useState(1);
    const [cpu, setCpu] = React.useState(1);
    const [storage, setStorage] = React.useState(10);
    const [virtualization, setVirtualization] = React.useState<"Linux Container" | "KVM">("Linux Container");

    // Update selectedFamily when cpuFamilies loads
    React.useEffect(() => {
        if (cpuFamilies.length > 0 && selectedFamily?.id === 'default') {
            const firstFamily = cpuFamilies[0] as any;
            setSelectedFamily(firstFamily);
            setRam(firstFamily.includedRam);
            setCpu(firstFamily.includedCpu);
            setStorage(firstFamily.includedStorage);
        }
    }, [cpuFamilies, selectedFamily]);

    // Update default selections when config options load
    React.useEffect(() => {
        if (templates.length > 0 && !selectedTemplate) {
            setSelectedTemplate(templates[0]);
        }
    }, [templates, selectedTemplate]);

    // Reset template selection when CPU family changes and current template is not available
    React.useEffect(() => {
        if (templates.length > 0) {
            if (selectedTemplate) {
                const isCurrentTemplateAvailable = templates.some((t: any) => t.id === selectedTemplate.id);
                if (!isCurrentTemplateAvailable) {
                    setSelectedTemplate(templates[0]);
                }
            } else {
                setSelectedTemplate(templates[0]);
            }
        } else {
            // Clear template selection when no templates are available
            setSelectedTemplate(null);
        }
    }, [templates, selectedTemplate]);

    // IP selectors - provide default
    const [ipv4Sel, setSelectedIPv4] = React.useState(ipv4ConfigOptions[0] || { id: 1, name: '1x IPv4', price: 0 });

    // Update IPv4 selection when config options load
    React.useEffect(() => {
        if (ipv4ConfigOptions.length > 0 && ipv4ConfigOptions[0]?.id !== 1 && ipv4Sel?.id === 1) {
            setSelectedIPv4(ipv4ConfigOptions[0]);
        }
    }, [ipv4ConfigOptions, ipv4Sel]);

    // Datacenter selection
    const [selectedDatacenter, setSelectedDatacenter] = React.useState<string>('');

    // Set default datacenter when datacenters load
    React.useEffect(() => {
        if (vpsConfig?.datacenters && vpsConfig.datacenters.length > 0 && !selectedDatacenter) {
            setSelectedDatacenter(vpsConfig.datacenters[0].id);
        }
    }, [vpsConfig?.datacenters, selectedDatacenter]);

    // State for pricing
    const [pricing, setPricing] = React.useState<any>(null)
    const [pricingLoading, setPricingLoading] = React.useState(false)
    const [pricingError, setPricingError] = React.useState<string | null>(null)

    // Calculate pricing client-side using the configuration data
    const calculatePricing = React.useCallback(() => {
        if (!selectedFamily || selectedFamily.id === 'default' || !selectedFamily.cpuFamily) {
            setPricing(null);
            return;
        }

        // Don't calculate pricing if LXC is selected but no template is available
        if (virtualization === "Linux Container" && (!selectedTemplate || templates.length === 0)) {
            setPricingError('Keine Templates verfügbar für die ausgewählte CPU-Familie');
            setPricing(null);
            return;
        }

        setPricingError(null);

        try {
            // Calculate base pricing using the configuration data
            const basePrice = selectedFamily.basePrice || 0;
            const ramCost = Math.max(0, (ram - (selectedFamily.includedRam || 0)) * (selectedFamily.ramPricePerGB || 0));
            const cpuCost = Math.max(0, (cpu - (selectedFamily.includedCpu || 0)) * (selectedFamily.cpuPricePerVCore || 0));
            const storageCost = Math.max(0, (storage - (selectedFamily.includedStorage || 0)) / 10 * (selectedFamily.storagePricePer10GB || 0));
            const ipv4Cost = (ipv4Sel as any)?.price || 0; // Get IPv4 cost from selected option
            const ipv4SetupFee = (ipv4Sel as any)?.setupFee || 0; // Get setup fee from IPv4 selection

            // Calculate monthly price (without setup fee)
            let monthlySubtotal = basePrice + ramCost + cpuCost + storageCost + ipv4Cost;
            
            // Apply KVM surcharge if applicable (only to monthly price)
            let virtualizationSurcharge = 0;
            if (virtualization === "KVM") {
                virtualizationSurcharge = monthlySubtotal * 0.05; // 5% KVM surcharge
                monthlySubtotal += virtualizationSurcharge;
            }

            const monthlyPrice = monthlySubtotal;

            setPricing({
                monthlyPrice,
                setupFee: ipv4SetupFee,
                totalCost: monthlyPrice + ipv4SetupFee,
                breakdown: {
                    basePrice,
                    ramCost,
                    cpuCost,
                    storageCost,
                    ipv4Cost,
                    ipv4SetupFee,
                    virtualizationSurcharge
                }
            });
        } catch (error: any) {
            setPricingError(error.message || 'Fehler beim Berechnen der Preise');
            setPricing(null);
        }
    }, [selectedFamily, ram, cpu, storage, ipv4Sel, virtualization, selectedTemplate, templates]);

    // Calculate pricing when configuration changes
    React.useEffect(() => {
        calculatePricing()
    }, [calculatePricing])

    // Add to cart function
    const handleAddToCart = async () => {
        if (!pricing) {
            setNotificationMessage('Preise nicht berechnet. Bitte versuchen Sie es erneut.');
            setNotificationType('error');
            setShowNotification(true);
            return;
        }

        const configuration = {
            cpuFamily: selectedFamily.cpuFamily,
            ram: ram,
            cpu: cpu,
            storage: storage,
            template: selectedTemplate?.name || 'Eigene ISO',
            virtualization: virtualization === "Linux Container" ? "LXC" : "KVM",
            ipv4Count: ipv4Sel.id,
            datacenter: selectedDatacenter
        };

        const selectedDC = vpsConfig?.datacenters?.find(dc => dc.id === selectedDatacenter);
        const dcLocation = selectedDC ? ` (${selectedDC.location})` : '';
        const productName = `${selectedFamily.name} VPS - ${ram}GB RAM, ${cpu}vCPU, ${storage}GB Speicher${dcLocation}`;
        
        const success = await addToCart({
            productId: selectedFamily.id,
            name: productName,
            configuration: configuration
        });

        if (success) {
            setNotificationMessage(`${productName} zum Warenkorb hinzugefügt`);
            setNotificationType('success');
            setShowNotification(true);
        } else {
            setNotificationMessage('Fehler beim Hinzufügen des Artikels zum Warenkorb');
            setNotificationType('error');
            setShowNotification(true);
        }
    };

    // For marks, show min, included, max (ensure uniqueness and proper ordering)
    const unique = (arr: number[]) => Array.from(new Set(arr)).sort((a, b) => a - b);
    const ramMarks = unique([
        selectedFamily?.minRam || 0,
        selectedFamily?.includedRam || 0,
        selectedFamily?.maxRam || 0,
    ]).filter(mark => mark > 0); // Only show positive marks
    const cpuMarks = unique([
        selectedFamily?.minCpu || 0,
        selectedFamily?.includedCpu || 0,
        selectedFamily?.maxCpu || 0,
    ]).filter(mark => mark > 0); // Only show positive marks
    const storageMarks = unique([
        selectedFamily?.minStorage || 0,
        selectedFamily?.includedStorage || 0,
        selectedFamily?.maxStorage || 0,
    ]).filter(mark => mark > 0); // Only show positive marks

    // New switch button using radio group style
    function VirtualizationSwitch({
        value,
        onChange,
    }: {
        value: "Linux Container" | "KVM";
        onChange: (v: "Linux Container" | "KVM") => void;
    }) {
        return (
            <fieldset
                aria-label="Virtualisierung"
                className="flex justify-center mt-8 mb-8 transition-all duration-300"
            >
                <div className="grid grid-cols-2 gap-x-1 rounded-full p-1 text-center text-xs font-semibold bg-gray-800/70">
                    {virtualizationOptions.map((opt) => (
                        <label
                            key={opt.value}
                            className={classNames(
                                "group relative rounded-full px-4 py-2 cursor-pointer transition-colors",
                                value === opt.value ? "bg-blue-700 text-white" : "text-gray-300"
                            )}
                        >
                            <input
                                type="radio"
                                name="virtualization"
                                value={opt.value}
                                checked={value === opt.value}
                                onChange={() =>
                                    onChange(opt.value as "Linux Container" | "KVM")
                                }
                                className="absolute inset-0 appearance-none rounded-full cursor-pointer"
                            />
                            <span>{opt.label}</span>
                        </label>
                    ))}
                </div>
            </fieldset>
        );
    }

    return (
        <>
        <div className="min-h-screen flex flex-col items-center justify-center p-6 font-sans bg-gray-900 text-gray-100">
            <style jsx global>{`
                                @keyframes fadeInUp {
                                        to {
                                                opacity: 1;
                                                transform: translateY(0);
                                        }
                                }
                                .fade-in {
                                        opacity: 0;
                                        transform: translateY(24px);
                                        animation: fadeInUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards;
                                }
                                .fade-in-delayed {
                                        opacity: 0;
                                        transform: translateY(32px);
                                        animation: fadeInUp 0.9s 0.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
                                }
                                .strike {
                                        text-decoration: line-through;
                                }
                        `}</style>
            <div className="pb-64 pt-48 w-full max-w-6xl">
                {/* Loading State */}
                {loading && (
                    <div className="flex justify-center items-center mb-12">
                        <div className="flex items-center space-x-3 bg-gray-800 px-6 py-4 rounded-lg">
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                            <span className="text-gray-300">VPS-Konfigurationen werden geladen...</span>
                        </div>
                    </div>
                )}

                {/* Error State */}
                {error && !loading && (
                    <div className="flex justify-center items-center mb-12">
                        <div className="bg-red-900/50 border border-red-700 px-6 py-4 rounded-lg">
                            <span className="text-red-300">
                                VPS-Konfigurationen konnten nicht geladen werden: {error}. Bitte versuchen Sie es später erneut.
                            </span>
                        </div>
                    </div>
                )}
                {/* CPU Family Selection */}
                <div className="justify-center gap-8 mb-12 flex-wrap grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                    {cpuFamilies.map((family: any) => (
                        <div
                            key={family.id}
                            className="relative flex-shrink-0"
                        >
                            <div
                                onClick={() => setSelectedFamily(family)}
                                className={classNames(
                                    "flex flex-col items-center px-8 py-6 rounded-2xl border shadow-lg transition-all duration-300 w-full h-full cursor-pointer",
                                    selectedFamily?.id === family.id
                                        ? "ring-4 ring-gray-500/70 scale-105 bg-gray-800"
                                        : "border-gray-800",
                                    "hover:shadow-blue-700/30"
                                )}
                            >
                                <div className="flex flex-col items-center justify-between h-full w-full">
                                    {/* Box the logo for consistent height and vertical alignment */}
                                    <div className="flex items-center justify-center w-full h-20 mb-6 mt-6">
                                        {family.logo && family.logo.trim() !== '' ? (
                                            <Image
                                                src={family.logo}
                                                alt={family.name}
                                                width={64}
                                                height={64}
                                                className="object-contain"
                                            />
                                        ) : (
                                            <div className="w-16 h-16 bg-gray-600 rounded-lg flex items-center justify-center">
                                                <span className="text-white text-2xl font-bold">?</span>
                                            </div>
                                        )}
                                    </div>
                                    <span className="text-lg font-bold text-gray-100 mb-2">
                                        {family.name}
                                    </span>
                                    <span className="text-xs text-gray-400 text-center mb-4">
                                        {family.description}
                                    </span>
                                    <div className="flex-1 flex flex-col justify-end w-full">
                                        <div className="w-full flex flex-col items-center justify-center">
                                            <div className="flex flex-col gap-2 justify-center items-center max-w-full overflow-x-auto">
                                                {family.tags?.map((tag: string) => (
                                                    <span
                                                        key={tag}
                                                        className="flex items-center px-3 py-1 rounded-full bg-gray-600/80 text-xs font-semibold text-white shadow whitespace-nowrap h-7"
                                                    >
                                                        {tag}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-4 text-center font-bold text-gray-200">
                                        ab{" "}
                                        <span className="text-2xl font-bold text-blue-400">
                                            {family.basePrice.toFixed(2)} €
                                        </span>
                                        <span className="text-xs text-gray-400 ml-1">
                                            / Monat
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                {/* Switch Button for Virtualization */}
                <VirtualizationSwitch
                    value={virtualization}
                    onChange={setVirtualization}
                />
                <h2 className="text-2xl font-bold text-gray-200 mb-6 tracking-wide uppercase text-center fade-in">
                    Konfiguration
                </h2>
                {/* Main grid: config left, summary right */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
                    {/* Left: Configuration */}
                    <div className="space-y-10 container mx-auto px-4">
                        {/* Datacenter Selection */}
                        {vpsConfig?.datacenters && vpsConfig.datacenters.length > 0 && (
                            <div className="transition-all duration-500">
                                <label className="block text-sm font-semibold text-gray-300 mb-2 drop-shadow">
                                    Rechenzentrum Standort
                                </label>
                                <Listbox
                                    value={selectedDatacenter}
                                    onChange={setSelectedDatacenter}
                                >
                                    <ListboxButton className="w-full bg-gray-900 text-gray-200 rounded-xl py-3 px-5 text-left flex justify-between items-center border border-gray-600 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400 shadow-lg transition-all duration-300">
                                        <span>
                                            {vpsConfig.datacenters.find(dc => dc.id === selectedDatacenter)?.location || 'Rechenzentrum auswählen'}
                                        </span>
                                        <ChevronUpDownIcon className="w-5 h-5 text-gray-400" />
                                    </ListboxButton>
                                    <ListboxOptions className="max-w-full mt-2 bg-gray-900 rounded-xl shadow-2xl border border-gray-600 z-20 transition-all duration-300 overflow-y-scroll max-h-60">
                                        {vpsConfig.datacenters.map((datacenter) => (
                                            <ListboxOption key={datacenter.id} value={datacenter.id}>
                                                {({ active, selected }) => (
                                                    <div
                                                        className={classNames(
                                                            "px-5 py-3 cursor-pointer transition-colors duration-200 rounded-lg",
                                                            active
                                                                ? "bg-gray-800 text-gray-100 shadow-lg"
                                                                : "text-gray-200",
                                                            selected
                                                                ? "font-bold bg-gray-800/80"
                                                                : "font-normal"
                                                        )}
                                                    >
                                                        <div className="flex justify-between items-center">
                                                            <span>{datacenter.location}</span>
                                                            {pingResults[datacenter.id] && (
                                                                <span className={classNames(
                                                                    "text-sm font-bold",
                                                                    pingResults[datacenter.id]! < 50 ? "text-green-400" :
                                                                    pingResults[datacenter.id]! < 100 ? "text-yellow-400" :
                                                                    "text-red-400"
                                                                )}>
                                                                    {pingResults[datacenter.id]}ms
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-gray-400">
                                                            ID: {datacenter.id}
                                                        </p>
                                                    </div>
                                                )}
                                            </ListboxOption>
                                        ))}
                                    </ListboxOptions>
                                </Listbox>
                            </div>
                        )}

                        {/* Template */}
                        {virtualization === "Linux Container" && (
                            <div className="transition-all duration-500">
                                <label className="block text-sm font-semibold text-gray-300 mb-2 drop-shadow">
                                    Template (Betriebssystem)
                                </label>
                                <Listbox
                                    value={selectedTemplate}
                                    onChange={setSelectedTemplate}
                                    disabled={templates.length === 0}
                                >
                                    <ListboxButton className={`w-full rounded-xl py-3 px-5 text-left flex justify-between items-center shadow-lg transition-all duration-300 ${
                                        templates.length === 0 
                                            ? 'bg-gray-800 text-gray-500 border border-gray-700 cursor-not-allowed' 
                                            : 'bg-gray-900 text-gray-200 border border-gray-600 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400'
                                    }`}>
                                        <span>
                                            {selectedTemplate && (
                                                <>
                                                    <Image
                                                        src={"logo" in selectedTemplate && typeof selectedTemplate.logo === "string" ? selectedTemplate.logo : "/default-logo.svg"}
                                                        alt={selectedTemplate.name}
                                                        height={24}
                                                        width={24}
                                                        className="w-6 h-6 mr-2 inline"
                                                    />
                                                    {selectedTemplate.name}
                                                </>
                                            )}
                                            {!selectedTemplate && "Aktuell keine Templates verfügbar"}
                                        </span>
                                        <ChevronUpDownIcon className="w-5 h-5 text-gray-400" />
                                    </ListboxButton>
                                    <ListboxOptions className="max-w-full mt-2 bg-gray-900 rounded-xl shadow-2xl border border-gray-600 z-20 transition-all duration-300 overflow-y-scroll max-h-60">
                                        {templates.length === 0 ? (
                                            <div className="px-5 py-3 text-gray-400 text-center">
                                                Keine Templates für die ausgewählte CPU-Familie verfügbar
                                            </div>
                                        ) : (
                                            templates.map((tpl: any) => (
                                            <ListboxOption key={tpl.id} value={tpl}>
                                                {({ active, selected }) => (
                                                    <div
                                                        className={classNames(
                                                            "px-5 py-3 cursor-pointer transition-colors duration-200 rounded-lg",
                                                            active
                                                                ? "bg-gray-800 text-gray-100 shadow-lg"
                                                                : "text-gray-200",
                                                            selected
                                                                ? "font-bold bg-gray-800/80"
                                                                : "font-normal"
                                                        )}
                                                    >
                                                        <Image
                                                            src={
                                                                "logo" in tpl && typeof tpl.logo === "string"
                                                                    ? tpl.logo
                                                                    : "/default-logo.svg"
                                                            }
                                                            alt={tpl.name}
                                                            height={24}
                                                            width={24}
                                                            className="w-6 h-6 mr-2 inline"
                                                        />
                                                        {tpl.name}
                                                    </div>
                                                )}
                                            </ListboxOption>
                                        ))
                                        )}
                                    </ListboxOptions>
                                </Listbox>
                            </div>
                        )}
                        {/* IPv4 */}
                        <div className="transition-all duration-500">
                            <label className="block text-sm font-semibold text-gray-300 mb-2 drop-shadow">
                                IPv4 Subnetz
                            </label>
                            <Listbox value={ipv4Sel} onChange={setSelectedIPv4}>
                                <ListboxButton className="w-full bg-gray-900 text-gray-200 rounded-xl py-3 px-5 text-left flex justify-between items-center border border-gray-600 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400 shadow-lg transition-all duration-300">
                                    <span>{ipv4Sel?.name || "IPv4-Optionen werden geladen..."}</span>
                                    <ChevronUpDownIcon className="w-5 h-5 text-gray-400" />
                                </ListboxButton>
                                <ListboxOptions className="max-w-full mt-2 bg-gray-900 rounded-xl shadow-2xl border border-gray-600 z-20 transition-all duration-300 overflow-y-scroll max-h-60">
                                    {ipv4ConfigOptions.map((ipv4) => (
                                        <ListboxOption key={ipv4.id} value={ipv4}>
                                            {({ active, selected }) => (
                                                <div
                                                    className={classNames(
                                                        "px-5 py-3 cursor-pointer transition-colors duration-200 rounded-lg",
                                                        active
                                                            ? "bg-gray-800 text-gray-100 shadow-lg"
                                                            : "text-gray-200",
                                                        selected
                                                            ? "font-bold bg-gray-800/80"
                                                            : "font-normal"
                                                    )}
                                                >
                                                    <div className="flex justify-between items-start">
                                                        <div className="flex-1 min-w-0">
                                                            <span className="font-medium">{ipv4.name}</span>
                                                            {"trafficIncluded" in ipv4 && typeof ipv4.trafficIncluded === "number" && (
                                                                <div className="text-xs text-blue-300 mt-1">
                                                                    📊 {ipv4.trafficIncluded}TB Traffic enthalten
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="text-right ml-4 flex-shrink-0">
                                                            {ipv4.id === 1 ? (
                                                                <span className="text-green-400 font-semibold text-sm">Kostenlos</span>
                                                            ) : (
                                                                <>
                                                                    <div className="text-sm text-gray-400">
                                                                        {ipv4.price > 0
                                                                            ? `+€${ipv4.price.toFixed(2)}/Monat`
                                                                            : 'Kostenlos'}
                                                                    </div>
                                                                    {(ipv4 as any).setupFee > 0 && (
                                                                        <div className="text-xs text-orange-400 whitespace-nowrap">
                                                                            +€{(ipv4 as any).setupFee.toFixed(2)} Einrichtung
                                                                        </div>
                                                                    )}
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </ListboxOption>
                                    ))}
                                </ListboxOptions>
                            </Listbox>
                        </div>
                        {/* RAM */}
                        <div className="pt-2 pb-2">
                            <PrettySlider
                                min={selectedFamily?.minRam || 0}
                                max={selectedFamily?.maxRam || 0}
                                step={1}
                                value={ram}
                                onChange={setRam}
                                marks={ramMarks}
                                label="RAM"
                                valueLabel={`${ram} GB`}
                                included={`${selectedFamily?.includedRam || 0} GB`}
                                unit="GB"
                            />
                        </div>
                        {/* CPU */}
                        <div className="pt-2 pb-2">
                            <PrettySlider
                                min={selectedFamily?.minCpu || 0}
                                max={selectedFamily?.maxCpu || 0}
                                step={1}
                                value={cpu}
                                onChange={setCpu}
                                marks={cpuMarks}
                                label="vCores"
                                valueLabel={`${cpu}`}
                                included={`${selectedFamily?.includedCpu || 0} vCore`}
                                unit="vCore"
                            />
                        </div>
                        {/* Storage */}
                        <div className="pt-2 pb-2">
                            <PrettySlider
                                min={selectedFamily?.minStorage || 0}
                                max={selectedFamily?.maxStorage || 0}
                                step={selectedFamily?.storageStep || 1}
                                value={storage}
                                onChange={setStorage}
                                marks={storageMarks}
                                label="Storage"
                                valueLabel={`${storage} GB`}
                                included={`${selectedFamily?.includedStorage || 0} GB`}
                                unit="10 GB"
                            />
                        </div>
                    </div>
                    {/* Right: Summary */}
                    <div>
                        <div className="relative rounded-3xl overflow-hidden border bg-white/10 backdrop-blur-xl transition-all duration-700 shadow-[0_8px_40px_0_rgba(0,0,0,0.22),0_1.5px_8px_0_rgba(0,0,0,0.12)] border-[1.5px] border-[rgba(40,40,40,0.12)]">
                            <div className="absolute inset-0 z-0 pointer-events-none transition-all duration-700" />
                            <div className="relative z-10 p-10 rounded-3xl">
                                <h2 className="text-xl font-bold text-gray-200 mb-4 tracking-wide uppercase drop-shadow-lg">
                                    Zusammenfassung
                                </h2>
                                <div className="space-y-4 text-gray-200 text-base">
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">
                                            CPU-Familie:
                                        </span>
                                        <span>{selectedFamily?.name}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">
                                            Template:
                                        </span>
                                        {virtualization === "Linux Container" ? (
                                            <span>{selectedTemplate?.name}</span>
                                        ) : (
                                            <span>Benutzerdefinierte ISO</span>
                                        )}
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">RAM:</span>
                                        <span>{ram} GB</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">vCores:</span>
                                        <span>{cpu}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">
                                            Storage:
                                        </span>
                                        <span>
                                            {storage} GB{" "}
                                            {ONLY_SSD ? (NVME ? "NVMe" : "SSD") : "Speicher"}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">
                                            Virtualisierung:
                                        </span>
                                        <span>{virtualization}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">
                                            IPv4 Subnetz:
                                        </span>
                                        <span>{ipv4Sel?.name}</span>
                                    </div>
                                    {(ipv4Sel as any).setupFee > 0 && (
                                        <div className="flex justify-between">
                                            <span className="font-semibold text-gray-300">
                                                IPv4 Einrichtungsgebühr:
                                            </span>
                                            <span className="text-orange-400">€{(ipv4Sel as any).setupFee.toFixed(2)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">
                                            Traffic enthalten:
                                        </span>
                                        <span className="text-blue-300">
                                            📊 {(ipv4Sel as any)?.trafficIncluded || 1}TB/Monat
                                        </span>
                                    </div>
                                    {(ipv4Sel as any)?.trafficPricePerTB && (
                                        <div className="flex justify-between">
                                            <span className="font-semibold text-gray-300">
                                                Zusätzlicher Traffic:
                                            </span>
                                            <span className="text-orange-300">
                                                €{(ipv4Sel as any).trafficPricePerTB}/TB
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <div className="mt-8 border-t border-gray-700 pt-6">
                                    <h3 className="text-lg font-bold text-gray-200 drop-shadow-lg">
                                        Preise:
                                    </h3>
                                    {pricingError ? (
                                        <p className="text-red-400 text-sm">{pricingError}</p>
                                    ) : pricing ? (
                                        <>
                                            <div className="space-y-2">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-lg font-semibold text-gray-300">Monatlich:</span>
                                                    <span className="text-3xl font-extrabold text-gray-100">
                                                        {pricing.monthlyPrice.toFixed(2)} €
                                                    </span>
                                                </div>
                                                {pricing.setupFee > 0 && (
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-lg font-semibold text-gray-300">Einrichtungsgebühr:</span>
                                                        <span className="text-2xl font-bold text-orange-400">
                                                            {pricing.setupFee.toFixed(2)} €
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="border-t border-gray-600 pt-2">
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-xl font-bold text-gray-200">Gesamt erster Monat:</span>
                                                        <span className="text-4xl font-extrabold text-blue-400">
                                                            {pricing.totalCost.toFixed(2)} €
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                            {virtualization === "KVM" && pricing.breakdown?.virtualizationSurcharge > 0 && (
                                                <p className="text-xs text-blue-400 mt-2">
                                                    +5% KVM-Aufschlag auf den monatlichen Preis angewendet
                                                </p>
                                            )}
                                            <p className="text-xs text-gray-300 mt-2">
                                                Monatlicher Preis pro 30 Tage, inkl. 19% MwSt. Einrichtungsgebühr ist einmalig.
                                            </p>
                                            {/* Pricing Breakdown */}
                                            {pricing.breakdown && (
                                                <div className="mt-4 p-3 bg-gray-800/50 rounded-lg border border-gray-700">
                                                    <h4 className="text-sm font-semibold text-gray-300 mb-2">Preisaufschlüsselung:</h4>
                                                    <div className="space-y-1 text-xs text-gray-400">
                                                        <div className="flex justify-between">
                                                            <span>Basispreis:</span>
                                                            <span>€{(pricing.breakdown.basePrice || 0).toFixed(2)}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span>RAM ({ram}GB):</span>
                                                            <span>€{pricing.breakdown.ramCost.toFixed(2)}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span>vCPU ({cpu} Kerne):</span>
                                                            <span>€{pricing.breakdown.cpuCost.toFixed(2)}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span>Speicher ({storage}GB):</span>
                                                            <span>€{pricing.breakdown.storageCost.toFixed(2)}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span>IPv4 ({ipv4Sel?.name || 'Lädt...'}):</span>
                                                            <span>€{pricing.breakdown.ipv4Cost.toFixed(2)}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span>Traffic ({(ipv4Sel as any)?.trafficIncluded || 1}TB enthalten):</span>
                                                            <span className="text-blue-300">Kostenlos</span>
                                                        </div>
                                                        {(ipv4Sel as any)?.trafficPricePerTB && (
                                                            <div className="flex justify-between text-xs text-gray-400">
                                                                <span>Zusätzlicher Traffic:</span>
                                                                <span>€{(ipv4Sel as any).trafficPricePerTB}/TB</span>
                                                            </div>
                                                        )}
                                                        {pricing.breakdown.virtualizationSurcharge > 0 && (
                                                            <div className="flex justify-between">
                                                                <span>KVM Surcharge (5%):</span>
                                                                <span>€{pricing.breakdown.virtualizationSurcharge.toFixed(2)}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                            {pricing.setupFee > 0 && (
                                                <div className="mt-4 p-3 bg-orange-900/20 rounded-lg border border-orange-700">
                                                    <h4 className="text-sm font-semibold text-orange-300 mb-2">Einrichtungsgebühren (einmalig):</h4>
                                                    <div className="space-y-1 text-xs text-orange-200">
                                                        <div className="flex justify-between">
                                                            <span>IPv4 Einrichtungsgebühr:</span>
                                                            <span className="text-orange-400">€{pricing.setupFee.toFixed(2)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <p className="text-gray-400">Preise werden geladen...</p>
                                    )}
                                    <div className="border-t border-gray-700 mt-6 pt-6">
                                        {SOLD_OUT ? (
                                            <button
                                                className="inline-block bg-gray-500 text-white px-8 py-4 rounded-2xl font-bold shadow-xl cursor-not-allowed transition duration-300 backdrop-blur-xl ring-2 ring-gray-700 focus:outline-none focus:ring-4 focus:ring-gray-600"
                                                disabled
                                            >
                                                Nicht verfügbar
                                            </button>
                                        ) : (
                                            <div className="flex gap-4 flex-wrap">
                                                <button
                                                    onClick={handleAddToCart}
                                                    disabled={cartLoading}
                                                    className="inline-flex items-center gap-2 bg-green-700 text-white px-8 py-4 rounded-2xl font-bold shadow-xl hover:bg-green-600 transition duration-300 backdrop-blur-xl ring-2 ring-gray-700 hover:ring-gray-500 focus:outline-none focus:ring-4 focus:ring-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    <ShoppingCartIcon className="w-5 h-5" />
                                                    {cartLoading ? 'Hinzufügen...' : 'In den Warenkorb'}
                                                </button>
                                                <Link
                                                    href="/checkout"
                                                    className="hover:cursor-pointer inline-block bg-blue-700 text-white px-8 py-4 rounded-2xl font-bold shadow-xl hover:bg-blue-600 transition duration-300 backdrop-blur-xl ring-2 ring-gray-700 hover:ring-gray-500 focus:outline-none focus:ring-4 focus:ring-gray-600"
                                                >
                                                    Direkt zur Kasse
                                                </Link>
                                            </div>
                                        )}
                                        <p className="mt-3 text-xs text-gray-300">
                                            In den Warenkorb legen, um mit anderen Produkten zu vergleichen, oder direkt zur Kasse gehen.
                                            <br />
                                            Sie können{" "}
                                            <span className="font-semibold text-gray-300">
                                                Rabatte anwenden
                                            </span>
                                            , Konfigurationen ändern und die Zahlungswährung im
                                            nächsten Schritt.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <CartNotification 
            show={showNotification}
            message={notificationMessage}
            type={notificationType}
            onClose={() => setShowNotification(false)}
        />
        </>
    );
}
