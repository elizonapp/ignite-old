import { useState, useEffect, useCallback } from 'react'

interface DatacenterPingInfo {
  id: string
  location: string
  pingIp: string
}

interface PingResult {
  [datacenterId: string]: number | null
}

export function useClientPing() {
  const [datacenters, setDatacenters] = useState<DatacenterPingInfo[]>([])
  const [pingResults, setPingResults] = useState<PingResult>({})
  const [isLoading, setIsLoading] = useState(false)

  // Client-side ping function (image loading only, avoids CSP connect-src issues)
  const pingDatacenter = useCallback(async (pingIp: string): Promise<number> => {
    try {
      const start = performance.now();
      const img = new Image();
      const pingPromise = new Promise<number>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Ping timeout'));
        }, 5000);

        img.onload = img.onerror = () => {
          clearTimeout(timeout);
          const ping = performance.now() - start;
          resolve(Math.round(ping));
        };
      });
      // Use cache-busting query param
      img.src = `https://${pingIp}/?cacheBust=${Date.now()}`;
      return await pingPromise;
    } catch (error) {
      console.warn(`Failed to ping ${pingIp}:`, error);
      return 9999; // Return high ping on error
    }
  }, []);

  // Load datacenters and perform pings
  const loadDatacentersAndPing = useCallback(async () => {
    setIsLoading(true)
    try {
      // Get datacenter ping information
      const response = await fetch('/api/datacenters/ping')
      const data = await response.json()
      
      if (data.datacenters) {
        setDatacenters(data.datacenters)
        
        // Ping all datacenters in parallel
        const pingPromises = data.datacenters.map(async (datacenter: DatacenterPingInfo) => {
          const ping = await pingDatacenter(datacenter.pingIp)
          return { id: datacenter.id, ping }
        })

        const pingResults = await Promise.all(pingPromises)
        const resultsMap: PingResult = {}
        
        pingResults.forEach(({ id, ping }) => {
          resultsMap[id] = ping
        })
        
        setPingResults(resultsMap)
      }
    } catch (error) {
      console.error('Failed to load datacenters and ping:', error)
    } finally {
      setIsLoading(false)
    }
  }, [pingDatacenter])

  // Single datacenter ping
  const pingSingleDatacenter = useCallback(async (datacenterId: string) => {
    const datacenter = datacenters.find(dc => dc.id === datacenterId)
    if (!datacenter) return null

    try {
      const ping = await pingDatacenter(datacenter.pingIp)
      setPingResults(prev => ({ ...prev, [datacenterId]: ping }))
      return ping
    } catch (error) {
      console.error(`Failed to ping datacenter ${datacenterId}:`, error)
      setPingResults(prev => ({ ...prev, [datacenterId]: 9999 }))
      return 9999
    }
  }, [datacenters, pingDatacenter])

  return {
    datacenters,
    pingResults,
    isLoading,
    loadDatacentersAndPing,
    pingSingleDatacenter
  }
}
