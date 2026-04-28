import { useState, useEffect, useCallback } from 'react'

interface VPSConfigData {
  cpuFamilies: Array<{
    id: string
    name: string
    cpuFamily: string
    description: string
    basePrice: number
    ramPricePerGB: number
    cpuPricePerVCore: number
    storagePricePer10GB: number
    status: string
    minRam: number
    maxRam: number
    minCpu: number
    maxCpu: number
    minStorage: number
    maxStorage: number
    storageStep: number
    includedRam: number
    includedCpu: number
    includedStorage: number
    templates: string[]
    logo: string
    tags: string[]
  }>
  datacenters: Array<{
    id: string
    location: string
    pingIp: string
  }>
  ipv4Options: Array<{
    id: number
    name: string
    price: number
    setupFee: number
    trafficIncluded: number
    trafficPricePerTB: number
  }>
  virtualizationOptions: Array<{
    value: string
    label: string
  }>
}

interface VPSValidationResult {
  success: boolean
  configuration: any
  pricing: {
    monthlyPrice: number
    breakdown: any
  }
}

interface UseVPSConfigResult {
  data: VPSConfigData | null
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  validateConfiguration: (config: any) => Promise<VPSValidationResult>
}

export function useVPSConfig(): UseVPSConfigResult {
  const [data, setData] = useState<VPSConfigData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchConfig = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch('/api/vps/config')
      
      const result = await response.json()
      
      if (!response.ok) {
        throw new Error(`Fehler beim Abrufen der VPS-Konfiguration: ${result.error || response.statusText}${result.details ? ` - ${result.details}` : ''}`)
      }
      
      if (result.success && result.data) {
        setData(result.data)
      } else {
        throw new Error('Ungültiges Antwortformat')
      }
    } catch (err) {
      console.error('Fehler beim Abrufen der VPS-Konfiguration:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const validateConfiguration = useCallback(async (config: any): Promise<VPSValidationResult> => {
    try {
      const response = await fetch('/api/vps/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configuration: config })
      })

      const result = await response.json()
      
      if (!response.ok) {
        throw new Error(result.error || 'Validierung fehlgeschlagen')
      }

      return result
    } catch (err) {
      console.error('Fehler beim Validieren der VPS-Konfiguration:', err)
      throw err
    }
  }, [])

  useEffect(() => {
    fetchConfig()
  }, [fetchConfig])

  return {
    data,
    loading,
    error,
    refetch: fetchConfig,
    validateConfiguration
  }
}
