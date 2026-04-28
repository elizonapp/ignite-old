/**
 * Security utilities for input validation and sanitization
 * This module provides comprehensive security functions to prevent common vulnerabilities
 */

export class SecurityUtils {
  /**
   * Sanitize HTML content to prevent XSS attacks
   */
  static sanitizeHtml(input: string): string {
    if (typeof input !== 'string') return ''
    
    return input
      .replace(/<script[^>]*>.*?<\/script>/gi, '')
      .replace(/<script[^>]*>/gi, '')
      .replace(/<\/script>/gi, '')
      .replace(/on\w+="[^"]*"/gi, '')
      .replace(/on\w+='[^']*'/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/vbscript:/gi, '')
      .replace(/data:/gi, '')
      .replace(/<iframe[^>]*>.*?<\/iframe>/gi, '')
      .replace(/<object[^>]*>.*?<\/object>/gi, '')
      .replace(/<embed[^>]*>.*?<\/embed>/gi, '')
      .replace(/<link[^>]*>/gi, '')
      .replace(/<meta[^>]*>/gi, '')
      .replace(/<style[^>]*>.*?<\/style>/gi, '')
      .trim();
  }

  /**
   * Sanitize SQL input to prevent injection attacks
   */
  static sanitizeSql(input: string): string {
    if (typeof input !== 'string') return ''
    
    return input
      .replace(/['"\\]/g, '') // Remove quotes and backslashes
      .replace(/--/g, '') // Remove SQL comments
      .replace(/\/\*.*?\*\//g, '') // Remove block comments
      .replace(/;/g, '') // Remove semicolons
      .replace(/union/gi, '') // Remove UNION keywords
      .replace(/select/gi, '') // Remove SELECT keywords
      .replace(/insert/gi, '') // Remove INSERT keywords
      .replace(/update/gi, '') // Remove UPDATE keywords
      .replace(/delete/gi, '') // Remove DELETE keywords
      .replace(/drop/gi, '') // Remove DROP keywords
      .replace(/create/gi, '') // Remove CREATE keywords
      .replace(/alter/gi, '') // Remove ALTER keywords
      .replace(/exec/gi, '') // Remove EXEC keywords
      .replace(/execute/gi, '') // Remove EXECUTE keywords
      .trim();
  }

  /**
   * Validate and sanitize filename to prevent path traversal
   */
  static sanitizeFilename(filename: string): string {
    if (typeof filename !== 'string') return 'invalid'
    
    return filename
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '') // Remove illegal characters
      .replace(/\.\./g, '') // Remove path traversal attempts
      .replace(/^\.+/, '') // Remove leading dots
      .replace(/\.+$/, '') // Remove trailing dots
      .substring(0, 255) // Limit length
      .trim() || 'unnamed';
  }

  /**
   * Validate email format
   */
  static isValidEmail(email: string): boolean {
    if (typeof email !== 'string') return false
    
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
    return emailRegex.test(email) && email.length <= 254
  }

  /**
   * Validate password strength
   */
  static isValidPassword(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = []
    
    if (typeof password !== 'string') {
      errors.push('Passwort muss eine Zeichenkette sein')
      return { valid: false, errors }
    }
    
    if (password.length < 8) {
      errors.push('Passwort muss mindestens 8 Zeichen lang sein')
    }
    
    if (password.length > 128) {
      errors.push('Passwort muss weniger als 128 Zeichen haben')
    }
    
    if (!/[a-z]/.test(password)) {
      errors.push('Passwort muss mindestens einen Kleinbuchstaben enthalten')
    }
    
    if (!/[A-Z]/.test(password)) {
      errors.push('Passwort muss mindestens einen Großbuchstaben enthalten')
    }
    
    if (!/[0-9]/.test(password)) {
      errors.push('Passwort muss mindestens eine Zahl enthalten')
    }
    
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('Passwort muss mindestens ein Sonderzeichen enthalten')
    }
    
    return { valid: errors.length === 0, errors }
  }

  /**
   * Validate UUID format
   */
  static isValidUUID(uuid: string): boolean {
    if (typeof uuid !== 'string') return false
    
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    return uuidRegex.test(uuid)
  }

  /**
   * Validate and sanitize JSON input
   */
  static sanitizeJson(input: any): any {
    if (typeof input === 'string') {
      try {
        const parsed = JSON.parse(input)
        return this.sanitizeJson(parsed)
      } catch {
        return null
      }
    }
    
    if (Array.isArray(input)) {
      return input.map(item => this.sanitizeJson(item)).filter(item => item !== null)
    }
    
    if (typeof input === 'object' && input !== null) {
      const sanitized: any = {}
      for (const [key, value] of Object.entries(input)) {
        if (typeof key === 'string' && key.length <= 100) {
          const sanitizedValue = this.sanitizeJson(value)
          if (sanitizedValue !== null) {
            sanitized[key] = sanitizedValue
          }
        }
      }
      return sanitized
    }
    
    if (typeof input === 'string') {
      return this.sanitizeHtml(input)
    }
    
    if (typeof input === 'number' && isFinite(input)) {
      return input
    }
    
    if (typeof input === 'boolean') {
      return input
    }
    
    return null
  }

  /**
   * Rate limiting helper
   */
  static generateRateLimitKey(identifier: string, endpoint: string): string {
    return `rate_limit:${identifier}:${endpoint}`
  }

  /**
   * Generate secure random string
   */
  static generateSecureToken(length: number = 32): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    let result = ''
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return result
  }

