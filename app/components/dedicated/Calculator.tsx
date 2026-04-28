"use client";
import {
    Listbox,
    ListboxButton,
    ListboxOption,
    ListboxOptions,
} from "@headlessui/react";
import {
    ChevronUpDownIcon,
    CpuChipIcon,
    GlobeAltIcon,
    ServerStackIcon,
    ShoppingCartIcon,
} from "@heroicons/react/24/outline";
import Image from "next/image";
import Link from "next/link";
import * as React from "react";
import { useProducts, transformDedicatedProduct } from "@/lib/hooks/useProducts";
import { ServerType } from "@/lib/types/products";
import { useDedicatedCart } from "@/lib/hooks/useDedicatedCart";
import { useConfigOptions } from "@/lib/hooks/useConfigOptions";
import CartNotification from "../cart/CartNotification";

// Configuration options fetched from server to prevent client-side manipulation

function classNames(...classes: string[]) {
    return classes.filter(Boolean).join(" ");
}

function ModernBar({ value }: { value: number; gradient: string }) {
    return (
        <div className="w-full h-3 rounded-full bg-gray-900/70 shadow-inner">
            <div
                className={`h-full rounded-full bg-blue-400/80 transition-all shadow-lg`}
                style={{
                    width: `${value}%`,
                    transition: "width 0.7s cubic-bezier(.4,2,.6,1)",
                }}
            />
        </div>
    );
}

function srvCalc(server: ServerType) {
    const cpuScore = Math.min(
        ((server.threadsPerCPU * server.totalCPUs * (server.maxPerCore ?? 2.5)) /
            120) *
            100,
        100
    );
    const ramScore = Math.min((server.ram / 384) * 100, 100);
    const storageScore = Math.min((server.totalStorage / 16) * 100, 100);
    const storageTypeScore = server.worthStorageType === "SSD" ? 100 : 60;
    const net = server.internetSpeed[0] || 1000;
    const networkScore = net >= 10000 ? 100 : net >= 1000 ? 50 : 0;
    const total =
        cpuScore * 0.4 +
        ramScore * 0.25 +
        storageScore * 0.2 +
        storageTypeScore * 0.1 +
        networkScore * 0.05;
    return Math.round(Math.max(0, Math.min(total, 100)));
}

const serverStyles = [
    {
        gradient: "from-green-400 via-blue-400 to-blue-600",
        icon: ServerStackIcon,
        iconBg: "bg-gray-700",
    },
    {
        gradient: "from-yellow-400 via-orange-400 to-pink-500",
        icon: CpuChipIcon,
        iconBg: "bg-blue-700",
    },
    {
        gradient: "from-purple-500 via-fuchsia-500 to-red-500",
        icon: GlobeAltIcon,
        iconBg: "bg-orange-700",
    },
];


