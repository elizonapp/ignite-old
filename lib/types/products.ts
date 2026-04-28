// Shared types for products and calculators

export interface Product {
  id: string
  name: string
  type: 'VPS' | 'DEDICATED' | 'ADDON'
  category: string
  description: string
  basePrice: number
  configuration: string
  features: string[] // Frontend receives parsed arrays
  status: 'ACTIVE' | 'INACTIVE' | 'SOLD_OUT'
  // VPS pricing fields (only for VPS products)
  cpuFamily?: string
  ramPricePerGB?: number
  cpuPricePerVCore?: number
  storagePricePer10GB?: number
  // IPv4 pricing is now handled separately through IPv4 management system
  createdAt: string
  updatedAt: string
}

export interface ServerType {
  id: number;
  server: string;
  product: string;
  url: string;
  location: string;
  ram: number;
  ramType: string;
  raidCompatible: boolean;
  includedTraffic: number;
  exactStorageConfig: string;
  totalStorage: number;
  worthStorageType: string;
  cpu: CPUType;
  threadsPerCPU: number;
  totalCPUs: number;
  maxPerCore?: number;
  price: number;
  setup: number;
  internetSpeed: number[];
  soldout: boolean;
  special: boolean;
  powerMgmtSelf: boolean;
}

export interface CPUType {
  model: string;
  cores: number;
  threads: number;
  frequency: string;
}

export interface VPSConfig {
  id: string;
  name: string;
  cpuFamily: string; // Add this for pricing calculations
  logo: string;
  description: string;
  basePrice: number;
  ramPricePerGB: number;
  cpuPricePerVCore: number;
  storagePricePer10GB: number;
  minRam: number;
  maxRam: number;
  minCpu: number;
  maxCpu: number;
  minStorage: number;
  maxStorage: number;
  storageStep: number;
  includedRam: number;
  includedCpu: number;
  includedStorage: number;
  tags: string[];
}