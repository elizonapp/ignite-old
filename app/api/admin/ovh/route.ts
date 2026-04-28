import { NextRequest, NextResponse } from 'next/server'
import { createOVHClient, createOVHClientWithAutoCredential, createOVHCredential } from '@/lib/ovh'
import { OVHCacheService } from '@/lib/ovh-cache'

/**
 * GET /api/admin/ovh
 * OVH-API-Verbindung und Datenabfrage
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const checkMacStatus = searchParams.get('action') === 'checkMacStatus'
    const macAddress = searchParams.get('macAddress')
    const listServers = searchParams.get('listServers') === 'true'
    const createCredential = searchParams.get('createCredential') === 'true'
    const taskId = searchParams.get('taskId')
    const requestedServiceName = searchParams.get('serviceName') || process.env.OVH_SERVER_NAME || 'ns3203206.ip-141-95-33.eu'
    
    // If requesting credential creation, create it and return the info
    if (createCredential) {
      try {
        const endpoint = process.env.OVH_ENDPOINT || 'ovh-eu'
        const appKey = process.env.OVH_APPLICATION_KEY || process.env.OVH_APP_KEY || ''
        const appSecret = process.env.OVH_APPLICATION_SECRET || process.env.OVH_APP_SECRET || ''
        
        if (!appKey || !appSecret) {
          return NextResponse.json({
            success: false,
            error: 'OVH_APPLICATION_KEY und OVH_APPLICATION_SECRET müssen in der .env.local gesetzt sein'
          }, { status: 400 })
        }
        
        const credential = await createOVHCredential(endpoint as any, appKey, appSecret)
        
        return NextResponse.json({
          success: true,
          credentialInfo: {
            validationUrl: credential.validationUrl,
            consumerKey: credential.consumerKey,
            state: credential.state
          },
          message: 'Consumer Key wurde erfolgreich erstellt! Bitte besuchen Sie die Validierungs-URL.'
        })
      } catch (error: any) {
        return NextResponse.json({
          success: false,
          error: error.message || 'Fehler beim Erstellen des Consumer Keys'
        }, { status: 500 })
      }
    }
    
    // If requesting server list, return all servers
    if (listServers) {
      try {
        const client = createOVHClient()
        
        // Try to get /me first to check if credentials are valid
        try {
          await client.get('/me')
        } catch (authError: any) {
          // If authentication fails, return error with credential creation option
          if (authError.message?.includes('You must login first') || authError.message?.includes('must login')) {
            const endpoint = process.env.OVH_ENDPOINT || 'ovh-eu'
            const appKey = process.env.OVH_APPLICATION_KEY || process.env.OVH_APP_KEY || ''
            const appSecret = process.env.OVH_APPLICATION_SECRET || process.env.OVH_APP_SECRET || ''
            
            let credentialInfo: any = null
            if (appKey && appSecret) {
              try {
                const credential = await createOVHCredential(endpoint as any, appKey, appSecret)
                credentialInfo = {
                  validationUrl: credential.validationUrl,
                  consumerKey: credential.consumerKey,
                  state: credential.state
                }
              } catch (credError: any) {
                // Failed to create credential
              }
            }
            
            return NextResponse.json({
              success: false,
              error: 'You must login first',
              credentialInfo,
              message: credentialInfo 
                ? `Consumer Key erstellt! Bitte besuchen Sie ${credentialInfo.validationUrl} zur Validierung.`
                : 'Bitte erstellen Sie eine Consumer Key über https://eu.api.ovh.com/createToken/'
            }, { status: 401 })
          }
          throw authError
        }
        
        const serversResponse = await client.get('/dedicated/server') as string[]
        
        // Get detailed info for each server
        const serverDetailsPromises = serversResponse.map(async (serverName: string) => {
          try {
            const serverInfo = await client.get(`/dedicated/server/${serverName}`) as any
            return {
              name: serverName,
              reversedns: serverInfo.reversedns || null,
              datacenter: serverInfo.datacenter || null,
              commercialRange: serverInfo.commercialRange || null,
              os: serverInfo.os || null,
              ip: serverInfo.ip || null,
            }
          } catch (error: any) {
            return {
              name: serverName,
              error: error.message
            }
          }
        })
        
        const serverDetails = await Promise.all(serverDetailsPromises)
        
        return NextResponse.json({
          success: true,
          servers: serverDetails
        })
      } catch (error: any) {
        return NextResponse.json({
          success: false,
          error: error.message || 'Failed to fetch servers'
        }, { status: 500 })
      }
    }
    
    // If checking task status, return early with task status
    if (taskId) {
      try {
        const client = createOVHClient()
        const taskStatus = await client.getTaskStatus(requestedServiceName, taskId)
        
        return NextResponse.json({
          success: true,
          taskId: parseInt(taskId),
          taskStatus,
          isCompleted: taskStatus.status === 'done' || taskStatus.status === 'done',
          isFailed: taskStatus.status === 'error' || taskStatus.status === 'cancelled' || taskStatus.status === 'cancelled',
          status: taskStatus.status,
          function: taskStatus.function,
          startDate: taskStatus.startDate,
          completionDate: taskStatus.completionDate
        })
      } catch (error: any) {
        console.error(`[OVH] Task Status Error for ${taskId}:`, error)
        return NextResponse.json({
          success: false,
          error: error.message || 'Fehler beim Abrufen des Task-Status',
          taskId: parseInt(taskId)
        }, { status: 500 })
      }
    }
    
    // If checking MAC status, return early with status
    if (checkMacStatus && macAddress) {
      try {
        const client = createOVHClient()
        const details = await client.get(`/dedicated/server/${requestedServiceName}/virtualMac/${encodeURIComponent(macAddress)}`)
        const virtualAddresses = await client.get(`/dedicated/server/${requestedServiceName}/virtualMac/${encodeURIComponent(macAddress)}/virtualAddress`)
        const ips = Array.isArray(virtualAddresses) 
          ? virtualAddresses.map((v: any) => v.ipAddress || v.ip || v).filter(Boolean)
          : []
        
        return NextResponse.json({
          success: true,
          macAddress,
          exists: true,
          details,
          ips
        })
      } catch (error: any) {
        // MAC might not exist yet
        return NextResponse.json({
          success: true,
          macAddress,
          exists: false,
          error: error.message
        })
      }
    }
    
    let client: any = null
    let credentialInfo: any = null
    
    // Try to create client, handle credential creation if needed
    let me: any = null
    try {
      client = createOVHClient()
      
      // Test connection and get /me at the same time (saves one request)
      try {
        me = await client.get('/me')
      } catch (error: any) {
        if (error.message?.includes('You must login first') || error.message?.includes('must login')) {
          // Try to create credentials automatically
          const endpoint = process.env.OVH_ENDPOINT || 'ovh-eu'
          const appKey = process.env.OVH_APPLICATION_KEY || process.env.OVH_APP_KEY || ''
          const appSecret = process.env.OVH_APPLICATION_SECRET || process.env.OVH_APP_SECRET || ''
          
          try {
            const credential = await createOVHCredential(endpoint as any, appKey, appSecret)
            credentialInfo = {
              validationUrl: credential.validationUrl,
              consumerKey: credential.consumerKey,
              state: credential.state
            }
          } catch (credError: any) {
            // Failed to create credential
          }
        }
        throw error // Re-throw original error
      }
    } catch (error: any) {
      // Return error with credential info if available
      return NextResponse.json({
        success: false,
        error: error.message || 'Failed to connect to OVH API',
        credentialInfo,
        message: credentialInfo 
          ? `Consumer Key erstellt! Bitte besuchen Sie ${credentialInfo.validationUrl} zur Validierung. ` +
            `Dann setzen Sie OVH_CONSUMER_KEY=${credentialInfo.consumerKey}`
          : 'Bitte erstellen Sie eine Consumer Key über https://eu.api.ovh.com/createToken/'
      }, { status: 401 })
    }

    const serviceName = requestedServiceName
    
    // Prüfe ob Force Refresh angefragt wurde
    const forceRefresh = searchParams.get('forceRefresh') === 'true'
    
    // Versuche Daten aus Cache zu holen (DB-First Strategie)
    let cachedData: { ipBlocks: any[], virtualMacs: any[] } | null = null
    let useCache = false
    
    try {
      if (!forceRefresh) {
        cachedData = await OVHCacheService.getData(serviceName, false)
        if (cachedData) {
          useCache = true
          console.log(`[OVH Cache] Verwende Daten aus Cache für ${serviceName}`)
        } else {
          console.log(`[OVH Cache] Cache abgelaufen, führe Delta-Sync durch für ${serviceName}`)
          // Cache abgelaufen, führe Delta-Sync durch
          cachedData = await OVHCacheService.performDeltaSync(serviceName)
        }
      }
    } catch (cacheError: any) {
      console.warn(`[OVH Cache] Fehler beim Laden aus Cache: ${cacheError.message}`)
      // Fallback zu OVH API bei Cache-Fehler
    }
    
    // Optimize: Fetch all common data once at the beginning
    // This reduces duplicate API calls
    let serverInfo: any = null
    let serverIps: string[] = []
    let allVirtualMacsList: string[] = []
    const macIpMap: Map<string, string[]> = new Map() // MAC -> IPs array (reused across tests)
    const macDetailsMap: Map<string, any> = new Map() // MAC -> details (reused)
    
    let connectionError: string | null = null
    let serverError: string | null = null
    
    // Check if we got /me from connection test
    if (!me) {
      connectionError = 'Failed to connect to OVH API'
    }
    
    // Wenn Cache-Daten verfügbar sind, verwende sie und überspringe OVH-API-Aufrufe
    if (useCache && cachedData) {
      // Konvertiere Cache-Daten zu erwartetem Format
      const ipBlocks = cachedData.ipBlocks.map(block => ({
        blockNetwork: block.blockNetwork,
        blockAddress: block.blockAddress,
        cidr: block.cidr,
        isBlock: block.isBlock,
        blockInfo: block.blockInfo,
        ips: block.ips,
        totalIps: block.totalIps,
        ipsWithMac: block.ipsWithMac
      }))
      
      const virtualMacDetails = cachedData.virtualMacs.map(mac => ({
        macAddress: mac.macAddress,
        ipAddress: mac.ipAddress,
        ipAddresses: mac.ipAddresses,
        ipAddressesWithVM: mac.ipAddressesWithVM,
        reverseDNS: mac.reverseDNS,
        type: mac.type,
        virtualMachineName: mac.virtualMachineName
      }))
      
      return NextResponse.json({
        success: true,
        fromCache: true,
        tests: {
          connection: {
            status: 'success',
            error: null,
            data: me ? {
              firstname: me.firstname,
              nickname: me.nickname,
              email: me.email
            } : null
          },
          server: {
            status: 'success',
            error: null,
            serviceName,
            data: null
          },
          ipBlocks: {
            status: 'success',
            error: null,
            count: ipBlocks.length,
            blocks: ipBlocks
          },
          virtualMacs: {
            status: 'success',
            error: null,
            count: virtualMacDetails.length,
            macs: virtualMacDetails.map(m => m.macAddress),
            details: virtualMacDetails
          }
        }
      })
    }
    
    if (!connectionError) {
      // Test 2: Get dedicated server info
      if (!connectionError) {
        try {
          serverInfo = await client.get(`/dedicated/server/${serviceName}`)
        } catch (error: any) {
          serverError = error.message || 'Server not found or no access'
        }
      }
      
      // Fetch server IPs once (used in Test 3)
      if (!connectionError && !serverError) {
        try {
          const serverIpsResponse = await client.get(`/dedicated/server/${serviceName}/ips`)
          const rawServerIps = Array.isArray(serverIpsResponse) ? serverIpsResponse : []
          
          // Filter out duplicates (e.g., IPv6 addresses that appear both as single IP and in a block)
          // Also filter out IPv6 addresses since MAC creation is not supported for IPv6
          const seenIPs = new Set<string>()
          serverIps = rawServerIps.filter((ipCidr: string) => {
            // Skip IPv6 addresses (MAC creation not supported)
            if (ipCidr.includes(':')) {
              return false
            }
            
            // Remove duplicates
            if (seenIPs.has(ipCidr)) {
              return false
            }
            seenIPs.add(ipCidr)
            return true
          })
          
          console.log(`[OVH] Found ${rawServerIps.length} IP addresses/blocks (${serverIps.length} IPv4 after filtering) for server ${serviceName}`)
        } catch (error: any) {
          console.error('[OVH] Failed to get server IPs:', error.message)
        }
      }
      
      // Fetch all virtual MACs once (used in both Test 3 and Test 4)
      if (!connectionError && !serverError) {
        try {
          const virtualMacsResponse = await client.get(`/dedicated/server/${serviceName}/virtualMac`)
          allVirtualMacsList = Array.isArray(virtualMacsResponse) ? virtualMacsResponse : []
          console.log(`[OVH] Found ${allVirtualMacsList.length} virtual MACs for server ${serviceName}`)
          
          // Pre-fetch MAC-to-IP mapping once (used in both tests)
          // Also fetch virtualMachineName for each IP
          if (allVirtualMacsList.length > 0) {
            const macIpsPromises = allVirtualMacsList.map(async (mac: string) => {
              try {
                const virtualAddresses = await client.get(`/dedicated/server/${serviceName}/virtualMac/${encodeURIComponent(mac)}/virtualAddress`)
                const ips = Array.isArray(virtualAddresses) 
                  ? virtualAddresses.map((v: any) => v.ipAddress || v.ip || v).filter(Boolean)
                  : []
                
                // For each IP, get the virtualMachineName
                const ipDetailsPromises = ips.map(async (ip: string) => {
                  try {
                    const vmDetails = await client.getVirtualMachineName(serviceName, mac, ip)
                    return {
                      ip,
                      virtualMachineName: vmDetails?.virtualMachineName || null
                    }
                  } catch (error: any) {
                    // 404 is OK - means no VM name set
                    return { ip, virtualMachineName: null }
                  }
                })
                
                const ipDetails = await Promise.all(ipDetailsPromises)
                const ipToVmMap = new Map<string, string | null>()
                ipDetails.forEach(({ ip, virtualMachineName }) => {
                  ipToVmMap.set(ip, virtualMachineName)
                })
                
                return { mac, ips, ipToVmMap }
              } catch (error: any) {
                console.error(`[OVH] Failed to get virtualAddress for MAC ${mac}:`, error.message)
                return { mac, ips: [], ipToVmMap: new Map<string, string | null>() }
              }
            })
            
            const macIpsResults = await Promise.all(macIpsPromises)
            macIpsResults.forEach(({ mac, ips, ipToVmMap }) => {
              if (ips.length > 0) {
                macIpMap.set(mac, ips)
                // Store IP-to-VM mapping per MAC
                macDetailsMap.set(mac, { ipToVmMap })
              }
            })
          }
        } catch (macError: any) {
          console.error('[OVH] Failed to get virtual MACs:', macError.message)
        }
      }
    }

    // Test 3: Get IP blocks and their IPs with MAC addresses
    // Use pre-fetched data to avoid duplicate requests
    // Pre-fetch all RDNS entries for blocks to avoid individual lookups
    const blockRDNSMap: Map<string, Map<string, string | null>> = new Map() // block -> (ip -> reverse)
    
    // First, fetch all RDNS entries for blocks in parallel
    // Note: This will always fetch fresh data to ensure newly set RDNS entries are shown
    if (!connectionError && !serverError && serverIps.length > 0) {
      const blockRDNSPromises = serverIps
        .filter(ipCidr => ipCidr.includes('/'))
        .map(async (ipCidr: string) => {
          try {
            const [ipAddress, cidr] = ipCidr.split('/')
            const cidrNum = parseInt(cidr)
            // Only fetch for actual blocks (not /32)
            if (cidrNum < 32) {
              try {
                const allRDNS = await client.getReverseDNS(ipCidr)
                const rdnsMap = new Map<string, string | null>()
                
                // Build map of IP -> reverse DNS
                if (Array.isArray(allRDNS)) {
                  allRDNS.forEach((entry: any) => {
                    const ip = entry.ipReverse || entry.ip
                    const reverse = entry.reverse
                    if (ip && reverse) {
                      // Only store entries that have a reverse DNS set (not null)
                      rdnsMap.set(ip, reverse || null)
                    }
                  })
                } else if (allRDNS && typeof allRDNS === 'object') {
                  // Single record case
                  const ip = allRDNS.ipReverse || allRDNS.ip
                  const reverse = allRDNS.reverse
                  if (ip && reverse) {
                    rdnsMap.set(ip, reverse || null)
                  }
                }
                
                return { block: ipCidr, rdnsMap }
              } catch (error: any) {
                // 404 is OK - means no RDNS entries for this block
                // But try to get individual IPs if block query fails
                console.log(`[OVH] No RDNS entries for block ${ipCidr}, will query individually`)
                return { block: ipCidr, rdnsMap: new Map<string, string | null>() }
              }
            }
            return { block: ipCidr, rdnsMap: new Map<string, string | null>() }
          } catch (error: any) {
            // 404 is OK - means no RDNS entries for this block
            return { block: ipCidr, rdnsMap: new Map<string, string | null>() }
          }
        })
      
      const blockRDNSResults = await Promise.all(blockRDNSPromises)
      blockRDNSResults.forEach(({ block, rdnsMap }) => {
        blockRDNSMap.set(block, rdnsMap)
      })
    }
    
    let ipBlocks: any[] = []
    let ipBlocksError: string | null = null
    if (!connectionError && !serverError && serverIps.length > 0) {
      try {
        // Process each IP/CIDR using already-fetched serverIps and macIpMap
        // Filter out single IPs (/32) - only show blocks
        const blockPromises = serverIps
          .filter((ipCidr: string) => {
            // Only include actual blocks, not single IPs (/32)
            const [ipAddress, cidr] = ipCidr.split('/')
            const cidrNum = parseInt(cidr)
            // Include only blocks (CIDR < 32) and not IPv6
            return cidr && cidrNum < 32 && !ipCidr.includes(':')
          })
          .map(async (ipCidr: string) => {
          try {
            // Parse IP/CIDR format (e.g., "141.95.33.173/32" or "5.175.214.0/24")
            const [ipAddress, cidr] = ipCidr.split('/')
            const isBlock = cidr && parseInt(cidr) < 32 // If CIDR < 32, it's a block, not a single IP
            
            let blockInfo: any = null
            let blockIps: string[] = []
            
            // Optimize: Skip block info requests that are likely to fail
            // Only try if we really need the block details (which we don't for basic display)
            // For blocks, we'll just use the CIDR notation
            if (isBlock) {
              const networkBlock = `${ipAddress}/${cidr}`
              blockInfo = {
                network: networkBlock,
                cidr: parseInt(cidr)
              }
              // Don't try to get individual IPs from block - endpoint doesn't exist
              // Instead, use the MAC mapping to show which IPs in this range have MACs
              blockIps = [ipCidr] // Use the block itself
              // Store block network for RDNS queries
              blockInfo.blockNetwork = networkBlock
            } else {
              // Single IP (/32)
              blockIps = [ipAddress]
              blockInfo = { network: ipCidr, type: 'single-ip', blockNetwork: null }
            }
            
              // Match IPs in the block with MACs using pre-fetched macIpMap
              // Also get reverse DNS for each IP (but only if there are few IPs to avoid too many requests)
              const ipMacPairs = await Promise.all(
                blockIps.map(async (ip: string) => {
                  // Extract IP address if it's in CIDR format
                  const [singleIp] = ip.split('/')
                  
                  // Find which MAC is associated with this IP using pre-fetched map
                  let matchedMac: string | null = null
                  let virtualMachineName: string | null = null
                  
                  // Search through our pre-fetched MAC->IPs map (no API call needed!)
                  for (const [mac, ips] of macIpMap.entries()) {
                    if (ips.includes(singleIp)) {
                      matchedMac = mac
                      // Get virtualMachineName from pre-fetched map
                      const macDetails = macDetailsMap.get(mac)
                      if (macDetails?.ipToVmMap) {
                        virtualMachineName = macDetails.ipToVmMap.get(singleIp) || null
                      }
                      break
                    }
                  }
                  
                  // Get reverse DNS for this IP
                  // For blocks, use pre-fetched RDNS map (no API call needed!)
                  // For single IPs, query directly
                  let reverseDNS: string | null = null
                  if (blockIps.length <= 10) {
                    try {
                      // Check if this is part of a block
                      if (isBlock && blockInfo && blockInfo.blockNetwork) {
                        // For blocks, use pre-fetched RDNS map (no API call!)
                        const blockNetwork = blockInfo.blockNetwork // e.g., "5.175.214.0/24"
                        const rdnsMap = blockRDNSMap.get(blockNetwork)
                        if (rdnsMap) {
                          reverseDNS = rdnsMap.get(singleIp) || null
                        }
                        // If not found in pre-fetched map, try to get it directly from API
                        if (!reverseDNS) {
                          try {
                            const reverseRecords = await client.getReverseDNS(blockNetwork, singleIp)
                            // Handle both array and single object responses
                            if (Array.isArray(reverseRecords) && reverseRecords.length > 0) {
                              const record = reverseRecords.find((r: any) => 
                                (r.ipReverse || r.ip) === singleIp
                              )
                              reverseDNS = record?.reverse || null
                            } else if (reverseRecords && typeof reverseRecords === 'object') {
                              reverseDNS = reverseRecords.reverse || reverseRecords.ipReverse || null
                            }
                          } catch (directError: any) {
                            // 404 is OK - means no RDNS for this IP
                            if (directError.statusCode !== 404 && directError.error !== 404) {
                              console.warn(`[OVH] Failed to get RDNS for ${singleIp} in block ${blockNetwork}:`, directError.message)
                            }
                          }
                        }
                      } else {
                        // For single IPs, query directly
                        const reverseRecords = await client.getReverseDNS(singleIp)
                        // Get the first reverse DNS record if available
                        if (reverseRecords && reverseRecords.length > 0) {
                          reverseDNS = reverseRecords[0].reverse || reverseRecords[0].ipReverse || null
                        }
                      }
                    } catch (error: any) {
                      // 404 or "does not exist" means no reverse DNS - this is OK
                      const errorStatus = error.statusCode || error.error || error.code
                      const errorMessage = error.message || ''
                      const isNotFound = 
                        errorStatus === 404 || 
                        errorStatus === '404' ||
                        errorMessage.includes('does not exist') ||
                        errorMessage.includes('This service does not exist')
                      
                      if (!isNotFound) {
                        console.error(`[OVH] Failed to get reverse DNS for ${singleIp}:`, error.message)
                      }
                      reverseDNS = null
                    }
                  }
                  
                  return {
                    ipAddress: singleIp,
                    macAddress: matchedMac || null,
                    virtualMachineName: virtualMachineName || null,
                    macDetails: null, // Don't fetch details here, we'll do it once in Test 4 if needed
                    reverseDNS: reverseDNS,
                    hasMAC: !!matchedMac
                  }
                })
              )
              
              // For blocks, calculate all IPs and include unused ones
              let allIPsInBlock: any[] = []
              const cidrNum = cidr ? parseInt(cidr) : 32
              if (isBlock && cidr && cidrNum < 32) {
                // Calculate all IPs in block (excludes .0 and .256 for >/24)
                const calculatedIPs = calculateIPsFromBlock(ipCidr)
                
                // Create a map of IPs that have MACs from ALL sources:
                // 1. From ipMacPairs (already matched)
                // 2. From macIpMap (global MAC->IPs mapping)
                const ipMacMap = new Map<string, any>()
                
                // First, add IPs from ipMacPairs
                ipMacPairs.forEach((pair: any) => {
                  ipMacMap.set(pair.ipAddress, pair)
                })
                
                // Then, check macIpMap for any IPs in this block that weren't in ipMacPairs
                // This ensures we catch all MACs, even if they weren't in the original block IP list
                for (const [mac, ips] of macIpMap.entries()) {
                  for (const macIp of ips) {
                    // Check if this IP belongs to this block
                    if (calculatedIPs.includes(macIp) && !ipMacMap.has(macIp)) {
                      // This IP has a MAC but wasn't in ipMacPairs - add it
                      const macDetails = macDetailsMap.get(mac)
                      const virtualMachineName = macDetails?.ipToVmMap?.get(macIp) || null
                      const rdnsMap = blockRDNSMap.get(ipCidr)
                      const reverseDNS = rdnsMap ? rdnsMap.get(macIp) || null : null
                      
                      // Get RDNS - prefer from block map, fallback to direct query
                      let macIpReverseDNS = reverseDNS
                      if (!macIpReverseDNS) {
                        const rdnsMap = blockRDNSMap.get(ipCidr)
                        if (rdnsMap) {
                          macIpReverseDNS = rdnsMap.get(macIp) || null
                        }
                      }
                      // If still no RDNS, try direct query (for newly set RDNS entries)
                      if (!macIpReverseDNS) {
                        try {
                          const rdnsForMacIp = await client.getReverseDNS(ipCidr, macIp)
                          if (rdnsForMacIp && !Array.isArray(rdnsForMacIp)) {
                            macIpReverseDNS = rdnsForMacIp.reverse || null
                          } else if (Array.isArray(rdnsForMacIp)) {
                            const record = rdnsForMacIp.find((r: any) => 
                              (r.ipReverse || r.ip) === macIp
                            )
                            macIpReverseDNS = record?.reverse || null
                          }
                        } catch (rdnsError: any) {
                          // 404 is OK - means no RDNS
                          macIpReverseDNS = null
                        }
                      }
                      
                      ipMacMap.set(macIp, {
                        ipAddress: macIp,
                        macAddress: mac,
                        virtualMachineName: virtualMachineName,
                        reverseDNS: macIpReverseDNS,
                        hasMAC: true
                      })
                    }
                  }
                }
                
                // Merge calculated IPs with existing IPs (IPs with MACs take precedence)
                const allIPsSet = new Set<string>()
                calculatedIPs.forEach(ip => allIPsSet.add(ip))
                ipMacMap.forEach((_, ip) => allIPsSet.add(ip))
                
                // Build complete list with both used and unused IPs
                // Note: RDNS will be fetched fresh for each IP to ensure newly set entries are shown
                allIPsInBlock = await Promise.all(Array.from(allIPsSet).map(async (ip: string) => {
                  // Get RDNS from block map first (for all IPs)
                  const rdnsMap = blockRDNSMap.get(ipCidr)
                  let blockReverseDNS = rdnsMap ? rdnsMap.get(ip) || null : null
                  
                  // If not found in pre-fetched map, try to get it directly (for newly set RDNS)
                  if (!blockReverseDNS && isBlock) {
                    try {
                      const rdnsRecord = await client.getReverseDNS(ipCidr, ip)
                      if (rdnsRecord && !Array.isArray(rdnsRecord)) {
                        blockReverseDNS = rdnsRecord.reverse || null
                      } else if (Array.isArray(rdnsRecord) && rdnsRecord.length > 0) {
                        const record = rdnsRecord.find((r: any) => 
                          (r.ipReverse || r.ip) === ip
                        )
                        blockReverseDNS = record?.reverse || null
                      }
                    } catch (rdnsError: any) {
                      // 404 is OK - means no RDNS for this IP
                      blockReverseDNS = null
                    }
                  }
                  
                  if (ipMacMap.has(ip)) {
                    // IP has MAC - use existing data, ensure hasMAC flag is set and update RDNS
                    const ipData = ipMacMap.get(ip)
                    return {
                      ...ipData,
                      reverseDNS: blockReverseDNS || ipData.reverseDNS || null, // Prefer fresh RDNS, then existing, then null
                      hasMAC: ipData.hasMAC !== false && (!!ipData.macAddress || ipData.hasMAC === true)
                    }
                  } else {
                    // Unused IP - get RDNS from block map or direct query
                    return {
                      ipAddress: ip,
                      macAddress: null,
                      virtualMachineName: null,
                      reverseDNS: blockReverseDNS,
                      hasMAC: false
                    }
                  }
                }))
              } else {
                // For single IPs, use existing ipMacPairs, but also check macIpMap
                const ipMacMap = new Map<string, any>()
                ipMacPairs.forEach((pair: any) => {
                  ipMacMap.set(pair.ipAddress, pair)
                })
                
                // Check if any MAC has this single IP
                for (const [mac, ips] of macIpMap.entries()) {
                  for (const macIp of ips) {
                    if (macIp === ipAddress && !ipMacMap.has(macIp)) {
                      const macDetails = macDetailsMap.get(mac)
                      const virtualMachineName = macDetails?.ipToVmMap?.get(macIp) || null
                      
                      ipMacMap.set(macIp, {
                        ipAddress: macIp,
                        macAddress: mac,
                        virtualMachineName: virtualMachineName,
                        reverseDNS: null,
                        hasMAC: true
                      })
                    }
                  }
                }
                
                allIPsInBlock = Array.from(ipMacMap.values())
              }
            
                // Count IPs with MAC correctly - check both hasMAC flag and macAddress field
                const ipsWithMacCount = allIPsInBlock.filter((p: any) => {
                  // An IP has a MAC if hasMAC is true OR macAddress is set (not null/undefined/empty string)
                  const hasMacFlag = p.hasMAC === true
                  const hasMacAddress = p.macAddress && 
                    typeof p.macAddress === 'string' && 
                    p.macAddress.trim() !== '' && 
                    p.macAddress !== 'null' &&
                    p.macAddress !== null
                  return hasMacFlag || hasMacAddress
                }).length
                
                const unusedCount = allIPsInBlock.length - ipsWithMacCount
                
                return {
                  blockNetwork: ipCidr,
                  blockAddress: ipAddress,
                  cidr: cidr || '32',
                  isBlock: isBlock,
                  blockInfo: blockInfo ? {
                    network: blockInfo.network || ipCidr || null,
                    gateway: blockInfo.gateway || null,
                    netmask: blockInfo.netmask || (cidr ? `/${cidr}` : null),
                    type: blockInfo.type || (isBlock ? 'block' : 'ip'),
                    blockNetwork: blockInfo.blockNetwork || (isBlock ? ipCidr : null),
                    ...blockInfo
                  } : null,
                  ips: allIPsInBlock,
                  totalIps: allIPsInBlock.length,
                  ipsWithMac: ipsWithMacCount,
                  unusedCount: unusedCount
                }
          } catch (error: any) {
            console.error(`[OVH] Failed to process IP block ${ipCidr}:`, error.message)
            return {
              blockNetwork: ipCidr,
              blockAddress: ipCidr.split('/')[0],
              cidr: ipCidr.split('/')[1] || '32',
              isBlock: false,
              blockInfo: null,
              ips: [],
              error: error.message || 'Failed to get IP block details'
            }
          }
        })
        
        ipBlocks = await Promise.all(blockPromises)
      } catch (error: any) {
        ipBlocksError = error.message || 'Failed to get IP blocks'
        console.error('[OVH] Error getting IP blocks:', error)
      }
    }

        // Test 5: Collect unused IPs (IPs without MAC addresses)
        // An IP is unused if it exists in serverIps but has no associated MAC
        let unusedIPs: any[] = []
        let unusedIPsError: string | null = null
        if (!connectionError && !serverError && serverIps.length > 0) {
          try {
            // Collect all IPs that have MACs
            const ipsWithMACs = new Set<string>()
            macIpMap.forEach((ips, mac) => {
              ips.forEach(ip => ipsWithMACs.add(ip))
            })
            
            // Process all server IPs to find unused ones (IPv4 only, IPv6 already filtered)
            // Filter out single IPs (/32) - only show blocks
            const unusedPromises = serverIps
              .filter((ipCidr: string) => {
                // Ensure IPv4 only and exclude single IPs (/32)
                if (ipCidr.includes(':')) return false
                const [ipAddress, cidr] = ipCidr.split('/')
                const cidrNum = parseInt(cidr)
                // Only include blocks (CIDR < 32), not single IPs
                return cidr && cidrNum < 32
              })
              .map(async (ipCidr: string) => {
              try {
                const [ipAddress, cidr] = ipCidr.split('/')
                const cidrNum = parseInt(cidr)
                const isBlock = cidr && cidrNum < 32
                
                if (isBlock) {
                  // For blocks, we need to calculate all IPs and check each
                  // But to avoid too many calculations, we'll just show the block info
                  const calculatedIPs = calculateIPsFromBlock(ipCidr)
                  const unusedInBlock = calculatedIPs.filter(ip => !ipsWithMACs.has(ip))
                  
                  return {
                    blockNetwork: ipCidr,
                    blockAddress: ipAddress,
                    cidr: cidr,
                    isBlock: true,
                    unusedIPs: unusedInBlock.map(ip => {
                      const rdnsMap = blockRDNSMap.get(ipCidr)
                      const reverseDNS = rdnsMap ? rdnsMap.get(ip) || null : null
                      return {
                        ipAddress: ip,
                        reverseDNS: reverseDNS,
                        hasMAC: false
                      }
                    }),
                    totalIPs: calculatedIPs.length,
                    usedIPs: calculatedIPs.filter(ip => ipsWithMACs.has(ip)).length,
                    unusedCount: unusedInBlock.length
                  }
                }
                // Single IPs (/32) are filtered out, so this code should never be reached
                // But keep as fallback
                return null
              } catch (error: any) {
                console.error(`[OVH] Failed to process unused IPs for ${ipCidr}:`, error.message)
                return null
              }
            })
            
            const unusedResults = await Promise.all(unusedPromises)
            unusedIPs = unusedResults.filter((result: any) => result !== null && (result.unusedCount > 0 || result.isSingleIP))
          } catch (error: any) {
            unusedIPsError = error.message || 'Failed to get unused IPs'
            console.error('[OVH] Error getting unused IPs:', error)
          }
        }

        // Test 4: Get existing virtual MACs with details
        // Use pre-fetched data (allVirtualMacsList and macIpMap) to avoid duplicate requests
        const virtualMacs: string[] = allVirtualMacsList
        let virtualMacDetails: any[] = []
        let macsError: string | null = null
        if (!connectionError && !serverError && virtualMacs.length > 0) {
      try {
        // Get details for each MAC address (only fetch details, not IPs - those are already in macIpMap)
        const detailsPromises = virtualMacs.map(async (mac: string) => {
          try {
            // Fetch MAC details only (IPs are already in macIpMap from pre-fetch)
            const details = await client.get(`/dedicated/server/${serviceName}/virtualMac/${encodeURIComponent(mac)}`)
            
            // Get IPs from pre-fetched map (no additional API call!)
            const associatedIps = macIpMap.get(mac) || []
            const associatedIp = associatedIps.length > 0 ? associatedIps[0] : null
            
            // Get virtualMachineName for all IPs from pre-fetched map
            // If VM names are not yet fetched, fetch them now
            const macDetails = macDetailsMap.get(mac)
            const ipToVmNames: Map<string, string | null> = macDetails?.ipToVmMap || new Map()
            
            // If VM names are missing for any IPs, fetch them now
            const ipsWithoutVmNames = associatedIps.filter(ip => !ipToVmNames.has(ip))
            if (ipsWithoutVmNames.length > 0) {
              const vmNamePromises = ipsWithoutVmNames.map(async (ip: string) => {
                try {
                  const vmDetails = await client.getVirtualMachineName(serviceName, mac, ip)
                  return {
                    ip,
                    virtualMachineName: vmDetails?.virtualMachineName || null
                  }
                } catch (error: any) {
                  // 404 is OK - means no VM name set
                  return { ip, virtualMachineName: null }
                }
              })
              
              const vmNameResults = await Promise.all(vmNamePromises)
              vmNameResults.forEach(({ ip, virtualMachineName }) => {
                ipToVmNames.set(ip, virtualMachineName)
              })
              
              // Update the map in macDetailsMap
              if (!macDetails) {
                macDetailsMap.set(mac, { ipToVmMap: ipToVmNames })
              } else {
                macDetails.ipToVmMap = ipToVmNames
              }
            }
            
            const ipWithVmNames = associatedIps.map((ip: string) => ({
              ip,
              virtualMachineName: ipToVmNames.get(ip) || null
            }))
            
            // Get reverse DNS for the first IP (to show in list, save requests)
            // For blocks, use pre-fetched RDNS map
            let reverseDNS: string | null = null
            if (associatedIp) {
              try {
                // Check if this IP belongs to a block (from serverIps)
                let blockNetwork: string | null = null
                const ipParts = associatedIp.split('.')
                
                // Try to find matching block in serverIps
                for (const serverIp of serverIps) {
                  if (serverIp.includes('/')) {
                    const [blockBase, blockCidr] = serverIp.split('/')
                    const blockCidrNum = parseInt(blockCidr)
                    if (blockCidrNum < 32 && blockBase.includes('.')) {
                      // IPv4 block - check if IP is in this block
                      const blockParts = blockBase.split('.')
                      const match = ipParts.length === 4 && 
                                   blockParts.length === 4 &&
                                   ipParts[0] === blockParts[0] &&
                                   ipParts[1] === blockParts[1] &&
                                   ipParts[2] === blockParts[2]
                      
                      if (match) {
                        blockNetwork = serverIp
                        break
                      }
                    }
                  }
                }
                
                if (blockNetwork && blockNetwork.includes('/')) {
                  // For blocks, use pre-fetched RDNS map (no API call!)
                  const rdnsMap = blockRDNSMap.get(blockNetwork)
                  if (rdnsMap) {
                    reverseDNS = rdnsMap.get(associatedIp) || null
                  }
                } else {
                  // For single IPs, query directly
                  const reverseRecords = await client.getReverseDNS(associatedIp)
                  // Get the first reverse DNS record if available
                  if (reverseRecords && reverseRecords.length > 0) {
                    reverseDNS = reverseRecords[0].reverse || reverseRecords[0].ipReverse || null
                  }
                }
              } catch (error: any) {
                // 404 or "does not exist" means no reverse DNS - this is OK
                const errorStatus = error.statusCode || error.error || error.code
                const errorMessage = error.message || ''
                const isNotFound = 
                  errorStatus === 404 || 
                  errorStatus === '404' ||
                  errorMessage.includes('does not exist') ||
                  errorMessage.includes('This service does not exist')
                
                if (!isNotFound) {
                  console.error(`[OVH] Failed to get reverse DNS for ${associatedIp}:`, error.message)
                }
                reverseDNS = null
              }
            }
            
            return {
              macAddress: mac,
              ipAddress: associatedIp || null,
              ipAddresses: associatedIps.length > 0 ? associatedIps : null, // All IPs if multiple
              ipAddressesWithVM: ipWithVmNames, // IPs with their VM names
              reverseDNS: reverseDNS, // Reverse DNS for first IP
              type: details.type || null,
              virtualMachineName: details.virtualMachineName || ipWithVmNames[0]?.virtualMachineName || null, // Use first IP's VM name or MAC's default
              ...details
            }
          } catch (error: any) {
            console.error(`[OVH] Failed to get details for MAC ${mac}:`, error.message)
            // Even if details fail, we can still show IPs from pre-fetched map
            const associatedIps = macIpMap.get(mac) || []
            return {
              macAddress: mac,
              ipAddress: associatedIps.length > 0 ? associatedIps[0] : null,
              ipAddresses: associatedIps.length > 0 ? associatedIps : null,
              error: error.message || 'Failed to get details'
            }
          }
        })
        
        virtualMacDetails = await Promise.all(detailsPromises)
      } catch (error: any) {
        macsError = error.message || 'Failed to get virtual MACs'
      }
    }

    return NextResponse.json({
      success: !connectionError,
      tests: {
        connection: {
          status: connectionError ? 'error' : 'success',
          error: connectionError,
          data: me ? {
            firstname: me.firstname,
            nickname: me.nickname,
            email: me.email
          } : null
        },
        server: {
          status: connectionError ? 'skipped' : (serverError ? 'error' : (serverInfo ? 'success' : 'not_found')),
          error: serverError,
          serviceName,
          data: serverInfo
        },
        ipBlocks: {
          status: connectionError ? 'skipped' : (ipBlocksError ? 'error' : 'success'),
          error: ipBlocksError,
          count: ipBlocks.length,
          blocks: ipBlocks
        },
            virtualMacs: {
              status: connectionError ? 'skipped' : (macsError ? 'error' : 'success'),
              error: macsError,
              count: virtualMacs.length,
              macs: virtualMacs,
              details: virtualMacDetails
            },
            unusedIPs: {
              status: connectionError ? 'skipped' : (unusedIPsError ? 'error' : 'success'),
              error: unusedIPsError,
              count: unusedIPs.reduce((total, item) => {
                if (item.isSingleIP) return total + 1
                return total + (item.unusedCount || 0)
              }, 0),
              ips: unusedIPs
            }
          },
          error: connectionError || undefined
        })
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Unknown error',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    )
  }
}

/**
 * Helper function to calculate IPs from a CIDR block (excluding network and broadcast addresses)
 */
