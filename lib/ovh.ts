/**
 * OVH API Integration
 * This service handles interactions with OVH API for dedicated servers
 * Uses the official @ovhcloud/node-ovh package
 * 
 * @see https://github.com/ovh/node-ovh
 */

// @ts-expect-error - No type definitions available for @ovhcloud/node-ovh
import ovh from '@ovhcloud/node-ovh'

export type OVHEndpoint = 
  | 'ovh-eu' 
  | 'ovh-us' 
  | 'ovh-ca' 
  | 'ovh-asia'
  | 'soyoustart-eu'
  | 'soyoustart-ca'
  | 'kimsufi-eu'
  | 'kimsufi-ca'

export type VmacTypeEnum = 'ovh' | 'vmware'

export interface OVHClientConfig {
  endpoint?: OVHEndpoint
  appKey: string
  appSecret: string
  consumerKey?: string // Optional - not needed when creating credentials
}

export interface CreateVirtualMacParams {
  serviceName: string
  ipAddress?: string | null
  type?: VmacTypeEnum | null
  virtualMachineName?: string | null
}

export interface VirtualMacResult {
  virtualMacAddress: string
  type: VmacTypeEnum
  ipAddress?: string
  virtualMachineName?: string
}

/**
 * OVH API Client
 * 
 * Usage:
 * ```typescript
 * const client = new OVHClient({
 *   endpoint: 'ovh-eu',
 *   appKey: process.env.OVH_APPLICATION_KEY!,
 *   appSecret: process.env.OVH_APPLICATION_SECRET!,
 *   consumerKey: process.env.OVH_CONSUMER_KEY!
 * })
 * 
 * const result = await client.createVirtualMac({
 *   serviceName: 'ns123456.ip-1-2-3.eu',
 *   ipAddress: '1.2.3.4',
 *   type: 'ovh',
 *   virtualMachineName: 'my-vm'
 * })
 * ```
 */
export class OVHClient {
  private client: any

  constructor(config: OVHClientConfig | any) {
    // Initialize OVH client exactly as documented
    // https://github.com/ovh/node-ovh
    // If config is already a client (from ovh()), use it directly
    if (config && typeof config.requestPromised === 'function') {
      this.client = config
    } else {
      // Otherwise, create new client from config
      const clientConfig = config as OVHClientConfig
      const ovhConfig: any = {
        endpoint: clientConfig.endpoint || 'ovh-eu',
        appKey: clientConfig.appKey,
        appSecret: clientConfig.appSecret
      }
      
      // Only add consumerKey if provided - library handles it automatically when creating credentials
      if (clientConfig.consumerKey) {
        ovhConfig.consumerKey = clientConfig.consumerKey
      }
      
      this.client = ovh(ovhConfig)
    }
  }

  /**
   * Direct access to the OVH client for custom requests
   * Usage: client.request('GET', '/me', callback)
   * Or: client.requestPromised('GET', '/me').then(...)
   */
  getRawClient() {
    return this.client
  }

  /**
   * Create a virtual MAC address on a dedicated server
   * 
   * @param params - Parameters for creating the virtual MAC
   * @returns The created virtual MAC information
   */
  async createVirtualMac(params: CreateVirtualMacParams): Promise<VirtualMacResult> {
    const { ipAddress, serviceName } = params

    const debugInfo: any = {
      method: 'createVirtualMac',
      params,
      timestamp: new Date().toISOString()
    }

    const requestBody: Record<string, any> = {}
    
    if (ipAddress !== undefined && ipAddress !== null) {
      requestBody.ipAddress = ipAddress
    }

    requestBody.type = 'ovh'
    requestBody.virtualMachineName = requestBody.ipAddress

    const path = `/dedicated/server/${serviceName || 'ns3203206.ip-141-95-33.eu'}/virtualMac`
    debugInfo.path = path
    debugInfo.requestBody = requestBody

    try {
      const result = await this.post<VirtualMacResult>(path, requestBody)
      
      return result
    } catch (error: any) {
      // Enhanced error with debug info
      const errorMessage = error.message || error.error || 'Unknown OVH API error'
      debugInfo.error = {
        message: error.message,
        error: error.error,
        statusCode: error.statusCode || error.code,
        debugInfo: error.debugInfo,
        originalError: error.originalError || error
      }

      const enhancedError = new Error(`Failed to create virtual MAC: ${errorMessage}`) as any
      enhancedError.debugInfo = debugInfo
      enhancedError.originalError = error.originalError || error
      throw enhancedError
    }
  }

