import { useEffect, useState, useCallback } from 'react'

/**
 * Hook to manage CSRF tokens for secure form submissions
 * Gets the CSRF token from cookies and provides utilities for API calls
 */
export function useCSRF() {
  const [csrfToken, setCsrfToken] = useState<string | null>(null)

  // Get CSRF token from cookie
  const getCSRFToken = useCallback(() => {
    const cookies = document.cookie.split(';')
    for (const cookie of cookies) {
      const [name, value] = cookie.trim().split('=')
      if (name === 'csrf-token') {
        return decodeURIComponent(value)
      }
    }
    return null
  }, [])

  // Refresh CSRF token by triggering a page reload or making a GET request
  const refreshCSRFToken = useCallback(async () => {
    try {
      // Make a simple GET request to refresh the CSRF token
      await fetch(window.location.pathname, { method: 'GET' })
      const newToken = getCSRFToken()
      setCsrfToken(newToken)
      return newToken
    } catch (error) {
      console.warn('Fehler beim Aktualisieren des CSRF-Tokens:', error)
      return null
    }
  }, [getCSRFToken])

  useEffect(() => {
    setCsrfToken(getCSRFToken())
  }, [getCSRFToken])

  /**
   * Get headers object with CSRF token for API requests
   */
  const getCSRFHeaders = (): Record<string, string> => {
    if (!csrfToken) {
      console.warn('CSRF-Token nicht verfügbar')
      return {
        'Content-Type': 'application/json'
      }
    }
    
    return {
      'x-csrf-token': csrfToken,
      'Content-Type': 'application/json'
    }
  }

  /**
   * Make a secure API request with CSRF token
   */
  const secureRequest = async (url: string, options: RequestInit = {}) => {
    // Always get the current token, don't use the closure value
    const currentToken = getCSRFToken()
    const csrfHeaders = {
      'x-csrf-token': currentToken || '',
      'Content-Type': 'application/json'
    }
    const headers = {
      ...csrfHeaders,
      ...options.headers
    }

    console.log('Sichere Anfrage wird gestellt:', { url, method: options.method, token: currentToken })

    const response = await fetch(url, {
      ...options,
      headers
    })

    console.log('Antwort erhalten:', { url, status: response.status, ok: response.ok })

    // If this was a state-changing request (POST/PUT/DELETE), the middleware
    // automatically refreshes the CSRF token in the response cookie
    if (options.method && ['POST', 'PUT', 'DELETE'].includes(options.method.toUpperCase())) {
      // Wait for the cookie to be set by the browser
      await new Promise(resolve => setTimeout(resolve, 100))
      
      // Try to get the new token from the cookie
      const newToken = getCSRFToken()
      if (newToken && newToken !== currentToken) {
        setCsrfToken(newToken)
        console.log('CSRF-Token aktualisiert:', { old: currentToken, new: newToken })
      } else {
        console.warn('CSRF-Token nach Anfrage nicht aktualisiert:', { url, method: options.method })
      }
    }

    return response
  }

  return {
    csrfToken,
    getCSRFHeaders,
    secureRequest,
    refreshCSRFToken
  }
}