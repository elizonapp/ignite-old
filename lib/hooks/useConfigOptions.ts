import { useState, useEffect } from 'react'

interface ConfigOptions {
  internetSpeeds?: Array<{ id: number; strength: number; name: string }>
  ipv4Options?: Array<{ id: number; name: string; price: number; setupFee: number; trafficIncluded: number; trafficPricePerTB: number }>
  templates?: Array<{ id: string; name: string; logo: string }>
  systems?: Array<{ 
    id: string; 
    name: string; 
    typo: string; 
    description: string; 
    support: boolean; 
    logo: string 
  }>
}

interface ConfigResponse {
  success: boolean
  options: ConfigOptions
}

export function useConfigOptions(type: 'VPS' | 'DEDICATED' | 'ALL' = 'ALL', cpuFamily?: string, productId?: string) {
  const [options, setOptions] = useState<ConfigOptions>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchOptions() {
      try {
        setLoading(true)
        setError(null)
        
        // Build query parameters
        const params = new URLSearchParams({ type })
        if (cpuFamily) {
          params.append('cpuFamily', cpuFamily)
        }
        if (productId) {
          params.append('productId', productId)
        }
        
        const response = await fetch(`/api/config/options?${params.toString()}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (!response.ok) {
          throw new Error(`HTTP-Fehler! Status: ${response.status}`)
        }

        const data: ConfigResponse = await response.json()
        
        if (!data.success) {
          throw new Error('Fehler beim Abrufen der Konfigurationsoptionen')
        }

        setOptions(data.options)
      } catch (err) {
        console.error('Fehler beim Abrufen der Konfigurationsoptionen:', err)
        setError(err instanceof Error ? err.message : 'Ein unbekannter Fehler ist aufgetreten')
        
        // Fallback to empty options to prevent UI crashes
        setOptions({})
      } finally {
        setLoading(false)
      }
    }

    fetchOptions()
  }, [type, cpuFamily, productId])

  return { options, loading, error }
}