  /**
   * GET request helper
   * Uses requestPromised as documented: https://github.com/ovh/node-ovh
   * Returns error object: {error: statusCode, message: message}
   * 
   * @param path - API path (e.g., '/me' or '/dedicated/server/ns123456.ip-1-2-3.eu')
   * @returns Promise with the response data
   */
  async get<T>(path: string): Promise<T> {
    const debugInfo: any = {
      method: 'GET',
      path,
      timestamp: new Date().toISOString()
    }

    try {
      
      // Use requestPromised as per documentation
      // Returns error object: {error: statusCode, message: message}
      const result = await this.client.requestPromised('GET', path) as T
      
      return result
    } catch (error: any) {
      // Error format from documentation: {error: statusCode, message: message}
      const errorStatus = error.error || error.statusCode || error.code
      const errorMessage = error.message || 'Unknown OVH API error'
      
      debugInfo.error = {
        error: errorStatus,
        message: errorMessage,
        statusCode: errorStatus,
        response: error.response,
        stack: error.stack,
        fullError: error
      }

      const enhancedError = new Error(`OVH API GET request failed: ${errorMessage}`) as any
      enhancedError.debugInfo = debugInfo
      enhancedError.originalError = error
      enhancedError.statusCode = errorStatus
      throw enhancedError
    }
  }

  /**
   * POST request helper
   * Uses requestPromised as documented: https://github.com/ovh/node-ovh
   * Returns error object: {error: statusCode, message: message}
   * 
   * @param path - API path
   * @param body - Request body
   * @returns Promise with the response data
   */
  async post<T>(path: string, body?: any): Promise<T> {
    const debugInfo: any = {
      method: 'POST',
      path,
      body,
      timestamp: new Date().toISOString()
    }

    try {
      // Use requestPromised as per documentation
      // Returns error object: {error: statusCode, message: message}
      const result = await this.client.requestPromised('POST', path, body) as T
      
      return result
    } catch (error: any) {
      // Error format from documentation: {error: statusCode, message: message}
      const errorStatus = error.error || error.statusCode || error.code
      const errorMessage = error.message || 'Unknown OVH API error'
      
      debugInfo.error = {
        error: errorStatus,
        message: errorMessage,
        statusCode: errorStatus,
        response: error.response,
        body: error.body,
        stack: error.stack,
        fullError: error
      }

      const enhancedError = new Error(`OVH API POST request failed: ${errorMessage}`) as any
      enhancedError.debugInfo = debugInfo
      enhancedError.originalError = error
      enhancedError.statusCode = errorStatus
      throw enhancedError
    }
  }

  /**
   * PUT request helper
   * Uses requestPromised as documented: https://github.com/ovh/node-ovh
   * 
   * @param path - API path
   * @param body - Request body
   * @returns Promise with the response data
   */
  async put<T>(path: string, body?: any): Promise<T> {
    try {
      // Use requestPromised as per documentation
      return await this.client.requestPromised('PUT', path, body) as T
    } catch (error: any) {
      // Error format from documentation: {error: statusCode, message: message}
      const errorStatus = error.error || error.statusCode || error.code
      const errorMessage = error.message || 'Unknown OVH API error'
      
      const enhancedError = new Error(`OVH API PUT request failed: ${errorMessage}`) as any
      enhancedError.statusCode = errorStatus
      enhancedError.originalError = error
      throw enhancedError
    }
  }

  /**
   * DELETE request helper
   * Uses requestPromised as documented: https://github.com/ovh/node-ovh
   * 
   * @param path - API path
   * @returns Promise with the response data
   */
  async delete<T>(path: string): Promise<T> {
    try {
      // Use requestPromised as per documentation
      return await this.client.requestPromised('DELETE', path) as T
    } catch (error: any) {
      // Error format from documentation: {error: statusCode, message: message}
      const errorStatus = error.error || error.statusCode || error.code
      const errorMessage = error.message || 'Unknown OVH API error'
      
      const enhancedError = new Error(`OVH API DELETE request failed: ${errorMessage}`) as any
      enhancedError.statusCode = errorStatus
      enhancedError.originalError = error
      throw enhancedError
    }
  }

