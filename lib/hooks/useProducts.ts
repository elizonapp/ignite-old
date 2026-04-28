import { useState, useEffect, useCallback } from 'react'
import { Product, ServerType, VPSConfig } from '@/lib/types/products'

interface UseProductsResult {
  products: Product[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export function useProducts(type?: 'VPS' | 'DEDICATED' | 'ADDON'): UseProductsResult {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams()
      if (type) {
        params.append('type', type)
      }
      
      const response = await fetch(`/api/products/calculator?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error(`Fehler beim Abrufen der Produkte: ${response.statusText}`)
      }
      
      const data = await response.json()
      
      if (data.success && data.products) {
        setProducts(data.products)
      } else {
        throw new Error('Ungültiges Antwortformat')
      }
    } catch (err) {
      console.error('Fehler beim Abrufen der Produkte:', err)
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler')
    } finally {
      setLoading(false)
    }
  }, [type])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  return {
    products,
    loading,
    error,
    refetch: fetchProducts
  }
}

// Transform product data to match the expected calculator format
export function transformDedicatedProduct(product: Product): ServerType {
  let config: any = {};
  if (product.configuration) {
    if (typeof product.configuration === 'string') {
      try {
        const trimmed = product.configuration.trim();
        if (trimmed.length > 0) {
          config = JSON.parse(trimmed);
        }
      } catch (error) {
        console.warn('Fehler beim Parsen der Dedicated-Produktkonfiguration:', error);
        config = {};
      }
    } else {
      config = product.configuration;
    }
  }
  
  return {
    id: parseInt(product.id.slice(-1)) || Math.random(), // Simple ID extraction
    server: config.server || product.name,
    product: product.id,
    url: config.url || product.id,
    location: config.location || 'Karlsruhe',
    ram: typeof config.ram === 'object' && config.ram?.size ? config.ram.size : (config.ram || 64),
    ramType: typeof config.ram === 'object' && config.ram?.type ? config.ram.type : (config.ramType || 'DDR4 ECC'),
    raidCompatible: config.raidCompatible ?? true,
    includedTraffic: config.includedTraffic || 0,
    exactStorageConfig: config.exactStorageConfig || '1TB SSD',
    totalStorage: config.totalStorage || 1,
    worthStorageType: config.worthStorageType || 'SSD',
    cpu: config.cpu || 'Intel Xeon',
    threadsPerCPU: config.threadsPerCPU || 8,
    totalCPUs: config.totalCPUs || 1,
    maxPerCore: config.maxPerCore || 3.0,
    price: product.basePrice || 0,
    setup: config.setup || 10,
    internetSpeed: config.internetSpeed || [100],
    soldout: product.status === 'SOLD_OUT',
    special: config.special || false,
    powerMgmtSelf: config.powerMgmtSelf || false
  }
}

export function transformVPSProduct(product: Product): VPSConfig {
  let config: any = {};
  if (product.configuration) {
    if (typeof product.configuration === 'string') {
      try {
        const trimmed = product.configuration.trim();
        if (trimmed.length > 0) {
          config = JSON.parse(trimmed);
        }
      } catch (error) {
        console.warn('Fehler beim Parsen der VPS-Produktkonfiguration:', error);
        config = {};
      }
    } else {
      config = product.configuration;
    }
  }
  
  // Default logos for CPU families if not provided in config
  const defaultLogos: { [key: string]: string } = {
    'intel-xeon': '/Intel_Xeon_2020_logo.svg',
    'intel-xeon-gold': '/Intel_Xeon_Gold_2020_logo.svg', 
    'amd-epyc': '/amd_epyc_logo.svg'
  };
  
  const cpuFamily = product.cpuFamily || config.cpuFamily || product.category;
  const logo = config.logo || defaultLogos[cpuFamily] || '/Intel_Xeon_2020_logo.svg'; // Default fallback
  
  return {
    id: product.id,
    name: product.name,
    cpuFamily: cpuFamily, 
    logo: logo,
    description: product.description,
    basePrice: product.basePrice || 0,
    // Use product pricing fields first, fallback to config for backward compatibility
    ramPricePerGB: product.ramPricePerGB || config.ramPricePerGB || 0,
    cpuPricePerVCore: product.cpuPricePerVCore || config.cpuPricePerVCore || 0,
    storagePricePer10GB: product.storagePricePer10GB || config.storagePricePer10GB || 0,
    minRam: config.minRam || 1,
    maxRam: config.maxRam || 32,
    minCpu: config.minCpu || 1,
    maxCpu: config.maxCpu || 8,
    minStorage: config.minStorage || 10,
    maxStorage: config.maxStorage || 1000,
    storageStep: config.storageStep || 10,
    // Provide sensible defaults for included resources to avoid 0 values in calculator
    includedRam: config.includedRam || 2,
    includedCpu: config.includedCpu || 1,
    includedStorage: config.includedStorage || 20,
    tags: config.tags || []
  }
}
