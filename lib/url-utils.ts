/**
 * URL utility functions for payment providers and redirects
 */

/**
 * Get the base URL for the application
 * This function handles different environments and port configurations
 */
export function getBaseUrl(): string {
  // In production, use the environment variable
  if (process.env.NODE_ENV === 'production') {
    return process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'https://elizon.app'
  }
  
  // In development, check if we have a specific URL set
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL
  }
  
  if (process.env.NEXTAUTH_URL) {
    return process.env.NEXTAUTH_URL
  }
  
  // Fallback to localhost with default port
  return 'http://localhost:3000'
}

/**
 * Get the base URL with proper port detection for development
 * This is more robust for local development where ports might change
 */
export function getBaseUrlWithPort(request?: Request): string {
  // In production, always use the environment variable
  if (process.env.NODE_ENV === 'production') {
    return getBaseUrl()
  }
  
  // In development, try to detect the actual port from the request
  if (request) {
    const host = request.headers.get('host')
    if (host) {
      return `http://${host}`
    }
  }
  
  // Fallback to the standard base URL
  return getBaseUrl()
}

/**
 * Construct a full URL for redirects and webhooks
 * For webhooks, always use a publicly accessible URL
 */
export function buildUrl(path: string, request?: Request, isWebhook: boolean = false): string | null {
  let baseUrl: string | null
  
  if (isWebhook) {
    // For webhooks, we need a publicly accessible URL
    baseUrl = getWebhookBaseUrl()
  } else {
    // For redirects, we can use localhost in development
    baseUrl = getBaseUrlWithPort(request)
  }
  
  // If baseUrl is null (e.g., webhooks in development), return null
  if (!baseUrl) {
    return null
  }
  
  // Ensure path starts with /
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${baseUrl}${normalizedPath}`
}

/**
 * Get the base URL for webhooks (must be publicly accessible)
 */
export function getWebhookBaseUrl(): string | null {
  // In production, use the environment variable
  if (process.env.NODE_ENV === 'production') {
    return process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'https://elizon.app'
  }
  
  // In development, check for a public URL override
  if (process.env.WEBHOOK_BASE_URL) {
    return process.env.WEBHOOK_BASE_URL
  }
  
  // For development, webhooks are not accessible from external services
  // Return null to indicate webhooks should be skipped
  return null
}