  /**
   * Helper function to check if an IP address is an IPv6 address
   */
  private isIPv6(ip: string): boolean {
    return ip.includes(':')
  }

  /**
   * Helper function to encode IP address for URL (special handling for IPv6 and blocks)
   */
  private encodeIPAddress(ip: string): string {
    // IPv6 addresses need to be properly encoded
    // Example: 2001:41d0:700:56ad::1 -> 2001%3A41d0%3A700%3A56ad%3A%3A1
    if (this.isIPv6(ip)) {
      // Replace colons with %3A for URL encoding
      return ip.replace(/:/g, '%3A')
    }
    // IPv4 addresses and blocks need standard encoding (including /)
    // Example: 5.175.214.0/24 -> 5.175.214.0%2F24
    return encodeURIComponent(ip)
  }

  /**
   * Get task status for a dedicated server
   * 
   * @param serviceName - Service name (e.g., "ns123456.ip-1-2-3.eu")
   * @param taskId - Task ID
   * @returns Promise with task status object containing: { id, function, status, startDate, completionDate, ... }
   */
  async getTaskStatus(serviceName: string, taskId: number | string): Promise<any> {
    try {
      const encodedServiceName = encodeURIComponent(serviceName)
      const encodedTaskId = encodeURIComponent(taskId.toString())
      const result = await this.get<any>(`/dedicated/server/${encodedServiceName}/task/${encodedTaskId}`)
      return result
    } catch (error: any) {
      const enhancedError = new Error(`Failed to get task status: ${error.message}`) as any
      enhancedError.statusCode = error.statusCode || error.error || error.code
      enhancedError.originalError = error
      throw enhancedError
    }
  }

  /**
   * List all tasks for a dedicated server
   * 
   * @param serviceName - Service name (e.g., "ns123456.ip-1-2-3.eu")
   * @returns Promise with array of task IDs
   */
  async listTasks(serviceName: string): Promise<number[]> {
    try {
      const encodedServiceName = encodeURIComponent(serviceName)
      const result = await this.get<number[]>(`/dedicated/server/${encodedServiceName}/task`)
      return result || []
    } catch (error: any) {
      const enhancedError = new Error(`Failed to list tasks: ${error.message}`) as any
      enhancedError.statusCode = error.statusCode || error.error || error.code
      enhancedError.originalError = error
      throw enhancedError
    }
  }

  /**
   * Get all reverse DNS (PTR) records for an IP address or block
   * 
   * @param ipAddress - IP address (IPv4 or IPv6) or block (e.g., "5.175.214.0/24")
   * @param ipReverse - Optional: specific IP in the block (e.g., "5.175.214.1") - if not provided, uses .0 for blocks
   * @returns Promise with array of reverse DNS records or single record if ipReverse is specified. Returns null/[] if not set.
   */
  async getReverseDNS(ipAddress: string, ipReverse?: string): Promise<any> {
    try {
      const encodedIP = this.encodeIPAddress(ipAddress)
      
      // If ipReverse is specified, get the specific reverse DNS entry
      if (ipReverse) {
        const encodedReverse = this.encodeIPAddress(ipReverse)
        const result = await this.get<any>(`/ip/${encodedIP}/reverse/${encodedReverse}`)
        return result
      }
      
      // Otherwise, get all reverse DNS records for the IP/block
      const result = await this.get<any[]>(`/ip/${encodedIP}/reverse`)
      // Return array of PTR records
      return Array.isArray(result) ? result : []
    } catch (error: any) {
      // 404 means no reverse DNS records exist - this is normal, return null or empty array
      const errorStatus = error.statusCode || error.error || error.code
      const errorMessage = error.message || ''
      
      // Check for 404 or "does not exist" messages
      if (
        errorStatus === 404 || 
        errorStatus === '404' ||
        errorMessage.includes('does not exist') ||
        errorMessage.includes('This service does not exist') ||
        errorMessage.includes('not found')
      ) {
        // 404 is OK - means no RDNS entry is set
        return ipReverse ? null : []
      }
      
      // Other errors should be thrown
      const enhancedError = new Error(`Failed to get reverse DNS: ${errorMessage}`) as any
      enhancedError.statusCode = errorStatus
      enhancedError.originalError = error
      throw enhancedError
    }
  }
  