function ScoringInfo() {
    const [show, setShow] = React.useState(false);
    return (
        <div className="flex justify-center mt-3 relative">
            <div className="relative">
                <span
                    className="inline-block cursor-pointer text-blue-300 text-lg font-bold align-middle select-none"
                    onMouseEnter={() => setShow(true)}
                    onMouseLeave={() => setShow(false)}
                    tabIndex={0}
                    onFocus={() => setShow(true)}
                    onBlur={() => setShow(false)}
                >
                    ?
                </span>
                {show && (
                    <div
                        className="absolute left-1/2 -translate-x-1/2 mt-2 w-80 bg-gray-700 text-gray-100 text-xs rounded-xl shadow-2xl p-4 z-30 transition-opacity duration-200"
                        style={{ pointerEvents: "auto" }}
                    >
                        <strong>Wie wird der Score berechnet?</strong>
                        <ul className="list-disc ml-5 mt-2 mb-2">
                            <li>CPU: 40%</li>
                            <li>RAM: 25%</li>
                            <li>Speicher: 20%</li>
                            <li>Speichertyp: 10% (SSD besser)</li>
                            <li>Netzwerk: 5%</li>
                        </ul>
                        <span className="block mt-2 text-yellow-300">
                            Hinweis: Nur Sie können entscheiden, was Sie spezifisch benötigen. Dieser
                            Score ist eine allgemeine Richtlinie und spiegelt möglicherweise nicht Ihre einzigartigen
                            Anforderungen wider.
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function DediCalculator() {
    // Fetch products from API
    const { products, loading, error } = useProducts('DEDICATED');
    
    // Transform API products to calculator format and filter out sold out servers
    const servers = React.useMemo(() => {
        return products
            .filter(product => product.status !== 'SOLD_OUT')
            .map(transformDedicatedProduct);
    }, [products]);

    const [selectedServer, setSelectedServer] = React.useState<
        (typeof servers)[0] | null
    >(null);

    // Load server configuration options (after selectedServer is available)
    const { options: configOptions, loading: configLoading, error: configError } = useConfigOptions('DEDICATED', undefined, selectedServer?.product);

    const internetSpeeds = React.useMemo(() => configOptions.internetSpeeds || [], [configOptions.internetSpeeds]);
    const ipv4ConfigOptions = React.useMemo(() => configOptions.ipv4Options || [], [configOptions.ipv4Options]);
    const systemsConfigOptions = React.useMemo(() => configOptions.systems || [], [configOptions.systems]);
    
    // Dedicated cart functionality
    const { addToCart, loading: cartLoading } = useDedicatedCart();
    const [showNotification, setShowNotification] = React.useState(false);
    const [notificationMessage, setNotificationMessage] = React.useState('');
    const [notificationType, setNotificationType] = React.useState<'success' | 'error' | 'info'>('success');
    const [ipv4Sel, setSelectedIPv4] = React.useState(ipv4ConfigOptions[0] || null);
    const [selectedOS, setSelectedOS] = React.useState<
        (typeof systemsConfigOptions)[0] | null
    >(systemsConfigOptions[0] || null);
    const [internetSpeedValue, setInternetSpeedValue] = React.useState(
        internetSpeeds[0] || null
    );
    const configuratorRef = React.useRef<HTMLDivElement>(null);

    // Update default selections when config options load
    React.useEffect(() => {
        if (ipv4ConfigOptions.length > 0 && !ipv4Sel) {
            setSelectedIPv4(ipv4ConfigOptions[0]);
        }
    }, [ipv4ConfigOptions, ipv4Sel]);

    React.useEffect(() => {
        if (systemsConfigOptions.length > 0 && !selectedOS) {
            setSelectedOS(systemsConfigOptions[0]);
        }
    }, [systemsConfigOptions, selectedOS]);

    React.useEffect(() => {
        if (internetSpeeds.length > 0 && !internetSpeedValue) {
            setInternetSpeedValue(internetSpeeds[0]);
        }
    }, [internetSpeeds, internetSpeedValue]);

    // State for pricing
    const [pricing, setPricing] = React.useState<any>(null)
    const [pricingLoading, setPricingLoading] = React.useState(false)
    const [pricingError, setPricingError] = React.useState<string | null>(null)

    // Calculate pricing server-side whenever configuration changes
    const calculatePricing = React.useCallback(async () => {
        if (!selectedServer) return

        setPricingLoading(true)
        setPricingError(null)
        
        try {
            const response = await fetch('/api/pricing/calculate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: 'DEDICATED',
                    configuration: {
                        productId: selectedServer.product,
                        ipv4Count: ipv4Sel.id,
                        internetSpeed: internetSpeedValue.strength
                    }
                })
            })

            if (!response.ok) {
                throw new Error('Preisberechnung fehlgeschlagen')
            }

            const data = await response.json()
            if (data.success) {
                setPricing(data.pricing)
            } else {
                throw new Error(data.error || 'Preisberechnung fehlgeschlagen')
            }
        } catch (error: any) {
            console.error('Dedicated pricing calculation error:', {
                selectedServer: selectedServer ? {
                    id: selectedServer.id,
                    product: selectedServer.product,
                    server: selectedServer.server
                } : null,
                configuration: {
                    productId: selectedServer?.product,
                    ipv4Count: ipv4Sel?.id,
                    internetSpeed: internetSpeedValue?.strength
                },
                error: error.message
            })
            setPricingError(error.message || 'Preisberechnung fehlgeschlagen')
        } finally {
            setPricingLoading(false)
        }
    }, [selectedServer, ipv4Sel, internetSpeedValue])

    // Calculate pricing when configuration changes
    React.useEffect(() => {
        calculatePricing()
    }, [calculatePricing])

    // Add to cart function
    const handleAddToCart = async () => {
        if (!selectedServer || !pricing) {
            setNotificationMessage('Bitte warten Sie, bis die Preisberechnung abgeschlossen ist.');
            setNotificationType('error');
            setShowNotification(true);
            return;
        }
        
        // Handle both object and string CPU formats for backwards compatibility
        const cpuModel = typeof selectedServer.cpu === 'object' && selectedServer.cpu?.model 
            ? selectedServer.cpu.model 
            : String(selectedServer.cpu || 'Intel Xeon');
            
        const cpuCores = typeof selectedServer.cpu === 'object' && selectedServer.cpu?.cores 
            ? selectedServer.cpu.cores 
            : selectedServer.threadsPerCPU || 1;
        
        const configuration = {
            cpuFamily: cpuModel, // Use model as family identifier
            ram: selectedServer.ram || 1,
            cpu: cpuCores,
            storage: selectedServer.totalStorage || 100, // Use numeric storage value
            template: selectedOS?.name || "ubuntu-22.10-lts-server",
            ipv4Count: ipv4Sel?.id || 1,
            datacenter: selectedServer.location || 'Karlsruhe',
            internetSpeed: internetSpeedValue?.strength || 100
        };

        const productName = `${selectedServer.server} - ${selectedServer.ram}GB RAM, ${cpuModel}`;
        
        const result = await addToCart({
            productId: selectedServer.product,
            name: productName,
            configuration: configuration
        });

        if (result.success) {
            setNotificationMessage(`${productName} wurde zum Warenkorb hinzugefügt`);
            setNotificationType('success');
            setShowNotification(true);
        } else {
            setNotificationMessage(result.error || 'Fehler beim Hinzufügen zum Warenkorb');
            setNotificationType('error');
            setShowNotification(true);
        }
    };

    function handleChange(server: (typeof servers)[0]) {
        setSelectedServer(server);
        setInternetSpeedValue(
            internetSpeeds.find(
                (speed) => speed.strength === server.internetSpeed[0]
            ) || internetSpeeds[0]
        );
        setTimeout(() => {
            configuratorRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
        }, 100);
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
                {(loading || configLoading) && (
                    <div className="flex justify-center items-center mb-12">
                        <div className="flex items-center space-x-3 bg-gray-800 px-6 py-4 rounded-lg">
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                            <span className="text-gray-300">Dedizierte Server werden geladen...</span>
                        </div>
                    </div>
                )}

                {/* Error State */}
                {(error || configError) && !(loading || configLoading) && (
                    <div className="flex justify-center items-center mb-12">
                        <div className="bg-red-900/50 border border-red-700 px-6 py-4 rounded-lg">
                            <span className="text-red-300">
                                Server konnten nicht geladen werden: {error || configError}
                            </span>
                        </div>
                    </div>
                )}

                {/* Server Selection */}
                <div className="justify-center gap-8 mb-12 flex-wrap grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                    {servers.map((server, idx) => {
                        const style = serverStyles[idx % serverStyles.length];
                        return (
                            <div
                                key={server.id}
                                className="relative flex-shrink-0 "
                            >
                                <div
                                    onClick={() => !server.soldout && handleChange(server)}
                                    className={classNames(
                                        "flex flex-col items-center px-8 py-6 rounded-2xl border shadow-lg transition-all duration-300 w-full h-full cursor-pointer",
                                        selectedServer?.id === server.id
                                            ? "ring-4 ring-gray-500/70 scale-105 bg-gradient-to-br bg-gray-800"
                                            : "border-gray-800",
                                        "hover:shadow-blue-700/30",
                                        server.soldout ? "pointer-events-none opacity-60" : "",
                                        server.special ? "shimmer-glow" : ""
                                    )}
                                >
                                    <div className="flex flex-col items-center justify-between h-full w-full">
                                        {/* Box the logo for consistent height and vertical alignment */}
                                        <div className="flex items-center justify-center w-full h-20 mb-6 mt-6">
                                            <span
                                                className={`flex items-center justify-center h-16 w-16 rounded-full ${style.iconBg} border-2 border-gray-700 shadow-lg`}
                                            >
                                                <style.icon className="h-8 w-8 text-gray-100 drop-shadow" />
                                            </span>
                                        </div>
                                        <span className="text-lg font-bold text-gray-100 mb-2">
                                            {server.server}
                                        </span>
                                        <span className="text-xs text-gray-300 text-center">
                                            {server.totalCPUs}x {typeof server.cpu === 'object' && server.cpu.model ? server.cpu.model : String(server.cpu)} - {typeof server.cpu === 'object' && server.cpu.cores ? `${server.cpu.cores}C/${server.cpu.threads}T` : 'CPU'} CPU{server.totalCPUs > 1 ? 's' : ''}
                                        </span>
                                        <span className="text-xs text-gray-300 text-center">
                                            {server.ram} GB {server.ramType}
                                        </span>
                                        <span className="text-xs text-gray-300 text-center mb-4">
                                            {server.exactStorageConfig}
                                        </span>
                                        <div className="flex-1 flex flex-col justify-end w-full">
                                            <div className="w-full flex flex-col items-center justify-center">
                                                <div className="flex flex-col gap-2 justify-center items-center max-w-full text-wrap">
                                                    <span className="flex items-center px-3 py-1 rounded-full bg-gray-600/80 text-xs font-semibold text-white shadow whitespace-nowrap h-7">
                                                        {server.internetSpeed[0]} Mbit
                                                    </span>
                                                    {server.raidCompatible && (
                                                        <span className="flex items-center px-3 py-1 rounded-full bg-gray-600/80 text-xs font-semibold text-white shadow whitespace-nowrap h-7">
                                                            RAID kompatibel
                                                        </span>
                                                    )}
                                                    {server.powerMgmtSelf && (
                                                        <span className="flex items-center px-3 py-1 rounded-full bg-gray-600/80 text-xs font-semibold text-white shadow whitespace-nowrap h-7">
                                                            Selfserviced Power Management
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        {/* Tags section moved inside card box */}
                                        <div className="w-full mt-4">
                                            <ModernBar
                                                value={srvCalc(server)}
                                                gradient={style.gradient}
                                            />
                                            <ScoringInfo />
                                        </div>
                                        <div className="mt-4 text-center">
                                            <span className="text-lg font-semibold text-gray-100">
                                                {server.price.toFixed(2)} €
                                            </span>
                                            <span className="text-sm text-gray-400">
                                                {server.setup > 0 && (
                                                    <>
                                                        {" "}+{server.setup.toFixed(2)} € setup
                                                    </>
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
                {selectedServer && (
                    <>
                        {ipv4ConfigOptions.length > 0 && systemsConfigOptions.length > 0 ? (
                            <>
                                <h2 className="text-2xl font-bold text-gray-200 mb-6 tracking-wide uppercase text-center fade-in">
                                    Konfiguration
                                </h2>
                {/* Main grid: config left, summary right */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
                    {/* Left: Configuration */}
                    <div className="space-y-10 container mx-auto px-4">
                        {/* IPv4 */}
                        <div className="transition-all duration-500">
                            <label className="block text-sm font-semibold text-gray-300 mb-2 drop-shadow">
                                IPv4 Subnetz
                            </label>
                            <Listbox value={ipv4Sel} onChange={setSelectedIPv4}>
                                <ListboxButton className="w-full bg-gray-900 text-gray-200 rounded-xl py-3 px-5 text-left flex justify-between items-center border border-gray-600 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400 shadow-lg transition-all duration-300">
                                    <span>{ipv4Sel?.name || "IPv4 Optionen werden geladen..."}</span>
                                    <ChevronUpDownIcon className="w-5 h-5 text-gray-400" />
                                </ListboxButton>
                                <ListboxOptions className="max-w-full mt-2 bg-gray-900 rounded-xl shadow-2xl border border-gray-600 z-20 transition-all duration-300 overflow-y-scroll max-h-60">
                                    {ipv4ConfigOptions.map((ipv4) => (
                                        <ListboxOption key={ipv4.id} value={ipv4}>
                                            {({ focus, selected }) => (
                                                <div
                                                    className={classNames(
                                                        "px-5 py-3 cursor-pointer transition-colors duration-200 rounded-lg",
                                                        focus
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
                                                            <div className="text-xs text-blue-300 mt-1">
                                                                📊 {ipv4.trafficIncluded || 1}TB Traffic enthalten
                                                            </div>
                                                        </div>
                                                        <div className="text-right ml-4 flex-shrink-0">
                                                            <span className="text-sm text-gray-400">
                                                                {ipv4.price === 0 ? 'Frei' : `+€${ipv4.price.toFixed(2)}/30 Tage`}
                                                            </span>
                                                            {ipv4.setupFee > 0 && (
                                                                <div className="text-xs text-orange-400 whitespace-nowrap">
                                                                    +€{ipv4.setupFee.toFixed(2)} Einrichtungsgebühr
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="mt-2 text-xs text-gray-400">
                                                        {ipv4.price === 0 
                                                            ? `Erste IPv4 Adresse ist enthalten` 
                                                            : `${ipv4.id - 1} zusätzliche IPv4 Adresse${ipv4.id > 2 ? 'en' : ''} - €${ipv4.price / (ipv4.id - 1)} pro Adresse`
                                                        }
                                                    </div>
                                                </div>
                                            )}
                                        </ListboxOption>
                                    ))}
                                </ListboxOptions>
                            </Listbox>
                            <div className="mt-3 p-3 bg-gray-800/50 rounded-lg border border-gray-600">
                                <div className="text-sm font-medium text-gray-200 mb-2">
                                    Aktuelle Auswahl: {ipv4Sel?.name || "Lädt..."}
                                </div>
                                <div className="space-y-1 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Monatliche Kosten:</span>
                                        <span className="text-gray-200">
                                            {ipv4Sel?.price === 0 ? 'Frei (enthalten)' : `€${ipv4Sel?.price}/30 Tage`}
                                        </span>
                                    </div>
                                    {ipv4Sel?.setupFee > 0 && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-400">Einrichtungsgebühr (einmalig):</span>
                                            <span className="text-orange-300">€{ipv4Sel.setupFee}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Traffic enthalten:</span>
                                        <span className="text-blue-300">📊 {ipv4Sel?.trafficIncluded || 1}TB/30 Tage</span>
                                    </div>
                                    {ipv4Sel?.trafficPricePerTB && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-400">Zusätzlicher Traffic (pro TB):</span>
                                            <span className="text-orange-300">€{ipv4Sel.trafficPricePerTB}/TB</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        {/* Betriebssystem */}
                        <div className="transition-all duration-500">
                            <label className="block text-sm font-semibold text-gray-300 mb-2 drop-shadow">
                                Betriebssystem
                            </label>
                            <Listbox value={selectedOS} onChange={setSelectedOS}>
                                <ListboxButton className="w-full bg-gray-900 text-gray-200 rounded-xl py-3 px-5 text-left flex justify-between items-center border border-gray-600 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400 shadow-lg transition-all duration-300">
                                    <span>
                                        {selectedOS && (
                                            <>
                                                <Image
                                                    src={selectedOS.logo}
                                                    alt={selectedOS.name}
                                                    height={24}
                                                    width={24}
                                                    className="w-6 h-6 mr-2 inline"
                                                />
                                                {selectedOS.name}
                                            </>
                                        )}
                                        {!selectedOS && "Betriebssystem Optionen werden geladen..."}
                                    </span>
                                    <ChevronUpDownIcon className="w-5 h-5 text-gray-400" />
                                </ListboxButton>
                                <ListboxOptions className="max-w-full mt-2 bg-gray-900 rounded-xl shadow-2xl border border-gray-600 z-20 transition-all duration-300 overflow-y-scroll max-h-60">
                                    {systemsConfigOptions.map((system) => (
                                        <ListboxOption key={system.typo} value={system}>
                                            {({ focus, selected }) => (
                                                <div
                                                    className={classNames(
                                                        "px-5 py-3 cursor-pointer transition-colors duration-200 rounded-lg",
                                                        focus
                                                            ? "bg-gray-800 text-gray-100 shadow-lg"
                                                            : "text-gray-200",
                                                        selected
                                                            ? "font-bold bg-gray-800/80"
                                                            : "font-normal"
                                                    )}
                                                >
                                                    <div className="flex flex-row items-center gap-2">
                                                        <Image
                                                            src={system.logo}
                                                            alt={system.name}
                                                            height={24}
                                                            width={24}
                                                            className="w-6 h-6 mr-2 inline"
                                                        />
                                                        <div className="flex flex-col">
                                                            <span>{system.name}</span>
                                                            <span className="text-xs text-gray-400">
                                                                {system.description}
                                                            </span>
                                                            <span
                                                                className={`text-xs ${
                                                                    system.support
                                                                        ? "text-green-400"
                                                                        : "text-red-400"
                                                                }`}
                                                            >
                                                                {system.support
                                                                    ? "Support verfügbar"
                                                                    : "Kein Support verfügbar"}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </ListboxOption>
                                    ))}
                                </ListboxOptions>
                            </Listbox>
                        </div>
                        {/* Internetgeschwindigkeit */}
                        {selectedServer && selectedServer.internetSpeed.length > 1 && (
                            <div className="transition-all duration-500">
                                <label className="block text-sm font-semibold text-gray-300 mb-2 drop-shadow">
                                    Internet Geschwindigkeit
                                </label>
                                <Listbox
                                    value={internetSpeedValue}
                                    onChange={setInternetSpeedValue}
                                >
                                    <ListboxButton className="w-full bg-gray-900 text-gray-200 rounded-xl py-3 px-5 text-left flex justify-between items-center border border-gray-600 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400 shadow-lg transition-all duration-300">
                                        <span>{internetSpeedValue?.name || "Internet Geschwindigkeit Optionen werden geladen..."}</span>
                                        <ChevronUpDownIcon className="w-5 h-5 text-gray-400" />
                                    </ListboxButton>
                                    <ListboxOptions className="max-w-full mt-2 bg-gray-900 rounded-xl shadow-2xl border border-gray-600 z-20 transition-all duration-300 overflow-y-scroll max-h-60">
                                        {internetSpeeds.map((speed) => (
                                            <ListboxOption key={speed.id} value={speed}>
                                                {({ focus, selected }) => (
                                                    <div
                                                        className={classNames(
                                                            "px-5 py-3 cursor-pointer transition-colors duration-200 rounded-lg",
                                                            focus
                                                                ? "bg-gray-800 text-gray-100 shadow-lg"
                                                                : "text-gray-200",
                                                            selected
                                                                ? "font-bold bg-gray-800/80"
                                                                : "font-normal"
                                                        )}
                                                    >
                                                        <div className="flex justify-between items-center">
                                                            <span>{speed.name}</span>
                                                            <span className="text-sm text-gray-400">
                                                                Server berechnet
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-gray-400">
                                                            Preise werden serverseitig berechnet
                                                        </p>
                                                    </div>
                                                )}
                                            </ListboxOption>
                                        ))}
                                    </ListboxOptions>
                                </Listbox>
                                <p className="mt-2 text-xs text-gray-400">
                                    Aktuelle Auswahl: {internetSpeedValue?.name || "Lädt..."} - Preise werden serverseitig berechnet
                                </p>
                            </div>
                        )}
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
                                        <span className="font-semibold text-gray-300">Server:</span>
                                        <span>{selectedServer ? selectedServer.server : ""}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">Standort:</span>
                                        <span>{selectedServer ? selectedServer.location : ""}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">
                                            IPv4 Subnetz:
                                        </span>
                                        <span>{ipv4Sel?.name || "Lädt..."}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">
                                            Traffic enthalten:
                                        </span>
                                        <span className="text-blue-300">
                                            📊 {(ipv4Sel as any)?.trafficIncluded || 1}TB/30 Tage
                                        </span>
                                    </div>
                                    {(ipv4Sel as any)?.trafficPricePerTB && (
                                        <div className="flex justify-between">
                                            <span className="font-semibold text-gray-300">
                                                Zusätzlicher Traffic (pro TB):
                                            </span>
                                            <span className="text-orange-300">
                                                €{(ipv4Sel as any).trafficPricePerTB}/TB
                                            </span>
                                        </div>
                                    )}
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">
                                            Internet Geschwindigkeit:
                                        </span>
                                        <span>{internetSpeedValue?.name || "Lädt..."}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">
                                            Betriebssystem:
                                        </span>
                                        <span>{selectedOS?.name || "Lädt..."}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-gray-300">
                                            CPU:
                                        </span>
                                        <span>
                                            {selectedServer
                                                ? typeof selectedServer.cpu === "object"
                                                    ? selectedServer.cpu.model
                                                        ? `${selectedServer.cpu.model} (${selectedServer.cpu.cores}C/${selectedServer.cpu.threads}T)`
                                                        : String(selectedServer.cpu.model || selectedServer.cpu)
                                                    : String(selectedServer.cpu)
                                                : ""}
                                        </span>
                                    </div>
                                </div>
                                <div className="mt-8 border-t border-gray-700 pt-6">
                                    <h3 className="text-lg font-bold text-gray-200 drop-shadow-lg">
                                        Gesamtkosten:
                                    </h3>
                                    {pricingLoading ? (
                                        <div className="flex items-center space-x-2">
                                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
                                            <span className="text-gray-300">Berechnung läuft...</span>
                                        </div>
                                    ) : pricingError ? (
                                        <p className="text-red-400 text-sm">{pricingError}</p>
                                    ) : pricing ? (
                                        <>
                                            <div className="space-y-4">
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
                                                        <span className="text-lg font-semibold text-gray-300">Gesamt:</span>
                                                        <span className="text-3xl font-extrabold text-blue-400">
                                                            {pricing.totalPrice.toFixed(2)} €
                                                        </span>
                                                    </div>
                                                </div>
                                                <p className="text-xs text-gray-400 text-center">
                                                    Preis pro 30 Tage, einschließlich 19% MwSt.
                                                </p>
                                            </div>
                                            
                                            {/* Pricing Breakdown */}
                                            {pricing.breakdown && (
                                                <div className="mt-6 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                                                    <h4 className="text-sm font-semibold text-gray-300 mb-3">Preisaufschlüsselung:</h4>
                                                    <div className="space-y-2 text-sm text-gray-400">
                                                        <div className="flex justify-between">
                                                            <span>Basispreis:</span>
                                                            <span>€{(pricing.breakdown.basePrice || 0).toFixed(2)}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span>IPv4 ({ipv4Sel?.name || 'Lädt...'}):</span>
                                                            <span>€{pricing.breakdown.ipv4Cost.toFixed(2)}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span>Internet ({internetSpeedValue?.name || 'Lädt...'}):</span>
                                                            <span>€{pricing.breakdown.internetSpeedCost.toFixed(2)}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span>Traffic ({(ipv4Sel as any)?.trafficIncluded || 1}TB enthalten):</span>
                                                            <span className="text-blue-300">Kostenlos</span>
                                                        </div>
                                                        {(ipv4Sel as any)?.trafficPricePerTB && (
                                                            <div className="flex justify-between text-xs text-gray-400">
                                                                <span>Zusätzlicher Traffic (pro TB):</span>
                                                                <span>€{(ipv4Sel as any).trafficPricePerTB}/TB</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    
                                                    {pricing.setupFee > 0 && (
                                                        <div className="mt-4 p-3 bg-orange-900/20 rounded-lg border border-orange-700">
                                                            <h4 className="text-sm font-semibold text-orange-300 mb-2">Einrichtungsgebühren (einmalig):</h4>
                                                            <div className="space-y-1 text-xs text-orange-200">
                                                                {pricing.breakdown.serverSetupFee > 0 && (
                                                                    <div className="flex justify-between">
                                                                        <span>Server Einrichtungsgebühr (einmalig):</span>
                                                                        <span className="text-orange-400">€{pricing.breakdown.serverSetupFee.toFixed(2)}</span>
                                                                    </div>
                                                                )}
                                                                {pricing.breakdown.ipv4SetupFee > 0 && (
                                                                    <div className="flex justify-between">
                                                                        <span>IPv4 Einrichtungsgebühr (einmalig):</span>
                                                                        <span className="text-orange-400">€{pricing.breakdown.ipv4SetupFee.toFixed(2)}</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <p className="text-gray-400">Wählen Sie einen Server, um die Preise zu sehen</p>
                                    )}
                                    
                                    <div className="border-t border-gray-700 mt-6 pt-6">
                                        {selectedServer?.soldout ? (
                                            <span
                                                className="inline-block bg-gray-500 text-white px-8 py-4 rounded-2xl font-bold shadow-xl cursor-not-allowed transition duration-300 backdrop-blur-xl ring-2 ring-gray-700 focus:outline-none focus:ring-4 focus:ring-gray-600"
                                                aria-disabled="true"
                                            >
                                                Nicht verfügbar
                                            </span>
                                        ) : (
                                            <div className="flex gap-4 flex-wrap">
                                                <button
                                                    onClick={handleAddToCart}
                                                    disabled={cartLoading || !selectedServer}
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
                                            , Konfigurationen ändern und die Zahlungswährung im nächsten
                                            Schritt.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                            </>
                        ) : (
                            <div className="flex justify-center items-center mb-12">
                                <div className="flex items-center space-x-3 bg-gray-800 px-6 py-4 rounded-lg">
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                                    <span className="text-gray-300">Konfigurationsoptionen werden geladen...</span>
                                </div>
                            </div>
                        )}
                    </>
                )}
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