function calculateIPsFromBlock(blockNetwork: string): string[] {
  const [network, cidr] = blockNetwork.split('/')
  const cidrNum = parseInt(cidr)
  
  if (!network || isNaN(cidrNum) || cidrNum < 16 || cidrNum > 32) {
    // Limit to reasonable CIDR ranges (only /16 to /32)
    return []
  }
  
  // Calculate number of IPs in the block (2^(32-cidr))
  const numIPs = Math.pow(2, 32 - cidrNum)
  
  // Limit to maximum 1000 IPs to avoid performance issues and rate limiting
  const maxIPs = 1000
  if (numIPs - 2 > maxIPs) {
    console.warn(`[OVH] Block ${blockNetwork} has ${numIPs - 2} IPs, limiting to ${maxIPs}`)
  }
  
  // For /32, return only the IP itself (if not .0)
  if (cidrNum === 32) {
    if (network.endsWith('.0')) {
      return [] // Don't allow .0 IPs
    }
    return [network]
  }
  
  // For blocks, exclude network (.0) and broadcast (.256 for networks larger than /24)
  const ipParts = network.split('.').map(Number)
  
  // Validate IPv4 format
  if (ipParts.length !== 4 || ipParts.some(p => p < 0 || p > 255)) {
    return []
  }
  
  const ips: string[] = []
  
  // Convert network IP to integer
  const networkNum = (ipParts[0] << 24) + (ipParts[1] << 16) + (ipParts[2] << 8) + ipParts[3]
  
  // Calculate last IP in the block (broadcast address)
  const lastIPNum = networkNum + numIPs - 1
  const lastIP = [
    (lastIPNum >>> 24) & 0xFF,
    (lastIPNum >>> 16) & 0xFF,
    (lastIPNum >>> 8) & 0xFF,
    lastIPNum & 0xFF
  ].join('.')
  
  // Determine if we need to exclude broadcast address (only for networks larger than /24)
  const excludeBroadcast = cidrNum < 24
  
  // Calculate all IPs in the block
  // Always exclude .0 (network address)
  // For networks larger than /24, also exclude the last IP (broadcast address)
  for (let i = 1; i < numIPs; i++) {
    const ipNum = networkNum + i
    const ip = [
      (ipNum >>> 24) & 0xFF,
      (ipNum >>> 16) & 0xFF,
      (ipNum >>> 8) & 0xFF,
      ipNum & 0xFF
    ].join('.')
    
    // Always exclude .0 IPs (network address)
    if (ip.endsWith('.0')) {
      continue
    }
    
    // For networks larger than /24, exclude the last IP (broadcast address)
    // The last IP ends with .256 in some cases, but we check for the actual broadcast IP
    if (excludeBroadcast && ip === lastIP) {
      continue
    }
    
    // Also check if IP ends with .256 (for networks larger than /24)
    if (excludeBroadcast && ip.endsWith('.256')) {
      continue
    }
    
    // Stop if we've reached the limit
    if (ips.length >= maxIPs) {
      break
    }
    
    ips.push(ip)
  }
  
  return ips
}