  /**
   * Validate file type based on MIME type and extension
   */
  static isValidFileType(filename: string, mimeType: string, allowedTypes: string[]): boolean {
    const extension = filename.toLowerCase().split('.').pop()
    
    // Check MIME type
    if (!allowedTypes.includes(mimeType)) {
      return false
    }
    
    // Check extension matches MIME type
    const mimeToExt: Record<string, string[]> = {
      'image/jpeg': ['jpg', 'jpeg'],
      'image/png': ['png'],
      'image/gif': ['gif'],
      'image/webp': ['webp'],
      'application/pdf': ['pdf'],
      'text/plain': ['txt'],
      'application/zip': ['zip'],
      'application/x-zip-compressed': ['zip'],
      'application/vnd.rar': ['rar'],
      'application/msword': ['doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
      'application/vnd.ms-excel': ['xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['xlsx']
    }
    
    const expectedExtensions = mimeToExt[mimeType]
    if (expectedExtensions && !expectedExtensions.includes(extension || '')) {
      return false
    }
    
    return true
  }

  /**
   * Check for potential SQL injection patterns
   */
  static containsSqlInjection(input: string): boolean {
    if (typeof input !== 'string') return false
    
    const sqlPatterns = [
      /union\s+select/gi,
      /select\s+.*\s+from/gi,
      /insert\s+into/gi,
      /update\s+.*\s+set/gi,
      /delete\s+from/gi,
      /drop\s+table/gi,
      /create\s+table/gi,
      /alter\s+table/gi,
      /exec\s*\(/gi,
      /execute\s*\(/gi,
      /sp_/gi,
      /xp_/gi,
      /--/,
      /\/\*.*?\*\//,
      /'.*or.*'.*=/gi,
      /".*or.*".*=/gi,
      /or\s+1\s*=\s*1/gi,
      /and\s+1\s*=\s*1/gi
    ]
    
    return sqlPatterns.some(pattern => pattern.test(input))
  }

  /**
   * Check for potential XSS patterns
   */
  static containsXss(input: string): boolean {
    if (typeof input !== 'string') return false
    
    const xssPatterns = [
      /<script[^>]*>.*?<\/script>/gi,
      /<script[^>]*>/gi,
      /javascript:/gi,
      /vbscript:/gi,
      /onload\s*=/gi,
      /onerror\s*=/gi,
      /onclick\s*=/gi,
      /onmouseover\s*=/gi,
      /<iframe[^>]*>/gi,
      /<object[^>]*>/gi,
      /<embed[^>]*>/gi,
      /<link[^>]*>/gi,
      /<meta[^>]*>/gi,
      /<style[^>]*>/gi,
      /expression\s*\(/gi,
      /url\s*\(/gi,
      /@import/gi
    ]
    
    return xssPatterns.some(pattern => pattern.test(input))
  }
}