  /**
   * Helper function to get the .0 IP for a block (for BYOIP blocks)
   * 
   * @param blockNetwork - Block in CIDR notation (e.g., "5.175.214.0/24")
   * @returns The .0 IP address (e.g., "5.175.214.0")
   */
  private getBlockZeroIP(blockNetwork: string): string | null {
    const [network, cidr] = blockNetwork.split('/')
    if (!network || !cidr) {
      return null
    }
    
    // For IPv4 blocks, return the .0 IP
    if (!network.includes(':')) {
      const parts = network.split('.')
      if (parts.length === 4) {
        return `${parts[0]}.${parts[1]}.${parts[2]}.0`
      }
    }
    
    // For IPv6 blocks, return the ::0 equivalent
    // Extract the base network
    if (network.includes('::')) {
      return network.replace('::', '::0')
    }
    
    return null
  }

  /**
   * Set reverse DNS (PTR) record for an IP address or block
   * 
   * @param ipAddress - IP address (IPv4 or IPv6) or block (e.g., "5.175.214.0/24")
   * @param reverse - Reverse DNS hostname (should end with dot)
   * @param ipReverse - For blocks or IPv6, the specific IP address in the block (e.g., "5.175.214.1")
   * @returns Promise with the created reverse DNS information
   */
  async setReverseDNS(ipAddress: string, reverse: string, ipReverse?: string): Promise<any> {
    try {
      const encodedIP = this.encodeIPAddress(ipAddress)
      const body: any = {
        reverse: reverse
      }
      
      // For blocks (IPv4 or IPv6), we need to specify ipReverse (the specific IP in the block)
      // Example: For block "5.175.214.0/24", ipReverse would be "5.175.214.1"
      if (ipAddress.includes('/')) {
        // This is a block - ipReverse is required
        if (!ipReverse) {
          throw new Error('ipReverse is required when setting RDNS for a block')
        }
        body.ipReverse = ipReverse
      } else if (this.isIPv6(ipAddress)) {
        // For IPv6 single IPs, ipReverse is optional but can be specified
        if (ipReverse) {
          body.ipReverse = ipReverse
        }
      }
      
      const result = await this.post<any>(`/ip/${encodedIP}/reverse`, body)
      return result
    } catch (error: any) {
      const errorMessage = error.message || 'Unknown OVH API error'
      const enhancedError = new Error(`Failed to set reverse DNS: ${errorMessage}`) as any
      enhancedError.statusCode = error.statusCode || error.code
      enhancedError.originalError = error
      throw enhancedError
    }
  }

  /**
   * Delete reverse DNS (PTR) record for an IP address or block
   * 
   * @param ipAddress - IP address (IPv4 or IPv6) or block (e.g., "5.175.214.0/24")
   * @param ipReverse - For blocks or IPv6, the specific IP address to delete the reverse DNS for (e.g., "5.175.214.1")
   * @returns Promise with the result
   */
  async deleteReverseDNS(ipAddress: string, ipReverse?: string): Promise<any> {
    try {
      const encodedIP = this.encodeIPAddress(ipAddress)
      
      // If ipReverse is specified, delete the specific reverse DNS entry
      if (ipReverse) {
        const encodedReverse = this.encodeIPAddress(ipReverse)
        const result = await this.delete<any>(`/ip/${encodedIP}/reverse/${encodedReverse}`)
        return result
      } else {
        // For single IPs (no block), we can delete all reverse DNS entries
        // First get all entries, then delete them
        const entries = await this.getReverseDNS(ipAddress)
        if (entries.length === 0) {
          return { message: 'No reverse DNS entries found' }
        }
        
        // Delete all entries (usually just one for IPv4)
        const deletePromises = entries.map((entry: any) => {
          const reverseIP = entry.ipReverse || ipAddress
          const encodedReverse = this.encodeIPAddress(reverseIP)
          return this.delete<any>(`/ip/${encodedIP}/reverse/${encodedReverse}`)
        })
        
        await Promise.all(deletePromises)
        return { message: 'All reverse DNS entries deleted' }
      }
    } catch (error: any) {
      // 404 means the RDNS entry doesn't exist - this is OK for delete operations
      const errorStatus = error.statusCode || error.error || error.code
      const errorMessage = error.message || ''
      
      if (
        errorStatus === 404 || 
        errorStatus === '404' ||
        errorMessage.includes('does not exist') ||
        errorMessage.includes('not found')
      ) {
        // Entry doesn't exist - consider it already deleted
        return { message: 'Reverse DNS entry not found (already deleted or never existed)' }
      }
      
      const enhancedError = new Error(`Failed to delete reverse DNS: ${errorMessage}`) as any
      enhancedError.statusCode = errorStatus
      enhancedError.originalError = error
      throw enhancedError
    }
  }
  
