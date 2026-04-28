'use client'

/**
 * Admin-Seite für IP-Management
 * Vollständige Verwaltung von IP-Blöcken, MAC-Adressen, Reverse DNS und Synchronisierung
 */

import { useState, useEffect, useCallback } from 'react'
import CPLayout from '@/app/cp/components/layout/CPLayout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card'
import { Button } from '@/app/components/ui/button'
import { Input } from '@/app/components/ui/input'
import { Label } from '@/app/components/ui/label'
import { Badge } from '@/app/components/ui/badge'
import { Alert, AlertDescription } from '@/app/components/ui/alert'
import { 
  Network, CheckCircle2, XCircle, Loader2, RefreshCw, Trash2, Plus, Calculator, 
  ChevronDown, ChevronUp, Server, Globe, HardDrive, Activity, Settings, 
  AlertTriangle, Info, Copy, CheckCircle, ExternalLink, Search, Download
} from 'lucide-react'
import { toast } from 'sonner'
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation'

interface TestResult {
  success: boolean
  tests?: {
    connection?: {
      status: string
      error?: string
      data?: {
        firstname?: string
        nickname?: string
        email?: string
      }
    }
    server?: {
      status: string
      error?: string
      serviceName?: string
      data?: any
    }
    ipBlocks?: {
      status: string
      error?: string
      count?: number
      blocks?: Array<{
        blockNetwork: string
        blockAddress: string
        cidr?: string
        isBlock?: boolean
        blockInfo?: {
          network?: string | null
          gateway?: string | null
          netmask?: string | null
          type?: string
          [key: string]: any
        } | null
        ips?: Array<{
          ipAddress: string
          macAddress?: string | null
          virtualMachineName?: string | null
          macDetails?: any
          reverseDNS?: string | null
          hasMAC?: boolean
        }>
        totalIps?: number
        ipsWithMac?: number
        error?: string
      }>
    }
    virtualMacs?: {
      status: string
      error?: string
      count?: number
      macs?: string[]
      details?: Array<{
        macAddress: string
        ipAddress?: string | null
        ipAddresses?: string[] | null
        ipAddressesWithVM?: Array<{
          ip: string
          virtualMachineName?: string | null
        }>
        reverseDNS?: string | null
        type?: string | null
        virtualMachineName?: string | null
        error?: string
        [key: string]: any
      }>
    }
  }
  error?: string
  details?: string
  credentialInfo?: {
    validationUrl?: string
    consumerKey?: string
    state?: string
  }
  message?: string
}

interface CreateMacResult {
  success: boolean
  result?: {
    virtualMacAddress?: string
    type?: string
    ipAddress?: string
    virtualMachineName?: string
  }
  results?: Array<{
    ip: string
    success: boolean
    result?: {
      virtualMacAddress?: string
      type?: string
      ipAddress?: string
      virtualMachineName?: string
    }
    error?: {
      message?: string
      statusCode?: number
    }
  }>
  summary?: {
    total: number
    success: number
    failed: number
  }
  error?: string
  debugInfo?: any
  details?: string
}

type TabType = 'overview' | 'blocks' | 'macs'

