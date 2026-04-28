"use client";

import { useState, useEffect, useCallback } from "react";
import CPNavbar from "../../components/CPNavbar";
import DashboardFormat from "../../components/main/DashboardFormat";
import ConfirmationModal from "../../components/common/ConfirmationModal";
import { 
    PlusIcon,
    PencilIcon,
    TrashIcon,
    EyeIcon,
    MagnifyingGlassIcon,
    CheckIcon,
    XMarkIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import { Product } from "@/lib/types/products";
import Footer from "@/app/components/Footer";
import AddProductPane from "../../components/AddProductPane";
import ProductPreviewModal from "../../components/ProductPreviewModal";
import VPSEditModal, { VPSEditData } from "../../components/VPSEditModal";
import DedicatedEditModal, { DedicatedEditData } from "../../components/DedicatedEditModal";
import SimpleDedicatedEditModal from "../../components/SimpleDedicatedEditModal";

// Additional interfaces for configuration sections
interface CPUFamily {
    id: string;
    cpuFamily: string;
    name: string;
    description: string;
    basePrice: number;
    ramPricePerGB: number;
    cpuPricePerVCore: number;
    storagePricePer10GB: number;
    configuration?: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

interface Discount {
    id: string;
    code: string;
    type: 'PERCENTAGE' | 'FIXED_AMOUNT';
    value: number;
    description?: string | null;
    maxUses?: number | null;
    usedCount: number;
    minAmount?: number | null;
    maxDiscount?: number | null;
    validFrom: string;
    validUntil?: string | null;
    isActive: boolean;
}

export default function ProductsManagement() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [filterType, setFilterType] = useState<string>("all");
    const [filterStatus, setFilterStatus] = useState<string>("all");
    const [searchTerm, setSearchTerm] = useState("");
    const [confirmationModal, setConfirmationModal] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        onConfirm: () => void;
        productToDelete?: Product;
    }>({
        isOpen: false,
        title: "",
        message: "",
        onConfirm: () => {},
    });

    // Configuration sections state
    const [cpuFamilies, setCpuFamilies] = useState<CPUFamily[]>([]);
    const [discounts, setDiscounts] = useState<Discount[]>([]);
    const [dedicatedConfigs, setDedicatedConfigs] = useState<Product[]>([]);
    
    // IPv4 Configuration state
    const [ipv4Config, setIpv4Config] = useState({
        pricePerIPv4: 1.00,
        setupFee: 0.00,
        maxIPv4PerVPS: 5,
        maxIPv4PerDedicated: 10,
        pricePerTB: 0.50,
        includedTrafficTB: 1.0
    });
    const [ipv4Saving, setIpv4Saving] = useState(false);
    const [ipv4Loading, setIpv4Loading] = useState(true);
    
    // Editing states for configuration sections
    const [editingCPU, setEditingCPU] = useState<string | null>(null);
    const [editingDiscount, setEditingDiscount] = useState<string | null>(null);
    const [tempCPUValues, setTempCPUValues] = useState<CPUFamily | null>(null);
    const [tempDiscountValues, setTempDiscountValues] = useState<Discount | null>(null);
    const [configLoading, setConfigLoading] = useState(false);
    const [configSaving, setConfigSaving] = useState(false);

    // Preview modal state
    const [previewModal, setPreviewModal] = useState<{
        isOpen: boolean;
        product: Product | null;
        action: 'create' | 'edit' | 'delete';
        onConfirm: () => Promise<void>;
    }>({
        isOpen: false,
        product: null,
        action: 'create',
        onConfirm: async () => {}
    });

    // VPS Edit Modal state
    const [vpsEditModal, setVpsEditModal] = useState<{
        isOpen: boolean;
        data: VPSEditData | null;
    }>({
        isOpen: false,
        data: null
    });

    // Dedicated Edit Modal state
    const [dedicatedEditModal, setDedicatedEditModal] = useState<{
        isOpen: boolean;
        data: DedicatedEditData | null;
    }>({
        isOpen: false,
        data: null
    });

    // Fetch products from API (fetch only once)
    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const response = await fetch('/api/products?active=false');
            if (!response.ok) {
                throw new Error(`Failed to fetch: ${response.statusText}`);
            }

            const data = await response.json();
            if (data.success) {
                setProducts(data.products);
                // Update dedicated configs when products change
                const dedicatedProducts = data.products.filter((p: Product) => p.type === 'DEDICATED');
                setDedicatedConfigs(dedicatedProducts);
            } else {
                throw new Error('Invalid response format');
            }
        } catch (err) {
            console.error('Error fetching products:', err);
            setError(err instanceof Error ? err.message : 'Unknown error');
        } finally {
            setLoading(false);
        }
    }, []);

    // Fetch IPv4 settings
    const fetchIPv4Settings = useCallback(async () => {
        try {
            setIpv4Loading(true);
            const response = await fetch('/api/admin/settings?category=ipv4');
            if (response.ok) {
                const data = await response.json();
                const settings = data.settings?.ipv4 || [];
                
                // Map settings to our config state
                const config = {
                    pricePerIPv4: parseFloat(settings.find((s: any) => s.key === 'ipv4_price_per_ip')?.value || '1.00'),
                    setupFee: parseFloat(settings.find((s: any) => s.key === 'ipv4_setup_fee')?.value || '0.00'),
                    maxIPv4PerVPS: parseInt(settings.find((s: any) => s.key === 'ipv4_max_per_vps')?.value || '5'),
                    maxIPv4PerDedicated: parseInt(settings.find((s: any) => s.key === 'ipv4_max_per_dedicated')?.value || '10'),
                    pricePerTB: parseFloat(settings.find((s: any) => s.key === 'traffic_price_per_tb')?.value || '0.50'),
                    includedTrafficTB: parseFloat(settings.find((s: any) => s.key === 'traffic_included_tb')?.value || '1.0')
                };
                
                setIpv4Config(config);
            }
        } catch (error) {
            console.error('Error fetching IPv4 settings:', error);
        } finally {
            setIpv4Loading(false);
        }
    }, []);

    // Fetch configuration sections data (fetch only once)
    const fetchConfigSections = useCallback(async () => {
        try {
            setConfigLoading(true);

            // Fetch CPU families pricing
            const pricingResponse = await fetch('/api/admin/pricing');
            if (pricingResponse.ok) {
                const pricingData = await pricingResponse.json();
                setCpuFamilies(pricingData.pricingPlans || []);
            }

            // Fetch discounts
            const discountsResponse = await fetch('/api/admin/discounts');
            if (discountsResponse.ok) {
                const discountsData = await discountsResponse.json();
                setDiscounts(discountsData.discounts || []);
            }

            // Fetch IPv4 settings
            await fetchIPv4Settings();

            // No need to filter dedicated products here, handled in fetchProducts
        } catch (error) {
            console.error('Error fetching configuration sections:', error);
        } finally {
            setConfigLoading(false);
        }
    }, [fetchIPv4Settings]);

    // Only fetch once on mount
    useEffect(() => {
        fetchProducts();
        fetchConfigSections();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Handle successful product creation from modals
    const handleProductCreated = (newProduct: Product) => {
        setProducts([...products, newProduct]);
        fetchProducts(); // Refresh the list to ensure we have the latest data
    };

    // Delete a product
    const deleteProduct = async (productId: string) => {
        try {
            const response = await fetch(`/api/products?id=${productId}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                throw new Error(`Failed to delete product: ${response.statusText}`);
            }

            const data = await response.json();
            if (data.success) {
                setProducts(products.filter(p => p.id !== productId));
            }
        } catch (err) {
            console.error('Error deleting product:', err);
            setError(err instanceof Error ? err.message : 'Failed to delete product');
        }
    };

    // Helper to convert CPUFamily to Product for preview
    const cpuFamilyToProduct = (family: CPUFamily): Product => {
        return {
            id: family.id,
            name: family.name,
            type: 'VPS' as const,
            category: 'VPS Configuration',
            description: family.description,
            basePrice: family.basePrice,
            configuration: JSON.stringify({
                cpu: { pricePerCore: family.cpuPricePerVCore },
                ram: { pricePerGB: family.ramPricePerGB },
                storage: { pricePer10GB: family.storagePricePer10GB }
            }),
            features: [],
            status: family.isActive ? 'ACTIVE' as const : 'INACTIVE' as const,
            cpuFamily: family.cpuFamily,
            ramPricePerGB: family.ramPricePerGB,
            cpuPricePerVCore: family.cpuPricePerVCore,
            storagePricePer10GB: family.storagePricePer10GB,
            createdAt: family.createdAt,
            updatedAt: family.updatedAt
        };
    };

    // Helper to convert Discount to Product for preview
    const discountToProduct = (discount: Discount): Product => {
        return {
            id: discount.id,
            name: `Discount Code: ${discount.code}`,
            type: 'ADDON' as const,
            category: 'Discount',
            description: discount.description || 'Discount code configuration',
            basePrice: discount.type === 'FIXED_AMOUNT' ? discount.value : 0,
            configuration: JSON.stringify({
                type: discount.type,
                value: discount.value,
                maxUses: discount.maxUses,
                minAmount: discount.minAmount,
                maxDiscount: discount.maxDiscount,
                validFrom: discount.validFrom,
                validUntil: discount.validUntil
            }),
            features: [
                `${discount.type === 'PERCENTAGE' ? discount.value + '%' : '€' + discount.value} discount`,
                `Used ${discount.usedCount} of ${discount.maxUses || '∞'} times`,
                discount.validUntil ? `Valid until ${new Date(discount.validUntil).toLocaleDateString()}` : 'No expiry'
            ],
            status: discount.isActive ? 'ACTIVE' as const : 'INACTIVE' as const,
            createdAt: discount.validFrom,
            updatedAt: discount.validFrom
        };
    };

    // Show preview for CPU family changes
    const showCPUPreview = () => {
        if (!tempCPUValues) return;
        setPreviewModal({
            isOpen: true,
            product: cpuFamilyToProduct(tempCPUValues),
            action: 'edit',
            onConfirm: async () => {
                await performCPUSave();
            }
        });
    };

    // Show preview for discount changes  
    const showDiscountPreview = () => {
        if (!tempDiscountValues) return;
        setPreviewModal({
            isOpen: true,
            product: discountToProduct(tempDiscountValues),
            action: 'edit',
            onConfirm: async () => {
                await performDiscountSave();
            }
        });
    };

    // Actual CPU save logic (moved from handleSaveCPU)
    const performCPUSave = async () => {
        if (tempCPUValues && !configSaving) {
            try {
                setConfigSaving(true);
                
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
                        isActive: tempCPUValues.isActive,
                    }),
                });

                if (response.ok) {
                    setCpuFamilies(cpuFamilies.map(family => 
                        family.cpuFamily === tempCPUValues.cpuFamily ? tempCPUValues : family
                    ));
                    setEditingCPU(null);
                    setTempCPUValues(null);
                }
            } catch (error) {
                console.error('Error saving CPU family:', error);
            } finally {
                setConfigSaving(false);
            }
        }
    };

    // Actual discount save logic (moved from handleSaveDiscount)
    const performDiscountSave = async () => {
        if (tempDiscountValues && !configSaving) {
            try {
                setConfigSaving(true);
                
                const response = await fetch(`/api/admin/discounts/${tempDiscountValues.id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(tempDiscountValues),
                });

                if (response.ok) {
                    setDiscounts(discounts.map(discount => 
                        discount.id === tempDiscountValues.id ? tempDiscountValues : discount
                    ));
                    setEditingDiscount(null);
                    setTempDiscountValues(null);
                }
            } catch (error) {
                console.error('Error saving discount:', error);
            } finally {
                setConfigSaving(false);
            }
        }
    };

    // CPU Family configuration handlers
    const handleEditCPU = (family: CPUFamily) => {
        setEditingCPU(family.cpuFamily);
        setTempCPUValues({ ...family });
    };

    // Modified to show preview instead of saving directly
    const handleSaveCPU = () => {
        showCPUPreview();
    };

    const handleCancelCPU = () => {
        setEditingCPU(null);
        setTempCPUValues(null);
    };

    // Discount configuration handlers
    const handleEditDiscount = (discount: Discount) => {
        setEditingDiscount(discount.id);
        setTempDiscountValues({ ...discount });
    };

    // Modified to show preview instead of saving directly
    const handleSaveDiscount = () => {
        showDiscountPreview();
    };

    const handleCancelDiscount = () => {
        setEditingDiscount(null);
        setTempDiscountValues(null);
    };

    // VPS Edit Modal handlers
    const handleEditVPS = (family: CPUFamily) => {
    // Parse configuration from the family
    let config: any = {};
    if (family.configuration) {
      try {
        config = typeof family.configuration === 'string' 
          ? JSON.parse(family.configuration) 
          : family.configuration;
      } catch (error) {
        console.warn('Failed to parse VPS configuration:', error);
      }
    }

    // Convert CPUFamily to VPSEditData format
    const vpsEditData = {
      cpuFamily: family.cpuFamily,
      name: family.name,
      description: family.description,
      basePrice: family.basePrice,
      ramPricePerGB: family.ramPricePerGB,
      cpuPricePerVCore: family.cpuPricePerVCore,
      storagePricePer10GB: family.storagePricePer10GB,
      // IPv4 pricing is now managed in the dedicated IPv4 Configuration section
      // Use configuration values or defaults
      minRam: config.minRam || 1,
      maxRam: config.maxRam || 64,
      minCpu: config.minCpu || 1,
      maxCpu: config.maxCpu || 16,
      minStorage: config.minStorage || 10,
      maxStorage: config.maxStorage || 1000,
      defaultRam: config.defaultRam || 4,
      defaultCpu: config.defaultCpu || 2,
      defaultStorage: config.defaultStorage || 50,
      isActive: family.isActive,
      createdAt: family.createdAt,
      updatedAt: family.updatedAt
    };
        
        setVpsEditModal({
            isOpen: true,
            data: vpsEditData
        });
    };

    const handleVPSEditSuccess = (updatedData: any) => {
        // Update the CPU families list
        setCpuFamilies(cpuFamilies.map(family => 
            family.cpuFamily === updatedData.cpuFamily ? { ...family, ...updatedData } : family
        ));
        setVpsEditModal({ isOpen: false, data: null });
        window.location.reload();
    };

    // Dedicated Edit Modal handlers
    const handleEditDedicated = (product: Product) => {
        // Parse the configuration - handle both string and object cases
        let configuration;
        if (typeof product.configuration === 'string') {
            try {
                configuration = JSON.parse(product.configuration);
            } catch (error) {
                console.error('Failed to parse product configuration:', error);
                configuration = {
                    cpu: { model: '', cores: 0, threads: 0, frequency: '' },
                    ram: { size: 0, type: '', speed: '' },
                    storage: { drives: [], raid: [] },
                    network: { ports: [], includedTraffic: 0, pricePerGB: 0 },
                    power: { consumption: 0, redundancy: false },
                    management: { ipmi: false, kvm: false, rescue: false },
                    locations: [],
                    operatingSystems: []
                };
            }
        } else {
            // Configuration is already an object
            configuration = product.configuration || {
                cpu: { model: '', cores: 0, threads: 0, frequency: '' },
                ram: { size: 0, type: '', speed: '' },
                storage: { drives: [], raid: [] },
                network: { ports: [], includedTraffic: 0, pricePerGB: 0 },
                power: { consumption: 0, redundancy: false },
                management: { ipmi: false, kvm: false, rescue: false },
                locations: [],
                operatingSystems: []
            };
        }

        const dedicatedData: DedicatedEditData = {
            id: product.id,
            type: product.type,
            name: product.name,
            category: product.category,
            description: product.description,
            basePrice: product.basePrice,
            setupFee: configuration.setupFee || 0,
            features: product.features,
            configuration: configuration,
            status: product.status as 'ACTIVE' | 'INACTIVE',
            createdAt: product.createdAt,
            updatedAt: product.updatedAt
        };
        setDedicatedEditModal({ isOpen: true, data: dedicatedData });
    };

    const handleDedicatedEditSuccess = () => {
        console.log('Dedicated edit success, reloading products list');
        
        // Reload the products list
        fetchProducts();
        setDedicatedEditModal({ isOpen: false, data: null });
    };

    // IPv4 Configuration handlers
    const handleIPv4ConfigChange = (field: string, value: number) => {
        setIpv4Config(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSaveIPv4Config = async () => {
        try {
            setIpv4Saving(true);
            
            const settings = [
                { key: 'ipv4_price_per_ip', value: ipv4Config.pricePerIPv4 },
                { key: 'ipv4_setup_fee', value: ipv4Config.setupFee },
                { key: 'ipv4_max_per_vps', value: ipv4Config.maxIPv4PerVPS },
                { key: 'ipv4_max_per_dedicated', value: ipv4Config.maxIPv4PerDedicated },
                { key: 'traffic_price_per_tb', value: ipv4Config.pricePerTB },
                { key: 'traffic_included_tb', value: ipv4Config.includedTrafficTB }
            ];

            const response = await fetch('/api/admin/settings', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ settings })
            });

            if (response.ok) {
                alert('IPv4-Konfiguration erfolgreich gespeichert!');
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Fehler beim Speichern der IPv4-Konfiguration');
            }
        } catch (error) {
            console.error('Error saving IPv4 configuration:', error);
            alert(`Fehler beim Speichern der IPv4-Konfiguration: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`);
        } finally {
            setIpv4Saving(false);
        }
    };

    const handleResetIPv4Config = async () => {
        try {
            // Reset to default values
            const defaultConfig = {
                pricePerIPv4: 1.00,
                setupFee: 0.00,
                maxIPv4PerVPS: 5,
                maxIPv4PerDedicated: 10,
                pricePerTB: 0.50,
                includedTrafficTB: 1.0
            };

            const settings = [
                { key: 'ipv4_price_per_ip', value: defaultConfig.pricePerIPv4 },
                { key: 'ipv4_setup_fee', value: defaultConfig.setupFee },
                { key: 'ipv4_max_per_vps', value: defaultConfig.maxIPv4PerVPS },
                { key: 'ipv4_max_per_dedicated', value: defaultConfig.maxIPv4PerDedicated },
                { key: 'traffic_price_per_tb', value: defaultConfig.pricePerTB },
                { key: 'traffic_included_tb', value: defaultConfig.includedTrafficTB }
            ];

            const response = await fetch('/api/admin/settings', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ settings })
            });

            if (response.ok) {
                setIpv4Config(defaultConfig);
                alert('IPv4-Konfiguration auf Standard zurückgesetzt!');
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Fehler beim Zurücksetzen der IPv4-Konfiguration');
            }
        } catch (error) {
            console.error('Error resetting IPv4 configuration:', error);
            alert(`Fehler beim Zurücksetzen der IPv4-Konfiguration: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`);
        }
    };

    const filteredProducts = products.filter(product => {
        const matchesSearch = 
            product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.type.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = filterType === "all" || product.type === filterType;
        const matchesStatus = filterStatus === "all" || product.status === filterStatus;
        return matchesSearch && matchesType && matchesStatus;
    });

    const productStats = {
        total: products.length,
        active: products.filter(p => p.status === "ACTIVE").length,
        inactive: products.filter(p => p.status === "INACTIVE").length,
        soldOut: products.filter(p => p.status === "SOLD_OUT").length
    };

    const handleDeleteClick = (product: Product) => {
        setConfirmationModal({
            isOpen: true,
            title: "Produkt löschen",
            message: `Sind Sie sicher, dass Sie "${product.name}" löschen möchten? Diese Aktion kann nicht rückgängig gemacht werden.`,
            onConfirm: () => {
                deleteProduct(product.id);
                setConfirmationModal({
                    ...confirmationModal,
                    isOpen: false
                });
            },
            productToDelete: product
        });
    };

    const statusColors = {
        ACTIVE: "bg-green-100 text-green-800",
        INACTIVE: "bg-gray-100 text-gray-800",
        SOLD_OUT: "bg-red-100 text-red-800",
    };

    const typeColors = {
        VPS: "bg-blue-100 text-blue-800",
        DEDICATED: "bg-purple-100 text-purple-800",
        ADDON: "bg-yellow-100 text-yellow-800",
    };

    return (
        <>
        <div className="bg-gray-900 min-h-screen">
            <CPNavbar />
            <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                <div className="mx-auto max-w-7xl">
                    {/* Header */}
                    <div className="mb-8 flex justify-between items-center">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-100 mb-4 flex items-center gap-3">
                                <span className="inline-block w-2 h-8 bg-gradient-to-b from-purple-400 to-purple-500 rounded-full"></span>
                                Produktverwaltung
                            </h1>
                            <p className="text-gray-400">VPS- und Dedicated-Server-Produktkatalog verwalten</p>
                        </div>
                        <div className="flex gap-3">
                            <AddProductPane onProductCreated={handleProductCreated} />
                            <Link 
                                href="/cp/admin"
                                className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                            >
                                ← Zurück zum Admin
                            </Link>
                        </div>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-gray-100">{productStats.total}</div>
                            <div className="text-sm text-gray-400">Gesamt</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-green-400">{productStats.active}</div>
                            <div className="text-sm text-gray-400">Aktiv</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-gray-400">{productStats.inactive}</div>
                            <div className="text-sm text-gray-400">Inaktiv</div>
                        </div>
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-red-400">{productStats.soldOut}</div>
                            <div className="text-sm text-gray-400">Ausverkauft</div>
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="mb-6 flex flex-col sm:flex-row gap-4">
                        <div className="relative flex-1">
                            <MagnifyingGlassIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Produkte nach Name, Typ oder Kategorie suchen..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>
                        <select 
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            className="px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="all">Alle Typen</option>
                            <option value="VPS">VPS</option>
                            <option value="DEDICATED">Dedicated</option>
                            <option value="ADDON">Add-on</option>
                        </select>
                        <select 
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="all">Alle Status</option>
                            <option value="ACTIVE">Aktiv</option>
                            <option value="INACTIVE">Inaktiv</option>
                            <option value="SOLD_OUT">Ausverkauft</option>
                        </select>
                    </div>

                    {/* Loading State */}
                    {loading && (
                        <div className="flex justify-center items-center py-12">
                            <div className="flex items-center space-x-3 bg-gray-800 px-6 py-4 rounded-lg">
                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                                <span className="text-gray-300">Produkte werden geladen...</span>
                            </div>
                        </div>
                    )}

                    {/* Error State */}
                    {error && !loading && (
                        <div className="mb-6 bg-red-900/50 border border-red-700 px-6 py-4 rounded-lg">
                            <span className="text-red-300">Fehler: {error}</span>
                        </div>
                    )}
                    {/* Configuration Sections */}
                    
                    {/* VPS Configuration Section */}
                    <div className="mt-8">
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-700/50">
                                <h2 className="text-xl font-semibold text-gray-100">
                                    VPS-Konfiguration
                                </h2>
                                <p className="text-gray-400 text-sm">CPU-Familien-Preise für VPS-Produkte konfigurieren</p>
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
                                    <tbody className="bg-gray-800/20 divide-y divide-gray-700">
                                        {cpuFamilies.map((family) => (
                                            <tr key={family.cpuFamily} className="hover:bg-gray-700/20">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div>
                                                        <div className="text-sm font-medium text-gray-100">{family.name}</div>
                                                        <div className="text-sm text-gray-400">{family.description}</div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                                    €{(family.basePrice || 0).toFixed(2)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                                    €{(family.ramPricePerGB || 0).toFixed(2)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                                    €{(family.cpuPricePerVCore || 0).toFixed(2)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                                    €{(family.storagePricePer10GB || 0).toFixed(2)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                    <button
                                                        onClick={() => handleEditVPS(family)}
                                                        className="text-blue-400 hover:text-blue-300 p-1 rounded"
                                                        title="VPS-Konfiguration bearbeiten"
                                                    >
                                                        <PencilIcon className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* IPv4 Configuration Section */}
                    <div className="mt-8">
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-700/50">
                                <h2 className="text-xl font-semibold text-gray-100">
                                    IPv4-Konfiguration
                                </h2>
                                <p className="text-gray-400 text-sm">IPv4-Preise, buchbare Mengen und Traffic-Preise konfigurieren</p>
                            </div>
                            <div className="p-6">
                                {ipv4Loading ? (
                                    <div className="flex items-center justify-center py-8">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                                        <span className="ml-2 text-gray-400">IPv4-Konfiguration wird geladen...</span>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {/* IPv4 Pricing Configuration */}
                                        <div className="bg-gray-700/30 p-4 rounded-lg">
                                            <h3 className="text-lg font-medium text-gray-100 mb-4">IPv4-Preise</h3>
                                            <div className="space-y-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                                        Preis pro IPv4 (€/Monat)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        value={ipv4Config.pricePerIPv4}
                                                        onChange={(e) => handleIPv4ConfigChange('pricePerIPv4', parseFloat(e.target.value) || 0)}
                                                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                                                    />
                                                    <p className="text-xs text-gray-400 mt-1">Monatliche Kosten pro zusätzlicher IPv4-Adresse</p>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                                        IPv4-Einrichtungsgebühr (€)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        value={ipv4Config.setupFee}
                                                        onChange={(e) => handleIPv4ConfigChange('setupFee', parseFloat(e.target.value) || 0)}
                                                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                                                    />
                                                    <p className="text-xs text-gray-400 mt-1">Einmalige Einrichtungsgebühr für zusätzliche IPv4-Adressen</p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* IPv4 Bookable Amounts */}
                                        <div className="bg-gray-700/30 p-4 rounded-lg">
                                            <h3 className="text-lg font-medium text-gray-100 mb-4">Buchbare Mengen</h3>
                                            <div className="space-y-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                                        Maximum IPv4 pro VPS
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max="10"
                                                        value={ipv4Config.maxIPv4PerVPS}
                                                        onChange={(e) => handleIPv4ConfigChange('maxIPv4PerVPS', parseInt(e.target.value) || 1)}
                                                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                                                    />
                                                    <p className="text-xs text-gray-400 mt-1">Maximale IPv4-Adressen pro VPS-Instanz</p>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                                        Maximum IPv4 pro Dedicated
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max="50"
                                                        value={ipv4Config.maxIPv4PerDedicated}
                                                        onChange={(e) => handleIPv4ConfigChange('maxIPv4PerDedicated', parseInt(e.target.value) || 1)}
                                                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                                                    />
                                                    <p className="text-xs text-gray-400 mt-1">Maximale IPv4-Adressen pro Dedicated-Server</p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Traffic Pricing */}
                                        <div className="bg-gray-700/30 p-4 rounded-lg">
                                            <h3 className="text-lg font-medium text-gray-100 mb-4">Traffic-Preise</h3>
                                            <div className="space-y-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                                        Preis pro TB (€)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        value={ipv4Config.pricePerTB}
                                                        onChange={(e) => handleIPv4ConfigChange('pricePerTB', parseFloat(e.target.value) || 0)}
                                                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                                                    />
                                                    <p className="text-xs text-gray-400 mt-1">Kosten pro TB zusätzlichen Traffics</p>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                                        Inkludierter Traffic (TB)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="0.1"
                                                        min="0"
                                                        value={ipv4Config.includedTrafficTB}
                                                        onChange={(e) => handleIPv4ConfigChange('includedTrafficTB', parseFloat(e.target.value) || 0)}
                                                        className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-gray-100"
                                                    />
                                                    <p className="text-xs text-gray-400 mt-1">Kostenloser Traffic pro Monat inklusive</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Action Buttons */}
                                <div className="mt-6 flex justify-end space-x-3">
                                    <button 
                                        onClick={handleResetIPv4Config}
                                        className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-gray-100 rounded-lg font-medium transition-colors"
                                    >
                                        Auf Standard zurücksetzen
                                    </button>
                                    <button 
                                        onClick={handleSaveIPv4Config}
                                        disabled={ipv4Saving}
                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
                                    >
                                        {ipv4Saving ? 'Speichern...' : 'IPv4-Konfiguration speichern'}
                                    </button>
                                </div>
                            </div>
                        </div>

                    {/* Dedicated Servers Configuration Section */}
                    <div className="mt-8">
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-700/50">
                                <h2 className="text-xl font-semibold text-gray-100">
                                    Dedicated-Server-Konfiguration
                                </h2>
                                <p className="text-gray-400 text-sm">Dedicated-Server-Produkte und Spezifikationen konfigurieren</p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-700/30">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                Server-Name
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                Kategorie
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                Grundpreis (€)
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                Status
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                Aktionen
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-gray-800/20 divide-y divide-gray-700">
                                        {products.filter(p => p.type === 'DEDICATED').map((product) => (
                                            <tr key={product.id} className="hover:bg-gray-700/20">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div>
                                                        <div className="text-sm font-medium text-gray-100">{product.name}</div>
                                                        <div className="text-sm text-gray-400">{product.description}</div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                                    {product.category}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                                    €{(product.basePrice || 0).toFixed(2)}/month
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                                        product.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                                                        product.status === 'INACTIVE' ? 'bg-gray-100 text-gray-800' :
                                                        'bg-red-100 text-red-800'
                                                    }`}>
                                                        {product.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                    <button
                                                        onClick={() => handleEditDedicated(product)}
                                                        className="text-blue-400 hover:text-blue-300 p-1 rounded"
                                                        title="Dedicated-Server bearbeiten"
                                                    >
                                                        <PencilIcon className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* Ongoing Discounts Configuration Section */}
                    <div className="mt-8">
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-700/50">
                                <h2 className="text-xl font-semibold text-gray-100">
                                    Laufende Rabatt-Konfiguration
                                </h2>
                                <p className="text-gray-400 text-sm">Aktive Rabattcodes und Werbeangebote verwalten</p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-700/30">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                Code
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                Typ
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                Wert
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                Verwendung
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                Gültig bis
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                Aktionen
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-gray-800/20 divide-y divide-gray-700">
                                        {discounts.map((discount) => (
                                            <tr key={discount.id} className="hover:bg-gray-700/20">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div>
                                                        <div className="text-sm font-medium text-gray-100">{discount.code}</div>
                                                        {discount.description && (
                                                            <div className="text-sm text-gray-400">{discount.description}</div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                                        discount.type === 'PERCENTAGE' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                                                    }`}>
                                                        {discount.type}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                                    {editingDiscount === discount.id ? (
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            value={tempDiscountValues?.value || 0}
                                                            onChange={(e) => setTempDiscountValues({
                                                                ...tempDiscountValues!,
                                                                value: parseFloat(e.target.value) || 0
                                                            })}
                                                            className="w-20 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-gray-100"
                                                        />
                                                    ) : (
                                                        discount.type === 'PERCENTAGE' ? `${discount.value}%` : `€${(discount.value || 0).toFixed(2)}`
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                                    {discount.usedCount} / {discount.maxUses || '∞'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                                    {discount.validUntil ? new Date(discount.validUntil).toLocaleDateString() : 'Kein Ablauf'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                    {editingDiscount === discount.id ? (
                                                        <div className="flex space-x-2">
                                                            <button
                                                                onClick={handleSaveDiscount}
                                                                disabled={configSaving}
                                                                className="text-green-400 hover:text-green-300 p-1 rounded disabled:opacity-50"
                                                            >
                                                                <CheckIcon className="w-4 h-4" />
                                                            </button>
                                                            <button
                                                                onClick={handleCancelDiscount}
                                                                className="text-red-400 hover:text-red-300 p-1 rounded"
                                                            >
                                                                <XMarkIcon className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={() => handleEditDiscount(discount)}
                                                            className="text-blue-400 hover:text-blue-300 p-1 rounded"
                                                        >
                                                            <PencilIcon className="w-4 h-4" />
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
                </div>
            </div>

            <Footer />
        </div>
        </div>

        {/* Confirmation Modal */}
        <ConfirmationModal
            isOpen={confirmationModal.isOpen}
            title={confirmationModal.title}
            message={confirmationModal.message}
            onConfirm={confirmationModal.onConfirm}
            onClose={() => setConfirmationModal({...confirmationModal, isOpen: false})}
        />

        {/* Product Preview Modal */}
        <ProductPreviewModal
            isOpen={previewModal.isOpen}
            onClose={() => setPreviewModal({...previewModal, isOpen: false})}
            onConfirm={previewModal.onConfirm}
            product={previewModal.product}
            action={previewModal.action}
        />

        {/* VPS Edit Modal */}
        <VPSEditModal
            isOpen={vpsEditModal.isOpen}
            onClose={() => setVpsEditModal({ isOpen: false, data: null })}
            onSuccess={handleVPSEditSuccess}
            initialData={vpsEditModal.data}
        />

        <SimpleDedicatedEditModal
            isOpen={dedicatedEditModal.isOpen}
            onClose={() => setDedicatedEditModal({ isOpen: false, data: null })}
            onSuccess={handleDedicatedEditSuccess}
            initialData={dedicatedEditModal.data}
        />
        </>
    );
}