/**
 * POST /api/admin/ovh
 * Erstellt eine virtuelle MAC-Adresse
 */
export async function POST(request: NextRequest) {
  const debugInfo: any = {
    timestamp: new Date().toISOString(),
    endpoint: process.env.OVH_ENDPOINT || 'ovh-eu',
    hasCredentials: {
      appKey: !!(process.env.OVH_APPLICATION_KEY || process.env.OVH_APP_KEY),
      appSecret: !!(process.env.OVH_APPLICATION_SECRET || process.env.OVH_APP_SECRET),
      consumerKey: !!process.env.OVH_CONSUMER_KEY
    }
  }

  try {
    const body = await request.json()
    const { blockNetwork, serviceName } = body

    debugInfo.requestBody = { blockNetwork, serviceName }

    const defaultServiceName = serviceName || process.env.OVH_SERVER_NAME || 'ns3203206.ip-141-95-33.eu'
    debugInfo.serviceName = defaultServiceName

    // Always require blockNetwork (no single IP option)
    if (!blockNetwork) {
      return NextResponse.json(
        { success: false, error: 'Block-Netzwerk (CIDR) ist erforderlich', debugInfo },
        { status: 400 }
      )
    }
    
    // Check if IPv6 - MAC creation not supported for IPv6
    if (blockNetwork.includes(':')) {
      return NextResponse.json(
        { success: false, error: 'IPv6-Blöcke werden für MAC-Erstellung nicht unterstützt', debugInfo },
        { status: 400 }
      )
    }
    
    // Calculate IPs from block (automatically excludes .0 and .256 for networks > /24)
    const ipsToProcess = calculateIPsFromBlock(blockNetwork)
    
    if (ipsToProcess.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Keine gültigen IPs im Block gefunden (vermutlich nur .0 oder ungültiger Block)', debugInfo },
        { status: 400 }
      )
    }
    
    console.log(`[OVH] Calculated ${ipsToProcess.length} IPs from block ${blockNetwork}`)

    // Test connection first
    let connectionStatus = null
    try {
      const client = createOVHClient()
      const me = await client.get('/me')
      connectionStatus = {
        success: true,
        user: {
          nickname: (me as any).nickname,
          email: (me as any).email
        }
      }
      debugInfo.connectionStatus = connectionStatus

      // Create virtual MACs for all IPs
      // Process sequentially to avoid hitting rate limits
      const results: any[] = []
      for (const ip of ipsToProcess) {
        try {
          console.log(`[OVH API] Starte MAC-Erstellung für IP ${ip} auf Server ${defaultServiceName}`)
          const result = await client.createVirtualMac({
            serviceName: defaultServiceName,
            ipAddress: ip
          })
          
          console.log(`[OVH API] MAC-Erstellung erfolgreich für ${ip}, result=`, result)
          
          // OVH may return a task ID if the operation is asynchronous
          // Check if result contains task information or task ID
          // Also check response headers or error response for task ID
          const taskId = (result as any)?.taskId || (result as any)?.task?.id || (result as any)?.id || null
          
          results.push({ 
            ip, 
            success: true, 
            result: {
              ...(result as any),
              taskId: taskId || null
            }, 
            error: null 
          })
          
          console.log(`[OVH API] Result in results-Array gepusht für ${ip}, jetzt rufe updateAssignmentAfterAction auf`)
          
          // Aktualisiere DB nach erfolgreicher MAC-Erstellung
          // WICHTIG: IMMER aufrufen, auch wenn keine MAC-Adresse zurückgegeben wurde
          try {
            const macAddress = (result as any)?.virtualMacAddress || (result as any)?.macAddress || (result as any)?.address || null
            console.log(`[OVH API] MAC-Erstellung für ${ip}: result=`, JSON.stringify(result, null, 2), `macAddress=`, macAddress)
            
            // Erstelle Queue-Eintrag IMMER, auch wenn keine MAC-Adresse zurückgegeben wurde (OVH kann verzögert sein)
            console.log(`[OVH API] Rufe updateAssignmentAfterAction auf für IP ${ip}, Server ${defaultServiceName}, Action MAC_CREATE`)
            await OVHCacheService.updateAssignmentAfterAction(defaultServiceName, ip, {
              macAddress: macAddress,
              virtualMachineName: (result as any)?.virtualMachineName || null
            }, 'MAC_CREATE')
            
            console.log(`[OVH API] ✅ updateAssignmentAfterAction erfolgreich aufgerufen für ${ip}`)
          } catch (dbError: any) {
            console.error(`[OVH] ❌ Fehler beim Aktualisieren der DB für ${ip}:`, dbError)
            console.error(`[OVH] DB-Fehler Message:`, dbError.message)
            console.error(`[OVH] DB-Fehler Stack:`, dbError.stack)
            console.error(`[OVH] DB-Fehler Details:`, {
              name: dbError.name,
              code: dbError.code,
              meta: dbError.meta,
              cause: dbError.cause
            })
            // Fehler nicht an User weitergeben, MAC wurde trotzdem erstellt
          }
          
          // Small delay between requests to avoid rate limiting
          if (ipsToProcess.length > 1) {
            await new Promise(resolve => setTimeout(resolve, 500))
          }
        } catch (error: any) {
          console.error(`[OVH API] ❌ Fehler bei MAC-Erstellung für ${ip}:`, error)
          console.error(`[OVH API] Fehler Details:`, {
            message: error.message,
            statusCode: error.statusCode || error.code,
            error: error.error,
            stack: error.stack
          })
          
          // Check if error contains task ID (some errors might still have task info)
          // OVH API may return task information in the error response or response body
          const taskId = error?.taskId || error?.task?.id || error?.id || error?.response?.taskId || null
          
          results.push({
            ip,
            success: false,
            result: taskId ? { taskId } : null,
            error: {
              message: error.message,
              statusCode: error.statusCode || error.code,
              taskId: taskId || null
            }
          })
          
          // Versuche trotzdem Queue-Eintrag zu erstellen (auch bei Fehler)
          try {
            console.log(`[OVH API] Versuche trotzdem updateAssignmentAfterAction aufzurufen für ${ip} (nach Fehler)`)
            console.log(`[OVH API] Parameter: serverName=${defaultServiceName}, ip=${ip}, actionType=MAC_CREATE_ERROR`)
            await OVHCacheService.updateAssignmentAfterAction(defaultServiceName, ip, {
              macAddress: null,
              virtualMachineName: null
            }, 'MAC_CREATE_ERROR')
            console.log(`[OVH API] ✅ updateAssignmentAfterAction erfolgreich aufgerufen für ${ip} (nach Fehler)`)
          } catch (dbError: any) {
            console.error(`[OVH API] ❌ Fehler beim Erstellen des Queue-Eintrags (nach MAC-Erstellungsfehler) für ${ip}:`, dbError)
            console.error(`[OVH API] DB-Fehler Message:`, dbError.message)
            console.error(`[OVH API] DB-Fehler Stack:`, dbError.stack)
            console.error(`[OVH API] DB-Fehler Details:`, {
              name: dbError.name,
              code: dbError.code,
              meta: dbError.meta,
              cause: dbError.cause
            })
          }
          
          // Still delay even on error
          if (ipsToProcess.length > 1) {
            await new Promise(resolve => setTimeout(resolve, 500))
          }
        }
      }

      const successCount = results.filter(r => r.success).length
      const failedCount = results.filter(r => !r.success).length

      return NextResponse.json({
        success: failedCount === 0,
        results,
        summary: {
          total: ipsToProcess.length,
          success: successCount,
          failed: failedCount
        },
        debugInfo
      })
    } catch (error: any) {
      debugInfo.error = {
        message: error.message,
        error: error.error,
        statusCode: error.statusCode || error.code,
        debugInfo: error.debugInfo,
        originalError: error.originalError ? {
          message: error.originalError.message,
          error: error.originalError.error,
          statusCode: error.originalError.statusCode || error.originalError.code
        } : null
      }

      if (process.env.NODE_ENV === 'development') {
        console.error('[OVH API] Error:', debugInfo)
      }

      return NextResponse.json(
        {
          success: false,
          error: error.message || 'Unknown error',
          debugInfo,
          details: process.env.NODE_ENV === 'development' ? error.stack : undefined
        },
        { status: 500 }
      )
    }
  } catch (error: any) {
    debugInfo.parsingError = {
      message: error.message,
      stack: error.stack
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Unknown error',
        debugInfo,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/admin/ovh
 * Löscht eine virtuelle MAC-Adresse
 */
export async function DELETE(request: NextRequest) {
  const debugInfo: any = {
    timestamp: new Date().toISOString(),
    endpoint: process.env.OVH_ENDPOINT || 'ovh-eu',
    hasCredentials: {
      appKey: !!(process.env.OVH_APPLICATION_KEY || process.env.OVH_APP_KEY),
      appSecret: !!(process.env.OVH_APPLICATION_SECRET || process.env.OVH_APP_SECRET),
      consumerKey: !!process.env.OVH_CONSUMER_KEY
    }
  }

  try {
    const { searchParams } = new URL(request.url)
    const macAddress = searchParams.get('macAddress')
    const ipAddress = searchParams.get('ipAddress') || ''
    const serviceName = searchParams.get('serviceName') || process.env.OVH_SERVER_NAME || 'ns3203206.ip-141-95-33.eu'

    debugInfo.requestParams = { macAddress, ipAddress, serviceName }

    if (!macAddress) {
      return NextResponse.json(
        { success: false, error: 'MAC-Adresse ist erforderlich', debugInfo },
        { status: 400 }
      )
    }

    try {
      const client = createOVHClient()
      
      // Next.js automatically decodes query parameters, so macAddress should already be decoded
      // But sometimes it might come double-encoded, so we try to decode once if needed
      let cleanMacAddress = macAddress
      
      // If it contains %3A or other encoded characters, try to decode once
      if (macAddress.includes('%')) {
        try {
          cleanMacAddress = decodeURIComponent(macAddress)
          // If decoding resulted in a MAC address format (has colons), use it
          if (cleanMacAddress.includes(':')) {
            // Good, it was encoded and now is decoded
          } else {
            // Decoding didn't help or result is not a MAC, use original
            cleanMacAddress = macAddress
          }
        } catch (decodeError) {
          // Decoding failed, use original
          cleanMacAddress = macAddress
        }
      }
      
      // Encode serviceName and MAC address for URL path
      const encodedServiceName = encodeURIComponent(serviceName)
      const encodedMacAddress = encodeURIComponent(cleanMacAddress)
      const encodedIPAddress = encodeURIComponent(ipAddress)
      
      // Build API path - if ipAddress is provided, delete specific IP from MAC, otherwise delete entire MAC
      const apiPath = `/dedicated/server/${encodedServiceName}/virtualMac/${encodedMacAddress}/virtualAddress/${encodedIPAddress}`
      
      debugInfo.apiRequest = {
        originalMacAddress: macAddress,
        cleanMacAddress: cleanMacAddress,
        encodedMacAddress: encodedMacAddress,
        encodedServiceName: encodedServiceName,
        ipAddress: ipAddress || null,
        apiPath: apiPath
      }
      
      console.log('[OVH] DELETE Request:', {
        originalMac: macAddress,
        cleanMac: cleanMacAddress,
        encodedMac: encodedMacAddress,
        serviceName: serviceName,
        encodedServiceName: encodedServiceName,
        ipAddress: ipAddress || null,
        apiPath: apiPath
      })
      
      // Delete virtual MAC
      await client.delete(apiPath)

      // Aktualisiere DB nach erfolgreicher MAC-Löschung
      if (ipAddress) {
        try {
          await OVHCacheService.updateAssignmentAfterAction(serviceName, ipAddress, {
            macAddress: null,
            virtualMachineName: null
          }, 'MAC_DELETE')
        } catch (dbError: any) {
          console.warn(`[OVH] Fehler beim Aktualisieren der DB für ${ipAddress}:`, dbError.message)
        }
      }

      return NextResponse.json({
        success: true,
        message: `MAC-Adresse ${cleanMacAddress} wurde erfolgreich gelöscht`,
        debugInfo
      })
    } catch (error: any) {
      console.error('[OVH] DELETE Error:', error)
      
      debugInfo.error = {
        message: error.message,
        error: error.error,
        statusCode: error.statusCode || error.code,
        originalError: error.originalError,
        stack: error.stack
      }

      const errorStatus = error.statusCode || error.error || error.code || 500
      const errorMessage = error.message || 'Unknown error'
      
      // Check if it's a 405 Method Not Allowed - likely missing DELETE permission
      if (errorStatus === 405 || errorMessage.includes('does not answer to the DELETE HTTP method')) {
        const endpoint = process.env.OVH_ENDPOINT || 'ovh-eu'
        const apiUrl = endpoint === 'ovh-eu' ? 'eu.api.ovh.com' : 
                      endpoint === 'ovh-us' ? 'us.ovhcloud.com' : 
                      endpoint === 'ovh-ca' ? 'ca.api.ovh.com' : 'eu.api.ovh.com'
        
        // Try to create a new consumer key with the missing permission
        try {
          const appKey = process.env.OVH_APPLICATION_KEY || process.env.OVH_APP_KEY || ''
          const appSecret = process.env.OVH_APPLICATION_SECRET || process.env.OVH_APP_SECRET || ''
          
          if (appKey && appSecret) {
            console.log('[OVH] Attempting to create new Consumer Key with DELETE permission...')
            const credential = await createOVHCredential(endpoint as any, appKey, appSecret)
            
            return NextResponse.json(
              {
                success: false,
                error: `DELETE-Berechtigung fehlt. Neuer Consumer Key wurde erstellt, bitte validieren Sie ihn.`,
                missingPermission: 'DELETE /dedicated/server/*/virtualMac/*',
                credentialInfo: {
                  validationUrl: credential.validationUrl,
                  consumerKey: credential.consumerKey,
                  state: credential.state
                },
                instructions: `Bitte besuchen Sie die Validierungs-URL und fügen Sie dann den neuen Consumer Key in die .env Datei ein: OVH_CONSUMER_KEY=${credential.consumerKey}`,
                debugInfo
              },
              { status: 403 }
            )
          }
        } catch (credError: any) {
          console.error('[OVH] Failed to create new Consumer Key:', credError)
          // Fall through to return error without credential info
        }
        
        return NextResponse.json(
          {
            success: false,
            error: `DELETE-Berechtigung fehlt. Der Consumer Key benötigt die Berechtigung: DELETE /dedicated/server/*/virtualMac/*`,
            missingPermission: 'DELETE /dedicated/server/*/virtualMac/*',
            instructions: `Bitte erstellen Sie einen neuen Consumer Key mit den aktualisierten Access Rules oder fügen Sie manuell die Berechtigung hinzu über: https://${apiUrl}/createToken/`,
            debugInfo
          },
          { status: 403 }
        )
      }

      return NextResponse.json(
        {
          success: false,
          error: errorMessage,
          debugInfo
        },
        { status: errorStatus >= 400 && errorStatus < 600 ? errorStatus : 500 }
      )
    }
  } catch (error: any) {
    debugInfo.parsingError = {
      message: error.message,
      stack: error.stack
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Unknown error',
        debugInfo
      },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/admin/ovh
 * Setzt oder löscht einen Reverse DNS (PTR) Eintrag für eine IP-Adresse
 */
export async function PUT(request: NextRequest) {
  const debugInfo: any = {
    timestamp: new Date().toISOString(),
    endpoint: process.env.OVH_ENDPOINT || 'ovh-eu',
    hasCredentials: {
      appKey: !!(process.env.OVH_APPLICATION_KEY || process.env.OVH_APP_KEY),
      appSecret: !!(process.env.OVH_APPLICATION_SECRET || process.env.OVH_APP_SECRET),
      consumerKey: !!process.env.OVH_CONSUMER_KEY
    }
  }

  try {
    const body = await request.json()
    const { ipAddress, reverse, action, ipReverse } = body

    debugInfo.requestBody = { ipAddress, reverse, action, ipReverse }

    if (!ipAddress) {
      return NextResponse.json(
        { success: false, error: 'IP-Adresse ist erforderlich', debugInfo },
        { status: 400 }
      )
    }

    // Validate IPv6 address if provided
    const isIPv6Addr = (ip: string) => ip.includes(':')
    
    // For IPv6, ipReverse is required when setting RDNS
    if (action === 'set' && reverse && isIPv6Addr(ipAddress) && !ipReverse) {
      return NextResponse.json(
        { success: false, error: 'Für IPv6 ist eine gültige IPv6-Adresse (ipReverse) erforderlich', debugInfo },
        { status: 400 }
      )
    }
    
    // Validate IPv6 format for ipReverse
    if (ipReverse && isIPv6Addr(ipReverse)) {
      // Basic IPv6 validation
      const ipv6Regex = /^([0-9a-fA-F]{0,4}:){1,7}[0-9a-fA-F]{0,4}$|^::1$|^::$/
      if (!ipv6Regex.test(ipReverse)) {
        return NextResponse.json(
          { success: false, error: 'Ungültiges IPv6-Format für ipReverse', debugInfo },
          { status: 400 }
        )
      }
    }

    try {
      const client = createOVHClient()
      
      // Determine if we're working with a block
      // If ipAddress is a block (e.g., "5.175.214.0/24"), we need to:
      // - Use the block directly (e.g., "5.175.214.0/24") for API calls
      // - Use ipReverse (the specific IP) as ipReverse in the body
      const isBlock = ipAddress.includes('/')
      let actualIP: string = ipAddress
      
      if (isBlock) {
        // For blocks, ipReverse is required (the specific IP within the block)
        if (!ipReverse) {
          return NextResponse.json(
            { success: false, error: 'Für Blöcke muss ipReverse angegeben werden (z.B. "5.175.214.1")', debugInfo },
            { status: 400 }
          )
        }
        // Use the block network for API calls, and the specific IP as ipReverse
        actualIP = ipReverse
      } else if (isIPv6Addr(ipAddress) && ipReverse) {
        // For single IPv6 IPs, use ipReverse if provided
        actualIP = ipReverse
      } else if (!isIPv6Addr(ipAddress) && !ipAddress.includes('/')) {
        // For single IPv4 IPs, use the IP directly
        actualIP = ipAddress
      }
      
      // Hole serviceName aus Request Body (für DB-Update)
      const serviceName = body.serviceName || process.env.OVH_SERVER_NAME || 'ns3203206.ip-141-95-33.eu'
      
      if (action === 'delete' || (action === 'set' && !reverse)) {
        // Delete reverse DNS
        // For blocks, use block IP and specific IP
        // For single IPs, use the IP directly
        const deleteIP = isBlock ? ipAddress : actualIP
        const deleteIPReverse = isBlock ? actualIP : undefined
        await client.deleteReverseDNS(deleteIP, deleteIPReverse)
        
        // Aktualisiere DB nach erfolgreicher RDNS-Löschung
        try {
          await OVHCacheService.updateAssignmentAfterAction(serviceName, actualIP, {
            reverseDNS: null
          }, 'RDNS_DELETE')
        } catch (dbError: any) {
          console.warn(`[OVH] Fehler beim Aktualisieren der DB für ${actualIP}:`, dbError.message)
        }
        
        return NextResponse.json({
          success: true,
          message: `Reverse DNS für ${actualIP} wurde erfolgreich gelöscht`,
          debugInfo
        })
      } else if (action === 'set' && reverse) {
        // Set reverse DNS
        // Ensure reverse ends with dot if not already
        const reverseHostname = reverse.endsWith('.') ? reverse : reverse + '.'
        // For blocks, pass the block network and the specific IP as ipReverse
        // For single IPv6 IPs, pass the ipReverse if provided
        // For single IPv4 IPs, don't pass ipReverse
        const setIP = isBlock ? ipAddress : actualIP
        const ipReverseToUse = isBlock ? actualIP : (isIPv6Addr(ipAddress) && ipReverse ? ipReverse : undefined)
        const result = await client.setReverseDNS(setIP, reverseHostname, ipReverseToUse)
        
        // Aktualisiere DB nach erfolgreicher RDNS-Setzung
        try {
          await OVHCacheService.updateAssignmentAfterAction(serviceName, actualIP, {
            reverseDNS: reverseHostname
          }, 'RDNS_SET')
        } catch (dbError: any) {
          console.warn(`[OVH] Fehler beim Aktualisieren der DB für ${actualIP}:`, dbError.message)
        }
        
        return NextResponse.json({
          success: true,
          result,
          message: `Reverse DNS für ${actualIP} wurde erfolgreich gesetzt`,
          debugInfo
        })
      } else {
        return NextResponse.json(
          { success: false, error: 'Ungültige Aktion. Verwenden Sie "set" oder "delete"', debugInfo },
          { status: 400 }
        )
      }
    } catch (error: any) {
      debugInfo.error = {
        message: error.message,
        error: error.error,
        statusCode: error.statusCode || error.code
      }

      return NextResponse.json(
        {
          success: false,
          error: error.message || 'Unknown error',
          debugInfo
        },
        { status: 500 }
      )
    }
  } catch (error: any) {
    debugInfo.parsingError = {
      message: error.message,
      stack: error.stack
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Unknown error',
        debugInfo
      },
      { status: 500 }
    )
  }
}

