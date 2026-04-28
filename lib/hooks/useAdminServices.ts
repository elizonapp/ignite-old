import { useState, useEffect } from 'react'
import { adminApiClient, AdminService } from '@/lib/hooks/admin-api-client'

interface UseAdminServicesResult {
  services: AdminService[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  performAction: (serviceId: string, action: 'start' | 'stop' | 'restart' | 'sync') => Promise<boolean>
}

export function useAdminServices(): UseAdminServicesResult {
  const [services, setServices] = useState<AdminService[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchServices = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await adminApiClient.getAdminServices()
      
      if (response.error) {
        setError(response.error)
        return
      }
      
      setServices(response.data?.services || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch services')
    } finally {
      setLoading(false)
    }
  }

  const performAction = async (serviceId: string, action: 'start' | 'stop' | 'restart' | 'sync'): Promise<boolean> => {
    try {
      const response = await adminApiClient.performServiceAction(serviceId, action)
      
      if (response.error) {
        throw new Error(response.error)
      }
      
      // Update the service in the local state
      if (response.data?.service) {
        setServices(prev => prev.map(service => 
          service.id === serviceId ? response.data!.service : service
        ))
      }
      
      return true
    } catch (err) {
      console.error(`Failed to ${action} service:`, err)
      return false
    }
  }

  const refetch = async () => {
    await fetchServices()
  }

  useEffect(() => {
    fetchServices()
  }, [])

  return {
    services,
    loading,
    error,
    refetch,
    performAction
  }
}