  /**
   * Get virtual machine name for an IP address
   * 
   * @param serviceName - Service name (e.g., "ns123456.ip-1-2-3.eu")
   * @param macAddress - MAC address
   * @param ipAddress - IP address
   * @returns Promise with virtual machine name information
   */
  async getVirtualMachineName(serviceName: string, macAddress: string, ipAddress: string): Promise<any> {
    try {
      const encodedServiceName = encodeURIComponent(serviceName)
      const encodedMacAddress = encodeURIComponent(macAddress)
      const encodedIPAddress = encodeURIComponent(ipAddress)
      
      const result = await this.get<any>(`/dedicated/server/${encodedServiceName}/virtualMac/${encodedMacAddress}/virtualAddress/${encodedIPAddress}`)
      
      return {
        virtualMachineName: result.virtualMachineName || null,
        ...result
      }
    } catch (error: any) {
      // 404 is OK - means no VM name set
      const errorStatus = error.statusCode || error.error || error.code
      if (errorStatus === 404 || errorStatus === '404') {
        return { virtualMachineName: null }
      }
      
      const enhancedError = new Error(`Failed to get virtual machine name: ${error.message}`) as any
      enhancedError.statusCode = errorStatus
      enhancedError.originalError = error
      throw enhancedError
    }
  }
}

/**
 * Create a new OVH client instance from environment variables
 * 
 * Required environment variables:
 * - OVH_ENDPOINT (default: 'ovh-eu')
 * - OVH_APPLICATION_KEY (or OVH_APP_KEY)
 * - OVH_APPLICATION_SECRET (or OVH_APP_SECRET)
 * - OVH_CONSUMER_KEY (optional - not needed when creating credentials)
 * 
 * The OVH client library handles consumer key automatically when creating credentials.
 * Consumer key is only needed for authenticated API calls after credentials are validated.
 * 
 * @see https://github.com/ovh/node-ovh for more information
 */
/**
 * Helper function to check if an error indicates missing consumer key
 */
function isLoginRequiredError(error: any): boolean {
  const errorMessage = error?.message || error?.error || ''
  return (
    errorMessage.includes('You must login first') ||
    errorMessage.includes('must login') ||
    errorMessage.includes('login required') ||
    errorMessage.includes('authentication required') ||
    error?.statusCode === 403 ||
    error?.error === 403
  )
}

export function createOVHClient(): OVHClient {
  const endpoint = (process.env.OVH_ENDPOINT || 'ovh-eu') as OVHEndpoint
  const appKey = process.env.OVH_APPLICATION_KEY || process.env.OVH_APP_KEY
  const appSecret = process.env.OVH_APPLICATION_SECRET || process.env.OVH_APP_SECRET
  const consumerKey = process.env.OVH_CONSUMER_KEY

  if (!appKey || !appSecret) {
    const missing: string[] = []
    if (!appKey) missing.push('OVH_APPLICATION_KEY (or OVH_APP_KEY)')
    if (!appSecret) missing.push('OVH_APPLICATION_SECRET (or OVH_APP_SECRET)')
    
    throw new Error(
      `OVH API credentials are required. Missing: ${missing.join(', ')}`
    )
  }

  // Initialize OVH client exactly as documented
  // var ovh = require('@ovhcloud/node-ovh')({...})
  // Consumer key is optional - library handles it automatically when creating credentials
  const clientConfig: OVHClientConfig = {
    endpoint,
    appKey,
    appSecret
  }
  
  // Only add consumerKey if provided - library handles it automatically when not provided
  if (consumerKey) {
    clientConfig.consumerKey = consumerKey
  }

  return new OVHClient(clientConfig)
}

/**
 * Create OVH client and handle automatic credential creation if needed
 * This function will attempt to create credentials if "You must login first" error occurs
 */