export default function IPManagementPage() {
  const [testResult, setTestResult] = useState<TestResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [blockNetwork, setBlockNetwork] = useState('')
  const [createResult, setCreateResult] = useState<CreateMacResult | null>(null)
  const [pendingMacs, setPendingMacs] = useState<Set<string>>(new Set())
  const [pollingMacs, setPollingMacs] = useState<Set<string>>(new Set())
  const [pollingTasks, setPollingTasks] = useState<Map<string, number>>(new Map())
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(null)
  const [pollingStartTime, setPollingStartTime] = useState<number | null>(null)
  const [pollingTimeout, setPollingTimeout] = useState<NodeJS.Timeout | null>(null)
  const [editingRDNS, setEditingRDNS] = useState<string | null>(null)
  const [rdnsValue, setRdnsValue] = useState<{ [ip: string]: string }>({})
  const [rdnsIPv6Reverse, setRdnsIPv6Reverse] = useState<{ [ip: string]: string }>({})
  const [savingRDNS, setSavingRDNS] = useState<string | null>(null)
  const [expandedBlocks, setExpandedBlocks] = useState<Set<string>>(new Set())
  const [expandedMacs, setExpandedMacs] = useState<Set<string>>(new Set())
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedServer, setSelectedServer] = useState<string>('')
  const [servers, setServers] = useState<Array<{name: string, reversedns?: string, datacenter?: string, commercialRange?: string, os?: string, ip?: string}>>([])
  const [loadingServers, setLoadingServers] = useState(false)
  const [downloadMode, setDownloadMode] = useState<'all' | 'single-block' | 'single-range'>('all')
  const [selectedBlockForDownload, setSelectedBlockForDownload] = useState<string>('')
  const [selectedRangeForDownload, setSelectedRangeForDownload] = useState<string>('')

  const sidebarItems = GeneralNavigation()
  const quickActions = GeneralQuickActions()

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval)
      }
      if (pollingTimeout) {
        clearTimeout(pollingTimeout)
      }
    }
  }, [pollingInterval, pollingTimeout])

  const loadServers = useCallback(async () => {
    setLoadingServers(true)
    try {
      const response = await fetch('/api/admin/ovh?listServers=true')
      const data = await response.json()
      if (data.success && data.servers) {
        setServers(data.servers)
        if (!selectedServer && data.servers.length > 0) {
          setSelectedServer(data.servers[0].name)
        }
      } else {
        if (data.error?.includes('You must login first') || data.error?.includes('must login')) {
          if (data.credentialInfo) {
            setTestResult({
              success: false,
              error: data.error,
              credentialInfo: data.credentialInfo,
              message: data.message
            })
          } else {
            toast.error('Bitte erstellen Sie zuerst einen Consumer Key')
          }
        } else {
          toast.error(data.error || 'Fehler beim Laden der Server-Liste')
        }
      }
    } catch (error: any) {
      toast.error('Fehler beim Laden der Server-Liste')
    } finally {
      setLoadingServers(false)
    }
  }, [selectedServer])

  const runTests = useCallback(async () => {
    if (!selectedServer) {
      return
    }
    
    setLoading(true)
    setTestResult(null)

    try {
      const response = await fetch(`/api/admin/ovh?serviceName=${encodeURIComponent(selectedServer)}`)
      const data = await response.json()
      setTestResult(data)

      if (data.success) {
        toast.success('IP-Daten erfolgreich geladen')
      } else {
        toast.error(`Fehler: ${data.error}`)
      }
    } catch (error: any) {
      setTestResult({
        success: false,
        error: error.message || 'Unbekannter Fehler'
      })
      toast.error('Fehler beim Laden der Daten')
    } finally {
      setLoading(false)
    }
  }, [selectedServer])

  useEffect(() => {
    loadServers()
  }, [loadServers])

  useEffect(() => {
    if (selectedServer) {
      runTests()
    }
  }, [selectedServer, runTests])

  const handleCreateMac = async () => {
    if (!blockNetwork || !blockNetwork.trim()) {
      toast.error('Bitte geben Sie ein Block-Netzwerk (z.B. 5.175.214.0/24) ein')
      return
    }
    if (isIPv6(blockNetwork)) {
      toast.error('IPv6-Blöcke werden für MAC-Erstellung nicht unterstützt')
      return
    }

    setCreating(true)
    setCreateResult(null)

    if (!selectedServer) {
      toast.error('Bitte wählen Sie einen Server aus')
      setCreating(false)
      return
    }

    try {
      const response = await fetch('/api/admin/ovh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          blockNetwork: blockNetwork,
          serviceName: selectedServer
        })
      })

      const data = await response.json()
      setCreateResult(data)

      if (data.success) {
        toast.success(`MAC-Erstellung gestartet! Warte auf Zuweisung...`)
        
        if (data.results && Array.isArray(data.results)) {
          const ipAddresses = data.results
            .filter((r: any) => r.success && r.result?.ipAddress)
            .map((r: any) => r.result.ipAddress)
          
          if (ipAddresses.length > 0) {
            setPollingMacs(new Set(ipAddresses))
            startPollingForMacs(ipAddresses)
          }
        } else if (data.result?.ipAddress) {
          setPollingMacs(new Set([data.result.ipAddress]))
          startPollingForMacs([data.result.ipAddress])
        }
      } else {
        toast.error(`Fehler: ${data.error}`)
      }
    } catch (error: any) {
      toast.error('Fehler beim Erstellen der MAC-Adresse')
      setCreateResult({
        success: false,
        error: error.message || 'Unbekannter Fehler'
      })
    } finally {
      setCreating(false)
    }
  }

  const startPollingForMacs = async (ipAddresses: string[]) => {
    if (pollingInterval) {
      clearInterval(pollingInterval)
    }
    if (pollingTimeout) {
      clearTimeout(pollingTimeout)
    }
    
    const startTime = Date.now()
    setPollingStartTime(startTime)
    
    const timeout = setTimeout(() => {
      if (pollingInterval) {
        clearInterval(pollingInterval)
        setPollingInterval(null)
      }
      setPollingMacs(new Set())
      toast.error('Polling-Zeitlimit erreicht. Bitte manuell prüfen, ob MAC-Adressen zugewiesen wurden.')
      setPollingStartTime(null)
    }, 5 * 60 * 1000)
    setPollingTimeout(timeout)
    
    const checkMacs = async () => {
      try {
        const response = await fetch(`/api/admin/ovh?serviceName=${encodeURIComponent(selectedServer)}`)
        const data = await response.json()
        
        if (!data.success) {
          return
        }
        
        const ipToMacMap = new Map<string, string>()
        
        if (data.tests?.ipBlocks?.blocks) {
          const allBlocks = data.tests.ipBlocks.blocks
          allBlocks.forEach((block: any) => {
            if (block.ips) {
              block.ips.forEach((ip: any) => {
                if (ip.macAddress && ip.ipAddress) {
                  const macValue = ip.macAddress
                  if (macValue && macValue !== 'null' && macValue.trim() !== '') {
                    ipToMacMap.set(ip.ipAddress, macValue)
                  }
                }
              })
            }
          })
        }
        
        if (data.tests?.virtualMacs?.details) {
          data.tests.virtualMacs.details.forEach((detail: any) => {
            if (detail.ipAddress && detail.macAddress) {
              const macValue = detail.macAddress
              if (macValue && macValue !== 'null' && macValue.trim() !== '') {
                ipToMacMap.set(detail.ipAddress, macValue)
              }
            }
          })
        }
        
        const currentPollingMacs = Array.from(pollingMacs)
        const ipsWithMacs = currentPollingMacs.filter(ip => {
          const hasMac = ipToMacMap.has(ip)
          const macValue = ipToMacMap.get(ip)
          return hasMac && macValue && macValue !== 'null' && macValue.trim() === ''
        })
        const ipsWithoutMacs = currentPollingMacs.filter(ip => {
          const hasMac = ipToMacMap.has(ip)
          const macValue = ipToMacMap.get(ip)
          return !hasMac || !macValue || macValue === 'null' || macValue.trim() === ''
        })
        
        if (ipsWithoutMacs.length === 0) {
          setPollingMacs(new Set())
          setPollingTasks(new Map())
          if (pollingInterval) {
            clearInterval(pollingInterval)
            setPollingInterval(null)
          }
          if (pollingTimeout) {
            clearTimeout(pollingTimeout)
            setPollingTimeout(null)
          }
          setPollingStartTime(null)
          setTestResult(data)
          toast.success('Alle MAC-Adressen wurden erfolgreich zugewiesen!')
        } else {
          setPollingMacs(new Set(ipsWithoutMacs))
          setTestResult(data)
        }
      } catch (error: any) {
        console.error('[Polling] Error checking MACs:', error)
      }
    }
    
    await checkMacs()
    const interval = setInterval(checkMacs, 3000)
    setPollingInterval(interval)
  }

  const handleDeleteMac = async (macAddress: string, ipAddress?: string) => {
    setDeleting(macAddress)

    if (!selectedServer) {
      toast.error('Bitte wählen Sie einen Server aus')
      setDeleting(null)
      return
    }

    try {
      const url = `/api/admin/ovh?macAddress=${encodeURIComponent(macAddress)}&serviceName=${encodeURIComponent(selectedServer)}${ipAddress ? `&ipAddress=${encodeURIComponent(ipAddress)}` : ''}`
      const response = await fetch(url, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        toast.success('MAC-Adresse erfolgreich gelöscht')
        setTimeout(() => runTests(), 1000)
      } else {
        toast.error(`Fehler: ${data.error}`)
      }
    } catch (error: any) {
      toast.error('Fehler beim Löschen der MAC-Adresse')
    } finally {
      setDeleting(null)
    }
  }

  const handleCreateMacForIP = async (ipAddress: string) => {
    if (!selectedServer) {
      toast.error('Bitte wählen Sie einen Server aus')
      return
    }

    setCreating(true)
    setCreateResult(null)

    try {
      const response = await fetch('/api/admin/ovh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          blockNetwork: `${ipAddress}/32`,
          serviceName: selectedServer
        })
      })

      const data = await response.json()
      setCreateResult(data)

      if (data.success) {
        toast.success(`MAC-Erstellung gestartet! Warte auf Zuweisung...`)
        
        // Aktualisiere Daten sofort, damit lokale DB-Änderungen sichtbar werden
        setTimeout(() => runTests(), 500)
        
        if (data.result?.ipAddress) {
          setPollingMacs(new Set([data.result.ipAddress]))
          startPollingForMacs([data.result.ipAddress])
        }
      } else {
        toast.error(`Fehler: ${data.error}`)
      }
    } catch (error: any) {
      toast.error('Fehler beim Erstellen der MAC-Adresse')
      setCreateResult({
        success: false,
        error: error.message || 'Unbekannter Fehler'
      })
    } finally {
      setCreating(false)
    }
  }

  const handleSaveRDNS = async (ipAddress: string) => {
    setSavingRDNS(ipAddress)

    try {
      const reverse = rdnsValue[ipAddress]?.trim()
      const isIPv6Addr = isIPv6(ipAddress)
      const ipReverse = isIPv6Addr ? (rdnsIPv6Reverse[ipAddress]?.trim() || ipAddress) : undefined

      if (!reverse && !ipReverse) {
        toast.error('Bitte geben Sie einen RDNS-Hostnamen ein')
        setSavingRDNS(null)
        return
      }

      let blockNetwork: string | undefined = undefined
      if (!isIPv6Addr && testResult?.tests?.ipBlocks?.blocks) {
        for (const block of testResult.tests.ipBlocks.blocks) {
          if (block.ips && Array.isArray(block.ips)) {
            const ipInBlock = block.ips.find((ip: any) => ip.ipAddress === ipAddress)
            if (ipInBlock) {
              blockNetwork = block.blockNetwork
              break
            }
          }
        }
      }

      const response = await fetch('/api/admin/ovh', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ipAddress: blockNetwork || ipAddress,
          reverse: reverse || '',
          action: reverse ? 'set' : 'delete',
          ipReverse: blockNetwork ? ipAddress : ipReverse,
          serviceName: selectedServer
        })
      })

      const data = await response.json()

      if (data.success) {
        toast.success(data.message || 'RDNS erfolgreich gesetzt')
        setEditingRDNS(null)
        setTimeout(() => runTests(), 1000)
      } else {
        toast.error(`Fehler: ${data.error}`)
      }
    } catch (error: any) {
      toast.error('Fehler beim Setzen des RDNS-Eintrags')
    } finally {
      setSavingRDNS(null)
    }
  }

  const handleDeleteRDNS = async (ipAddress: string) => {
    setRdnsValue(prev => ({ ...prev, [ipAddress]: '' }))
    await handleSaveRDNS(ipAddress)
  }

  const isIPv6 = (ip: string): boolean => {
    return ip.includes(':')
  }

  const isValidIPv6 = (ip: string): boolean => {
    const ipv6Regex = /^([0-9a-fA-F]{0,4}:){1,7}[0-9a-fA-F]{0,4}$/
    return ipv6Regex.test(ip) || ip.includes('::')
  }

  // Funktion zum Extrahieren des letzten Oktetts einer IPv4-Adresse für Sortierung
  const getLastOctet = (ip: string): number => {
    if (isIPv6(ip)) return 0
    const parts = ip.split('.')
    if (parts.length === 4) {
      const lastOctet = parseInt(parts[3], 10)
      return isNaN(lastOctet) ? 0 : lastOctet
    }
    return 0
  }

  // Funktion zum Sortieren von IP-Adressen nach letztem Oktett (0-256)
  const sortIPsByLastOctet = (ips: any[]): any[] => {
    return [...ips].sort((a, b) => {
      const octetA = getLastOctet(a.ipAddress || '')
      const octetB = getLastOctet(b.ipAddress || '')
      return octetA - octetB
    })
  }

  // Funktion zum Konvertieren von Daten zu CSV
  const convertToCSV = (data: any[]): string => {
    if (data.length === 0) return ''
    
    // CSV Header
    const headers = ['IP-Adresse', 'MAC-Adresse', 'VM-Name', 'Reverse DNS', 'Block-Netzwerk']
    const headerRow = headers.join(',')
    
    // CSV Zeilen
    const rows = data.map(item => {
      const ip = (item.ipAddress || '').replace(/,/g, ';')
      const mac = (item.macAddress || 'Keine MAC').replace(/,/g, ';')
      const vm = (item.virtualMachineName || '').replace(/,/g, ';')
      const rdns = (item.reverseDNS || '').replace(/,/g, ';')
      const block = (item.blockNetwork || '').replace(/,/g, ';')
      return [ip, mac, vm, rdns, block].join(',')
    })
    
    return [headerRow, ...rows].join('\n')
  }

  // Funktion zum Herunterladen der CSV-Datei
  const downloadCSV = () => {
    if (!testResult?.tests?.ipBlocks?.blocks) {
      toast.error('Keine Daten zum Download verfügbar')
      return
    }

    const blocks = testResult.tests.ipBlocks.blocks
    const macs = testResult.tests.virtualMacs?.details || []
    
    // Merge MACs with blocks
    const ipToMacMap = new Map<string, any>()
    macs.forEach((mac: any) => {
      if (mac.ipAddressesWithVM && mac.ipAddressesWithVM.length > 0) {
        mac.ipAddressesWithVM.forEach((item: any) => {
          ipToMacMap.set(item.ip, { mac: mac, ipInfo: item })
        })
      } else if (mac.ipAddress) {
        ipToMacMap.set(mac.ipAddress, { mac: mac, ipInfo: { ip: mac.ipAddress, virtualMachineName: mac.virtualMachineName } })
      }
    })

    let dataToExport: any[] = []

    if (downloadMode === 'all') {
      // Alle Blöcke exportieren
      blocks.forEach((block: any) => {
        if (block.ips && Array.isArray(block.ips)) {
          block.ips.forEach((ipItem: any) => {
            const macInfo = ipToMacMap.get(ipItem.ipAddress)
            dataToExport.push({
              ipAddress: ipItem.ipAddress,
              macAddress: ipItem.macAddress || macInfo?.mac?.macAddress || null,
              virtualMachineName: ipItem.virtualMachineName || macInfo?.ipInfo?.virtualMachineName || null,
              reverseDNS: ipItem.reverseDNS || null,
              blockNetwork: block.blockNetwork
            })
          })
        }
      })
    } else if (downloadMode === 'single-block') {
      // Nur einzelner Block
      if (!selectedBlockForDownload) {
        toast.error('Bitte wählen Sie einen Block aus')
        return
      }
      const selectedBlock = blocks.find((b: any) => b.blockNetwork === selectedBlockForDownload)
      if (selectedBlock && selectedBlock.ips) {
        selectedBlock.ips.forEach((ipItem: any) => {
          const macInfo = ipToMacMap.get(ipItem.ipAddress)
          dataToExport.push({
            ipAddress: ipItem.ipAddress,
            macAddress: ipItem.macAddress || macInfo?.mac?.macAddress || null,
            virtualMachineName: ipItem.virtualMachineName || macInfo?.ipInfo?.virtualMachineName || null,
            reverseDNS: ipItem.reverseDNS || null,
            blockNetwork: selectedBlock.blockNetwork
          })
        })
      }
    } else if (downloadMode === 'single-range') {
      // Nur einzelner IP-Bereich aus einem Block
      if (!selectedRangeForDownload) {
        toast.error('Bitte geben Sie einen IP-Bereich ein (z.B. 5.175.214.0-100)')
        return
      }
      
      // Parse IP-Bereich (z.B. "5.175.214.0-100" oder "5.175.214.0/24")
      const rangeParts = selectedRangeForDownload.split('-')
      let startIP = ''
      let endIP = ''
      
      if (rangeParts.length === 2) {
        // Format: "5.175.214.0-100"
        const baseIP = rangeParts[0].trim()
        const endOctet = parseInt(rangeParts[1].trim(), 10)
        const baseParts = baseIP.split('.')
        if (baseParts.length === 4) {
          startIP = baseIP
          endIP = `${baseParts[0]}.${baseParts[1]}.${baseParts[2]}.${endOctet}`
        }
      } else if (selectedRangeForDownload.includes('/')) {
        // CIDR Format: "5.175.214.0/24" - wir müssen alle IPs aus diesem Block finden
        const cidrBlock = blocks.find((b: any) => b.blockNetwork === selectedRangeForDownload)
        if (cidrBlock && cidrBlock.ips) {
          cidrBlock.ips.forEach((ipItem: any) => {
            const macInfo = ipToMacMap.get(ipItem.ipAddress)
            dataToExport.push({
              ipAddress: ipItem.ipAddress,
              macAddress: ipItem.macAddress || macInfo?.mac?.macAddress || null,
              virtualMachineName: ipItem.virtualMachineName || macInfo?.ipInfo?.virtualMachineName || null,
              reverseDNS: ipItem.reverseDNS || null,
              blockNetwork: cidrBlock.blockNetwork
            })
          })
        }
      }
      
      if (startIP && endIP) {
        // Finde alle IPs im angegebenen Bereich
        blocks.forEach((block: any) => {
          if (block.ips && Array.isArray(block.ips)) {
            block.ips.forEach((ipItem: any) => {
              const ip = ipItem.ipAddress
              if (!isIPv6(ip)) {
                const ipParts = ip.split('.')
                if (ipParts.length === 4) {
                  const startParts = startIP.split('.')
                  const endParts = endIP.split('.')
                  if (startParts.length === 4 && endParts.length === 4) {
                    // Prüfe ob IP im Bereich liegt
                    const ipNum = parseInt(ipParts[3], 10)
                    const startNum = parseInt(startParts[3], 10)
                    const endNum = parseInt(endParts[3], 10)
                    
                    if (ipParts[0] === startParts[0] && 
                        ipParts[1] === startParts[1] && 
                        ipParts[2] === startParts[2] &&
                        ipNum >= startNum && ipNum <= endNum) {
                      const macInfo = ipToMacMap.get(ipItem.ipAddress)
                      dataToExport.push({
                        ipAddress: ipItem.ipAddress,
                        macAddress: ipItem.macAddress || macInfo?.mac?.macAddress || null,
                        virtualMachineName: ipItem.virtualMachineName || macInfo?.ipInfo?.virtualMachineName || null,
                        reverseDNS: ipItem.reverseDNS || null,
                        blockNetwork: block.blockNetwork
                      })
                    }
                  }
                }
              }
            })
          }
        })
      }
    }

    if (dataToExport.length === 0) {
      toast.error('Keine Daten gefunden für den ausgewählten Filter')
      return
    }

    // Sortiere nach letztem Oktett (0-256)
    dataToExport = sortIPsByLastOctet(dataToExport)

    // Erstelle CSV
    const csv = convertToCSV(dataToExport)

    // Download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    
    let filename = 'ip-data.csv'
    if (downloadMode === 'single-block') {
      filename = `ip-data-${selectedBlockForDownload.replace(/\//g, '-')}.csv`
    } else if (downloadMode === 'single-range') {
      filename = `ip-data-range-${selectedRangeForDownload.replace(/[\/\-]/g, '-')}.csv`
    }
    
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    toast.success(`${dataToExport.length} Einträge als CSV heruntergeladen`)
  }

  const tabs = [
    { id: 'overview' as TabType, label: 'Übersicht', icon: Activity },
    { id: 'blocks' as TabType, label: 'IP-Blöcke & MACs', icon: Network },
  ]

  return (
    <CPLayout 
      title="IP-Management"
      description="Verwaltung von IP-Blöcken, MAC-Adressen und Synchronisierung"
      sidebarItems={sidebarItems}
      quickActions={quickActions}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              IP-Management
            </h1>
            <p className="text-gray-400 mt-1">Verwalten Sie MAC-Adressen, IP-Blöcke und rDNS-Einträge</p>
          </div>
          <div className="flex items-center gap-4">
            {/* Server Selection */}
            <div className="flex items-center gap-2">
              <Label htmlFor="serverSelect" className="text-sm text-gray-400">Server:</Label>
              <select
                id="serverSelect"
                value={selectedServer}
                onChange={(e) => setSelectedServer(e.target.value)}
                disabled={loadingServers || loading}
                className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm min-w-[250px] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loadingServers ? (
                  <option value="">Lade Server...</option>
                ) : servers.length === 0 ? (
                  <option value="">Keine Server gefunden</option>
                ) : (
                  <>
                    <option value="">Server auswählen...</option>
                    {servers.map((server) => (
                      <option key={server.name} value={server.name}>
                        {server.name}
                        {server.reversedns ? ` (${server.reversedns})` : ''}
                        {server.datacenter ? ` - ${server.datacenter}` : ''}
                      </option>
                    ))}
                  </>
                )}
              </select>
              <Button
                onClick={loadServers}
                disabled={loadingServers}
                size="sm"
                variant="outline"
                className="flex items-center gap-2"
              >
                {loadingServers ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </Button>
            </div>
            <Button
              onClick={runTests}
              disabled={loading || !selectedServer}
              size="lg"
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <RefreshCw className="w-5 h-5" />
              )}
              {loading ? 'Lädt...' : 'Aktualisieren'}
            </Button>
          </div>
        </div>
        
        {!selectedServer && (
          <Alert className="bg-yellow-900/20 border-yellow-600">
            <AlertTriangle className="w-4 h-4" />
            <AlertDescription>
              Bitte wählen Sie einen Server aus, um fortzufahren
            </AlertDescription>
          </Alert>
        )}

        {/* Credential Info */}
        {testResult?.credentialInfo && (
          <Alert className="bg-blue-900/20 border-blue-600">
            <Info className="w-4 h-4" />
            <AlertDescription>
              <div className="font-semibold mb-2">Consumer Key erstellt!</div>
              <div className="space-y-3 text-sm">
                <div>
                  <strong>Schritt 1:</strong> Klicken Sie auf den Button, um die Validierung zu starten:
                  <div className="mt-2">
                    <Button
                      onClick={() => {
                        window.open(testResult.credentialInfo!.validationUrl, '_blank', 'noopener,noreferrer')
                      }}
                      className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 w-full"
                      size="lg"
                    >
                      <ExternalLink className="w-5 h-5 mr-2" />
                      Jetzt bei OVH validieren und aktivieren
                    </Button>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    URL: <span className="font-mono break-all">{testResult.credentialInfo.validationUrl}</span>
                  </p>
                </div>
                <div>
                  <strong>Schritt 2:</strong> Nach der Validierung, setzen Sie in Ihrer .env.local:
                  <div className="mt-2 relative">
                    <div className="font-mono bg-gray-900 p-3 rounded text-xs break-all pr-10">
                      OVH_CONSUMER_KEY={testResult.credentialInfo.consumerKey}
                    </div>
                    <Button
                      onClick={() => {
                        const text = `OVH_CONSUMER_KEY=${testResult.credentialInfo!.consumerKey}`
                        navigator.clipboard.writeText(text)
                        toast.success('In Zwischenablage kopiert!')
                      }}
                      size="sm"
                      variant="ghost"
                      className="absolute top-1 right-1"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Status Cards */}
        {testResult && testResult.success && testResult.tests && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-blue-600/20 to-blue-800/20 border-blue-500/50">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Verbindung</p>
                    <p className="text-2xl font-bold">
                      {testResult.tests.connection?.status === 'success' ? (
                        <span className="text-green-400">✓ Verbunden</span>
                      ) : (
                        <span className="text-red-400">✗ Fehler</span>
                      )}
                    </p>
                  </div>
                  <Globe className="w-8 h-8 text-blue-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-600/20 to-purple-800/20 border-purple-500/50">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400 mb-1">IP-Blöcke</p>
                    <p className="text-2xl font-bold text-purple-400">
                      {testResult.tests.ipBlocks?.count || 0}
                    </p>
                  </div>
                  <Network className="w-8 h-8 text-purple-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-600/20 to-green-800/20 border-green-500/50">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400 mb-1">MAC-Adressen</p>
                    <p className="text-2xl font-bold text-green-400">
                      {testResult.tests.virtualMacs?.count || 0}
                    </p>
                  </div>
                  <HardDrive className="w-8 h-8 text-green-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-yellow-600/20 to-yellow-800/20 border-yellow-500/50">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400 mb-1">IPs ohne MAC</p>
                    <p className="text-2xl font-bold text-yellow-400">
                      {testResult.tests.ipBlocks?.blocks?.reduce((total: number, block: any) => {
                        const totalIps = block.totalIps || 0
                        const ipsWithMac = block.ipsWithMac || 0
                        return total + (totalIps - ipsWithMac)
                      }, 0) || 0}
                    </p>
                  </div>
                  <AlertTriangle className="w-8 h-8 text-yellow-400" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tabs */}
        <Card className="border-gray-800">
          <CardContent className="p-0">
            <div className="flex border-b border-gray-800">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                      activeTab === tab.id
                        ? 'border-b-2 border-blue-500 text-blue-400 bg-blue-500/10'
                        : 'text-gray-400 hover:text-gray-300 hover:bg-gray-800/50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                )
              })}
            </div>

            <div className="p-6">
              {!selectedServer && (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <Server className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400">Bitte wählen Sie einen Server aus</p>
                  </div>
                </div>
              )}
              
              {selectedServer && loading && (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                  <span className="ml-3 text-gray-400">Daten werden geladen...</span>
                </div>
              )}

              {!loading && activeTab === 'overview' && selectedServer && (
                <OverviewTab testResult={testResult} />
              )}

              {!loading && activeTab === 'blocks' && selectedServer && (
                <BlocksTab
                  testResult={testResult}
                  expandedBlocks={expandedBlocks}
                  setExpandedBlocks={setExpandedBlocks}
                  editingRDNS={editingRDNS}
                  setEditingRDNS={setEditingRDNS}
                  rdnsValue={rdnsValue}
                  setRdnsValue={setRdnsValue}
                  rdnsIPv6Reverse={rdnsIPv6Reverse}
                  setRdnsIPv6Reverse={setRdnsIPv6Reverse}
                  savingRDNS={savingRDNS}
                  handleSaveRDNS={handleSaveRDNS}
                  handleDeleteRDNS={handleDeleteRDNS}
                  isIPv6={isIPv6}
                  isValidIPv6={isValidIPv6}
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  selectedServer={selectedServer}
                  handleCreateMacForBlock={handleCreateMac}
                  handleCreateMacForIP={handleCreateMacForIP}
                  creating={creating}
                  handleDeleteMac={handleDeleteMac}
                  handleRegenerateMac={async (ip: string, mac: string) => {
                    if (!selectedServer) {
                      toast.error('Bitte wählen Sie einen Server aus')
                      return
                    }

                    setDeleting(mac)

                    try {
                      // 1. Lösche die alte MAC-Adresse
                      const deleteUrl = `/api/admin/ovh?macAddress=${encodeURIComponent(mac)}&serviceName=${encodeURIComponent(selectedServer)}&ipAddress=${encodeURIComponent(ip)}`
                      const deleteResponse = await fetch(deleteUrl, {
                        method: 'DELETE'
                      })

                      const deleteData = await deleteResponse.json()

                      if (deleteData.success) {
                        toast.success('MAC-Adresse erfolgreich gelöscht')
                        
                        // Warte kurz, dann erstelle neue MAC
                        await new Promise(resolve => setTimeout(resolve, 1000))
                        
                        // 2. Erstelle neue MAC-Adresse
                        setDeleting(null)
                        setCreating(true)
                        setCreateResult(null)

                        try {
                          const createResponse = await fetch('/api/admin/ovh', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                              blockNetwork: `${ip}/32`,
                              serviceName: selectedServer
                            })
                          })

                          const createData = await createResponse.json()
                          setCreateResult(createData)

                          if (createData.success) {
                            toast.success(`MAC-Regenerierung abgeschlossen!`)
                            
                            // Aktualisiere Daten sofort, damit lokale DB-Änderungen sichtbar werden
                            setTimeout(() => runTests(), 500)
                            
                            if (createData.result?.ipAddress) {
                              setPollingMacs(new Set([createData.result.ipAddress]))
                              startPollingForMacs([createData.result.ipAddress])
                            }
                          } else {
                            toast.error(`Fehler beim Erstellen der neuen MAC-Adresse: ${createData.error}`)
                            setTimeout(() => runTests(), 1000)
                          }
                        } catch (createError: any) {
                          toast.error('Fehler beim Erstellen der neuen MAC-Adresse')
                          setTimeout(() => runTests(), 1000)
                        } finally {
                          setCreating(false)
                        }
                      } else {
                        toast.error(`Fehler beim Löschen der MAC-Adresse: ${deleteData.error}`)
                        setTimeout(() => runTests(), 1000)
                      }
                    } catch (deleteError: any) {
                      toast.error('Fehler beim Löschen der MAC-Adresse')
                      setTimeout(() => runTests(), 1000)
                    } finally {
                      setDeleting(null)
                    }
                  }}
                  deleting={deleting}
                  pendingMacs={pendingMacs}
                  pollingMacs={pollingMacs}
                  blockNetwork={blockNetwork}
                  setBlockNetwork={setBlockNetwork}
                  downloadMode={downloadMode}
                  setDownloadMode={setDownloadMode}
                  selectedBlockForDownload={selectedBlockForDownload}
                  setSelectedBlockForDownload={setSelectedBlockForDownload}
                  selectedRangeForDownload={selectedRangeForDownload}
                  setSelectedRangeForDownload={setSelectedRangeForDownload}
                  downloadCSV={downloadCSV}
                />
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </CPLayout>
  )
}

