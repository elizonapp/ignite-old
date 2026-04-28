// Input validation and sanitization utilities
import { SecurityUtils } from './security-utils'

export class ValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

export interface ValidationOptions {
  required?: boolean
  minLength?: number
  maxLength?: number
  min?: number
  max?: number
  pattern?: RegExp
  allowedValues?: any[]
}

export class InputValidator {
  static validateString(value: any, fieldName: string, options: ValidationOptions = {}): string {
    const { required = false, minLength = 0, maxLength = 1000, pattern } = options

    if (value === undefined || value === null) {
      if (required) {
        throw new ValidationError(`${fieldName} is required`)
      }
      return ''
    }

    if (typeof value !== 'string') {
      throw new ValidationError(`${fieldName} must be a string`)
    }

    const trimmed = value.trim()

    if (required && trimmed.length === 0) {
      throw new ValidationError(`${fieldName} cannot be empty`)
    }

    if (trimmed.length < minLength) {
      throw new ValidationError(`${fieldName} must be at least ${minLength} characters`)
    }

    if (trimmed.length > maxLength) {
      throw new ValidationError(`${fieldName} must be at most ${maxLength} characters`)
    }

    if (pattern && !pattern.test(trimmed)) {
      throw new ValidationError(`${fieldName} has invalid format`)
    }

    return trimmed
  }

  static validateNumber(value: any, fieldName: string, options: ValidationOptions = {}): number {
    const { required = false, min, max } = options

    if (value === undefined || value === null) {
      if (required) {
        throw new ValidationError(`${fieldName} is required`)
      }
      return 0
    }

    const num = Number(value)

    if (isNaN(num)) {
      throw new ValidationError(`${fieldName} must be a valid number`)
    }

    if (min !== undefined && num < min) {
      throw new ValidationError(`${fieldName} must be at least ${min}`)
    }

    if (max !== undefined && num > max) {
      throw new ValidationError(`${fieldName} must be at most ${max}`)
    }

    return num
  }

  static validateEmail(value: any, fieldName: string = 'email'): string {
    const email = this.validateString(value, fieldName, { 
      required: true, 
      maxLength: 255,
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    })
    return email.toLowerCase()
  }

  static validateId(value: any, fieldName: string = 'id'): string {
    return this.validateString(value, fieldName, {
      required: true,
      pattern: /^[a-zA-Z0-9_-]+$/,
      minLength: 1,
      maxLength: 100
    });
  }

  static validateEnum(value: any, fieldName: string, allowedValues: any[]): any {
    if (!allowedValues.includes(value)) {
      throw new ValidationError(`${fieldName} must be one of: ${allowedValues.join(', ')}`)
    }
    return value
  }

  static validatePostalCode(value: any, fieldName: string = 'postalCode'): string {
    const postalCode = this.validateString(value, fieldName, { 
      required: true, 
      minLength: 5, 
      maxLength: 5,
      pattern: /^[0-9]{5}$/
    })
    return postalCode
  }

  static validateCity(value: any, fieldName: string = 'city'): string {
    const city = this.validateString(value, fieldName, { 
      required: true, 
      minLength: 2, 
      maxLength: 100,
      pattern: /^[a-zA-ZäöüßÄÖÜ\s-]+$/
    })
    return city
  }

  static validateAddress(value: any, fieldName: string = 'address'): string {
    const address = this.validateString(value, fieldName, { 
      required: true, 
      minLength: 5, 
      maxLength: 200
    })
    return address
  }

  static validateCountry(value: any, fieldName: string = 'country'): string {
    // Nur Deutschland erlaubt
    if (value !== 'Germany' && value !== 'Deutschland' && value !== 'DE') {
      throw new ValidationError(`${fieldName} muss Deutschland sein`)
    }
    return 'Germany'
  }

  static validateVatNumber(value: any, fieldName: string = 'vatNumber'): string {
    if (!value) {
      return ''
    }

    const vatNumber = this.validateString(value, fieldName, { 
      required: false,
      minLength: 11,
      maxLength: 11,
      pattern: /^DE\d{9}$/
    })

    if (vatNumber && !vatNumber.startsWith('DE')) {
      throw new ValidationError(`${fieldName} muss mit "DE" beginnen`)
    }

    if (vatNumber && !/^DE\d{9}$/.test(vatNumber)) {
      throw new ValidationError(`${fieldName} muss mit "DE" beginnen, gefolgt von genau 9 Ziffern (z.B. DE123456789)`)
    }

    return vatNumber
  }

  static validateBillingInfo(billingInfo: any, userAccountType?: string): any {
    if (!billingInfo || typeof billingInfo !== 'object') {
      throw new ValidationError('Rechnungsinformationen sind erforderlich')
    }

    const validated = {
      firstName: this.validateString(billingInfo.firstName, 'firstName', { required: true, minLength: 2, maxLength: 50 }),
      lastName: this.validateString(billingInfo.lastName, 'lastName', { required: true, minLength: 2, maxLength: 50 }),
      company: billingInfo.company ? this.validateString(billingInfo.company, 'company', { maxLength: 100 }) : '',
      address: this.validateAddress(billingInfo.address),
      city: this.validateCity(billingInfo.city),
      postalCode: this.validatePostalCode(billingInfo.postalCode),
      country: this.validateCountry(billingInfo.country),
      vatNumber: this.validateVatNumber(billingInfo.vatNumber)
    }

    // Validierung: Privatkunden dürfen keine Unternehmensadressen erstellen
    if (userAccountType === 'PERSONAL') {
      if (validated.company && validated.company.trim()) {
        throw new ValidationError('Privatkunden können keine Firmenadressen erstellen. Bitte entfernen Sie den Firmennamen.')
      }
      if (validated.vatNumber && validated.vatNumber.trim()) {
        throw new ValidationError('Privatkunden können keine USt-ID angeben. Bitte entfernen Sie die USt-ID.')
      }
    }

    return validated
  }

  static sanitizeHtml(value: string): string {
    // Use SecurityUtils for enhanced sanitization
    return SecurityUtils.sanitizeHtml(value)
  }

  static validateUserId(value: any, currentUserId: string, isAdmin: boolean = false): string {
    const userId = this.validateId(value, 'userId')
    
    // Users can only access their own data unless they're admin
    if (!isAdmin && userId !== currentUserId) {
      throw new ValidationError('Access denied: Cannot access other user\'s data')
    }
    
    return userId
  }
}

// Middleware for input validation
export function validateRequest(
  validationRules: { [key: string]: (value: any) => any }
) {
  return (data: any) => {
    const validated: { [key: string]: any } = {}
    
    for (const [field, validator] of Object.entries(validationRules)) {
      try {
        validated[field] = validator(data[field])
      } catch (error) {
        if (error instanceof ValidationError) {
          throw error
        }
        throw new ValidationError(`Validierung für ${field} fehlgeschlagen: ${error}`)
      }
    }
    
    return validated
  }
}