export async function createOVHClientWithAutoCredential(): Promise<OVHClient> {
  const client = createOVHClient()
  
  // Test if credentials are valid by trying to call /me
  try {
    await client.get('/me')
    return client // Credentials are valid
  } catch (error: any) {
    if (isLoginRequiredError(error)) {
      const endpoint = (process.env.OVH_ENDPOINT || 'ovh-eu') as OVHEndpoint
      const appKey = process.env.OVH_APPLICATION_KEY || process.env.OVH_APP_KEY || ''
      const appSecret = process.env.OVH_APPLICATION_SECRET || process.env.OVH_APP_SECRET || ''
      
      try {
        const credential = await createOVHCredential(endpoint, appKey, appSecret)
        
        if (credential.state === 'pendingValidation') {
          const enhancedError = new Error(
            `OVH Consumer Key created but requires validation. ` +
            `Please visit: ${credential.validationUrl} ` +
            `Then set OVH_CONSUMER_KEY=${credential.consumerKey} in your environment variables.`
          ) as any
          enhancedError.credential = credential
          enhancedError.validationUrl = credential.validationUrl
          enhancedError.consumerKey = credential.consumerKey
          throw enhancedError
        }
        
        // Recreate client with new consumer key
        // Note: This requires restart or environment variable update
        throw new Error(
          `Consumer Key created but not yet available. ` +
          `Please set OVH_CONSUMER_KEY=${credential.consumerKey} and restart the server. ` +
          `Validation URL: ${credential.validationUrl}`
        )
      } catch (credError: any) {
        if (credError.credential) {
          throw credError // Re-throw validation error
        }
        throw new Error(
          `Failed to create OVH Consumer Key. Please create one manually at ` +
          `https://${endpoint === 'ovh-eu' ? 'eu' : endpoint === 'ovh-us' ? 'us.ovhcloud' : 'ca'}.api.ovh.com/createToken/ ` +
          `Error: ${credError.message}`
        )
      }
    }
    
    // Other error, re-throw
    throw error
  }
}

/**
 * Create a consumer key for OVH API
 * This is a helper function to generate credentials if you don't have them yet
 * 
 * @param endpoint - OVH endpoint (default: 'ovh-eu')
 * @param appKey - Application Key
 * @param appSecret - Application Secret
 * @param accessRules - Access rules for the consumer key
 * @returns Promise with credential information including validationUrl and consumerKey
 */
export async function createOVHCredential(
  endpoint: OVHEndpoint = 'ovh-eu',
  appKey: string,
  appSecret: string,
  accessRules: Array<{ method: string; path: string }> = [
    { method: 'GET', path: '/me'},
    { method: 'POST', path: '/dedicated/server/*/virtualMac'},
    { method: 'GET', path: '/dedicated/server/*'},
    { method: 'GET', path: '/dedicated/server/*/task'},
    { method: 'GET', path: '/dedicated/server/*/task/*'},
    { method: 'GET', path: '/dedicated/server/*/virtualMac'},
    { method: 'GET', path: '/dedicated/server/*/virtualMac/*'},
    { method: 'GET', path: '/dedicated/server/*/virtualMac/*/virtualAddress'},
    { method: 'DELETE', path: '/dedicated/server/*/virtualMac/*/virtualAddress/*'},
    { method: 'PUT', path: '/dedicated/server/*/virtualMac'},
    { method: 'DELETE', path: '/dedicated/server/*/virtualMac'},
    { method: 'DELETE', path: '/dedicated/server/*/virtualMac/*'},
    { method: 'GET', path: '/ip/*'},
    { method: 'POST', path: '/ip/*'},
    { method: 'DELETE', path: '/ip/*'},
    { method: 'GET', path: '/dedicated/server'}
  ]
): Promise<{
  validationUrl: string
  consumerKey: string
  state: string
}> {
  // Create a temporary client without consumer key to request credentials
  const client = ovh({
    endpoint,
    appKey,
    appSecret
  })

  return new Promise((resolve, reject) => {
    // Use the callback version as documented
    client.request('POST', '/auth/credential', {
      accessRules
    }, (error: any, credential: any) => {
      if (error) {
        reject(error)
      } else {
        resolve(credential)
      }
    })
  })
}