// Overview Tab Component
function OverviewTab({ testResult }: { testResult: TestResult | null }) {
  if (!testResult || !testResult.tests) {
    return (
      <div className="text-center py-12 text-gray-400">
        Keine Daten verfügbar. Bitte aktualisieren Sie die Seite.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Connection Status */}
      {testResult.tests.connection && (
        <Card className="bg-gray-900/50 border-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-blue-400" />
              API-Verbindung
            </CardTitle>
          </CardHeader>
          <CardContent>
            {testResult.tests.connection.status === 'success' && testResult.tests.connection.data && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  <span className="text-green-400 font-medium">Verbindung erfolgreich</span>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <p className="text-xs text-gray-400">Name</p>
                    <p className="font-mono text-sm">{testResult.tests.connection.data.firstname || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">E-Mail</p>
                    <p className="font-mono text-sm">{testResult.tests.connection.data.email || 'N/A'}</p>
                  </div>
                </div>
              </div>
            )}
            {testResult.tests.connection.error && (
              <Alert className="bg-red-900/20 border-red-600">
                <XCircle className="w-4 h-4" />
                <AlertDescription className="text-red-400">{testResult.tests.connection.error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Server Status */}
      {testResult.tests.server && (
        <Card className="bg-gray-900/50 border-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="w-5 h-5 text-purple-400" />
              Server-Informationen
            </CardTitle>
          </CardHeader>
          <CardContent>
            {testResult.tests.server.serviceName && (
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-gray-400">Service Name</p>
                  <p className="font-mono text-sm">{testResult.tests.server.serviceName}</p>
                </div>
              </div>
            )}
            {testResult.tests.server.error && (
              <Alert className="bg-red-900/20 border-red-600">
                <XCircle className="w-4 h-4" />
                <AlertDescription className="text-red-400">{testResult.tests.server.error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Blocks Tab Component
function BlocksTab({ 
  testResult, expandedBlocks, setExpandedBlocks, editingRDNS, setEditingRDNS, rdnsValue, setRdnsValue, 
  rdnsIPv6Reverse, setRdnsIPv6Reverse, savingRDNS, handleSaveRDNS, handleDeleteRDNS, isIPv6, isValidIPv6, 
  searchTerm, setSearchTerm, selectedServer, handleCreateMacForBlock, handleCreateMacForIP, creating, 
  handleDeleteMac, handleRegenerateMac, deleting, pendingMacs, pollingMacs, blockNetwork, setBlockNetwork,
  downloadMode, setDownloadMode, selectedBlockForDownload, setSelectedBlockForDownload,
  selectedRangeForDownload, setSelectedRangeForDownload, downloadCSV
}: any) {
  const blocks = testResult?.tests?.ipBlocks?.blocks || []
  const macs = testResult?.tests?.virtualMacs?.details || []
  
  // Merge MACs with blocks
  const ipToMacMap = new Map<string, any>()
  macs.forEach((mac: any) => {
    if (mac.ipAddressesWithVM && mac.ipAddressesWithVM.length > 0) {
      mac.ipAddressesWithVM.forEach((item: any) => {
        ipToMacMap.set(item.ip, { mac: mac, ipInfo: item })
      })
    } else if (mac.ipAddress) {
      ipToMacMap.set(mac.ipAddress, { mac: mac, ipInfo: { ip: mac.ipAddress, virtualMachineName: mac.virtualMachineName } })
    }
  })
  
  // Enhance blocks with MAC information
  const enhancedBlocks = blocks.map((block: any) => {
    if (block.ips && Array.isArray(block.ips)) {
      const enhancedIps = block.ips.map((ipItem: any) => {
        const macInfo = ipToMacMap.get(ipItem.ipAddress)
        if (macInfo && !ipItem.macAddress) {
          return {
            ...ipItem,
            macAddress: macInfo.mac.macAddress,
            macType: macInfo.mac.type,
            macDetails: macInfo.mac,
            virtualMachineName: ipItem.virtualMachineName || macInfo.ipInfo.virtualMachineName
          }
        }
        return ipItem
      })
      return { ...block, ips: enhancedIps }
    }
    return block
  })
  
  const filteredBlocks = enhancedBlocks.filter((block: any) => 
    block.blockNetwork?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    block.ips?.some((ip: any) => ip.ipAddress?.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  return (
    <div className="space-y-4">
      {/* MAC Creation Form */}
      <Card className="bg-gray-900/50 border-gray-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-green-400" />
            Virtuelle MAC-Adresse erstellen
          </CardTitle>
          <CardDescription>
            Erstellt MAC-Adressen für alle IPs aus einem Block-Netzwerk
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="blockNetwork">Block-Netzwerk (CIDR)</Label>
            <div className="flex gap-2 mt-1">
              <Input
                id="blockNetwork"
                type="text"
                placeholder="5.175.214.0/24"
                value={blockNetwork}
                onChange={(e) => {
                  const value = e.target.value
                  if (!value.includes(':')) {
                    setBlockNetwork(value)
                  }
                }}
                disabled={creating}
                className="flex-1"
              />
              {blocks.length > 0 && (
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      setBlockNetwork(e.target.value)
                    }
                  }}
                  disabled={creating}
                  className="bg-gray-800 border border-gray-700 rounded px-2 text-sm"
                >
                  <option value="">Block auswählen...</option>
                  {blocks
                    .filter((b: any) => b.isBlock && !b.blockNetwork.includes(':'))
                    .map((block: any, idx: number) => (
                      <option key={idx} value={block.blockNetwork}>
                        {block.blockNetwork} ({block.totalIps || 0} IPs)
                      </option>
                    ))}
                </select>
              )}
            </div>
          </div>

          <Button
            onClick={handleCreateMacForBlock}
            disabled={creating || !blockNetwork.trim()}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
            size="lg"
          >
            {creating ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Wird erstellt...
              </>
            ) : (
              <>
                <Calculator className="w-5 h-5 mr-2" />
                MAC-Adressen für Block erstellen
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* CSV Download Section */}
      <Card className="bg-gray-900/50 border-gray-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="w-5 h-5 text-blue-400" />
            CSV-Download
          </CardTitle>
          <CardDescription>
            Laden Sie die IP-Daten als CSV-Datei herunter (sortiert nach 0-256)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="downloadMode">Download-Option:</Label>
            <select
              id="downloadMode"
              value={downloadMode}
              onChange={(e) => {
                setDownloadMode(e.target.value as 'all' | 'single-block' | 'single-range')
                setSelectedBlockForDownload('')
                setSelectedRangeForDownload('')
              }}
              className="mt-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm w-full"
            >
              <option value="all">Alle Blöcke</option>
              <option value="single-block">Nur einzelner Block</option>
              <option value="single-range">Nur einzelner IP-Bereich aus Block</option>
            </select>
          </div>

          {downloadMode === 'single-block' && (
            <div>
              <Label htmlFor="selectedBlockForDownload">Block auswählen:</Label>
              <select
                id="selectedBlockForDownload"
                value={selectedBlockForDownload}
                onChange={(e) => setSelectedBlockForDownload(e.target.value)}
                className="mt-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm w-full"
              >
                <option value="">Block auswählen...</option>
                {blocks
                  .filter((b: any) => b.isBlock)
                  .map((block: any, idx: number) => (
                    <option key={idx} value={block.blockNetwork}>
                      {block.blockNetwork} ({block.totalIps || 0} IPs)
                    </option>
                  ))}
              </select>
            </div>
          )}

          {downloadMode === 'single-range' && (
            <div>
              <Label htmlFor="selectedRangeForDownload">IP-Bereich eingeben:</Label>
              <Input
                id="selectedRangeForDownload"
                type="text"
                placeholder="z.B. 5.175.214.0-100 oder 5.175.214.0/24"
                value={selectedRangeForDownload}
                onChange={(e) => setSelectedRangeForDownload(e.target.value)}
                className="mt-1"
              />
              <p className="text-xs text-gray-400 mt-1">
                Format: &quot;5.175.214.0-100&quot; für IP-Bereich oder &quot;5.175.214.0/24&quot; für CIDR-Block
              </p>
            </div>
          )}

          <Button
            onClick={downloadCSV}
            disabled={!testResult?.tests?.ipBlocks?.blocks || 
                     (downloadMode === 'single-block' && !selectedBlockForDownload) ||
                     (downloadMode === 'single-range' && !selectedRangeForDownload)}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            size="lg"
          >
            <Download className="w-5 h-5 mr-2" />
            CSV herunterladen
          </Button>
        </CardContent>
      </Card>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            type="text"
            placeholder="IP-Blöcke oder IP-Adressen durchsuchen..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Badge variant="outline">{filteredBlocks.length} Blöcke</Badge>
      </div>

      {/* Blocks List */}
      {filteredBlocks.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          Keine IP-Blöcke gefunden
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBlocks.map((block: any, index: number) => {
            const blockId = `block-${index}-${block.blockNetwork}`
            const isExpanded = expandedBlocks.has(blockId)
            
            return (
              <Card key={index} className="bg-gray-900/50 border-gray-800 hover:border-gray-700 transition-colors">
                <button
                  onClick={() => {
                    setExpandedBlocks((prev: Set<string>) => {
                      const next = new Set(prev)
                      if (isExpanded) {
                        next.delete(blockId)
                      } else {
                        next.add(blockId)
                      }
                      return next
                    })
                  }}
                  className="w-full p-4 flex items-center justify-between hover:bg-gray-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1">
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-400" />
                    )}
                    <div className="flex-1 text-left">
                      <h4 className="font-semibold text-gray-300 font-mono">
                        {block.blockNetwork}
                      </h4>
                      <div className="text-xs text-gray-400 mt-1">
                        {block.totalIps || 0} IPs • {block.ipsWithMac || 0} mit MAC • {block.totalIps - (block.ipsWithMac || 0)} ohne MAC
                      </div>
                    </div>
                  </div>
                  <Badge className="bg-purple-600">Block</Badge>
                </button>
                
                {isExpanded && block.ips && block.ips.length > 0 && (
                  <div className="px-4 pb-4 border-t border-gray-800 pt-4">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-800">
                            <th className="text-left p-2 text-gray-300">IP-Adresse</th>
                            <th className="text-left p-2 text-gray-300">MAC-Adresse</th>
                            <th className="text-left p-2 text-gray-300">VM-Name</th>
                            <th className="text-left p-2 text-gray-300">Reverse DNS</th>
                            <th className="text-left p-2 text-gray-300">Aktion</th>
                          </tr>
                        </thead>
                        <tbody>
                          {block.ips.map((ipMacPair: any, ipIndex: number) => {
                            const hasMAC = ipMacPair.hasMAC || ipMacPair.macAddress
                            return (
                              <tr key={ipIndex} className={`border-b border-gray-900 hover:bg-gray-800/30 ${!hasMAC ? 'bg-yellow-900/10' : ''}`}>
                                <td className="p-2 font-mono">
                                  {hasMAC ? (
                                    <span className="text-green-400">{ipMacPair.ipAddress}</span>
                                  ) : (
                                    <span className="text-yellow-400">{ipMacPair.ipAddress}</span>
                                  )}
                                </td>
                                <td className="p-2 font-mono">
                                  {ipMacPair.macAddress ? (
                                    <div className="flex items-center gap-2">
                                      {pendingMacs.has(ipMacPair.macAddress) ? (
                                        <>
                                          <Loader2 className="w-3 h-3 animate-spin text-yellow-400" />
                                          <span className="text-yellow-400">{ipMacPair.macAddress}</span>
                                        </>
                                      ) : (
                                        <span className="text-blue-400">{ipMacPair.macAddress}</span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-yellow-400 italic">Keine MAC</span>
                                  )}
                                </td>
                                <td className="p-2 text-gray-300">
                                  {ipMacPair.virtualMachineName ? (
                                    <span className="text-cyan-400">{ipMacPair.virtualMachineName}</span>
                                  ) : (
                                    <span className="text-gray-500 italic">-</span>
                                  )}
                                </td>
                                <td className="p-2">
                                  {editingRDNS === ipMacPair.ipAddress ? (
                                    <div className="flex items-center gap-2">
                                      <Input
                                        type="text"
                                        placeholder="example.com"
                                        value={rdnsValue[ipMacPair.ipAddress] || ipMacPair.reverseDNS || ''}
                                        onChange={(e) => setRdnsValue((prev: any) => ({ ...prev, [ipMacPair.ipAddress]: e.target.value }))}
                                        className="text-xs h-7 w-48"
                                        disabled={savingRDNS === ipMacPair.ipAddress}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            handleSaveRDNS(ipMacPair.ipAddress)
                                          } else if (e.key === 'Escape') {
                                            setEditingRDNS(null)
                                          }
                                        }}
                                      />
                                      <Button
                                        size="sm"
                                        onClick={() => handleSaveRDNS(ipMacPair.ipAddress)}
                                        disabled={savingRDNS === ipMacPair.ipAddress}
                                        className="h-7 px-2"
                                      >
                                        {savingRDNS === ipMacPair.ipAddress ? (
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : (
                                          <CheckCircle2 className="w-3 h-3" />
                                        )}
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => setEditingRDNS(null)}
                                        disabled={savingRDNS === ipMacPair.ipAddress}
                                        className="h-7 px-2"
                                      >
                                        <XCircle className="w-3 h-3" />
                                      </Button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2">
                                      {ipMacPair.reverseDNS ? (
                                        <span className="text-sm text-purple-400 font-mono">{ipMacPair.reverseDNS}</span>
                                      ) : (
                                        <span className="text-xs text-gray-500 italic">Kein RDNS</span>
                                      )}
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => {
                                          setEditingRDNS(ipMacPair.ipAddress)
                                          setRdnsValue((prev: any) => ({ ...prev, [ipMacPair.ipAddress]: ipMacPair.reverseDNS || '' }))
                                        }}
                                        className="h-6 px-1"
                                      >
                                        <Plus className="w-3 h-3" />
                                      </Button>
                                    </div>
                                  )}
                                </td>
                                <td className="p-2">
                                  <div className="flex items-center gap-2">
                                    {!hasMAC && !isIPv6(ipMacPair.ipAddress) && (
                                      <Button
                                        size="sm"
                                        onClick={() => handleCreateMacForIP(ipMacPair.ipAddress)}
                                        disabled={creating || pollingMacs.has(ipMacPair.ipAddress)}
                                        className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 h-7 px-2 text-xs"
                                      >
                                        <Plus className="w-3 h-3 mr-1" />
                                        MAC erstellen
                                      </Button>
                                    )}
                                    {hasMAC && ipMacPair.macAddress && (
                                      <>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => handleDeleteMac(ipMacPair.macAddress, ipMacPair.ipAddress)}
                                          disabled={deleting === ipMacPair.macAddress}
                                          className="h-7 px-2 text-xs border-red-600 text-red-400 hover:bg-red-900/20"
                                        >
                                          {deleting === ipMacPair.macAddress ? (
                                            <Loader2 className="w-3 h-3 animate-spin" />
                                          ) : (
                                            <Trash2 className="w-3 h-3 mr-1" />
                                          )}
                                          Löschen
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => handleRegenerateMac(ipMacPair.ipAddress, ipMacPair.macAddress)}
                                          disabled={deleting === ipMacPair.macAddress}
                                          className="h-7 px-2 text-xs border-yellow-600 text-yellow-400 hover:bg-yellow-900/20"
                                        >
                                          <RefreshCw className="w-3 h-3 mr-1" />
                                          Regenerieren
                                        </Button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

