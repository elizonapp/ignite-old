/**
 * Input Validation Utilities Tests
 */

import { InputValidator, ValidationError } from '@/lib/validation'

describe('InputValidator', () => {
  describe('validateString', () => {
    test('should validate required string successfully', () => {
      const result = InputValidator.validateString('test', 'field')
      expect(result).toBe('test')
    })

    test('should trim whitespace', () => {
      const result = InputValidator.validateString('  test  ', 'field')
      expect(result).toBe('test')
    })

    test('should throw error for required missing string', () => {
      expect(() => {
        InputValidator.validateString(undefined, 'field', { required: true })
      }).toThrow('field is required')

      expect(() => {
        InputValidator.validateString(null, 'field', { required: true })
      }).toThrow('field is required')

      expect(() => {
        InputValidator.validateString('', 'field', { required: true })
      }).toThrow('field cannot be empty')
    })

    test('should return empty string for non-required missing values', () => {
      expect(InputValidator.validateString(undefined, 'field')).toBe('')
      expect(InputValidator.validateString(null, 'field')).toBe('')
    })

    test('should validate string length constraints', () => {
      expect(() => {
        InputValidator.validateString('ab', 'field', { minLength: 3 })
      }).toThrow('field must be at least 3 characters')

      expect(() => {
        InputValidator.validateString('toolong', 'field', { maxLength: 5 })
      }).toThrow('field must be at most 5 characters')
    })

    test('should validate regex patterns', () => {
      const pattern = /^[a-zA-Z0-9_-]+$/
      
      expect(() => {
        InputValidator.validateString('invalid@chars', 'field', { pattern })
      }).toThrow('field has invalid format')

      expect(InputValidator.validateString('valid_chars-123', 'field', { pattern })).toBe('valid_chars-123')
    })

    test('should throw error for non-string types', () => {
      expect(() => {
        InputValidator.validateString(123, 'field')
      }).toThrow('field must be a string')

      expect(() => {
        InputValidator.validateString({}, 'field')
      }).toThrow('field must be a string')
    })
  })

  describe('validateNumber', () => {
    test('should validate number successfully', () => {
      expect(InputValidator.validateNumber(42, 'field')).toBe(42)
      expect(InputValidator.validateNumber('42', 'field')).toBe(42)
      expect(InputValidator.validateNumber(0, 'field')).toBe(0)
    })

    test('should return 0 for non-required missing values', () => {
      expect(InputValidator.validateNumber(undefined, 'field')).toBe(0)
      expect(InputValidator.validateNumber(null, 'field')).toBe(0)
    })

    test('should throw error for required missing number', () => {
      expect(() => {
        InputValidator.validateNumber(undefined, 'field', { required: true })
      }).toThrow('field is required')

      expect(() => {
        InputValidator.validateNumber(null, 'field', { required: true })
      }).toThrow('field is required')
    })

    test('should validate number range constraints', () => {
      expect(() => {
        InputValidator.validateNumber(5, 'field', { min: 10 })
      }).toThrow('field must be at least 10')

      expect(() => {
        InputValidator.validateNumber(15, 'field', { max: 10 })
      }).toThrow('field must be at most 10')

      expect(InputValidator.validateNumber(8, 'field', { min: 5, max: 10 })).toBe(8)
    })

    test('should throw error for invalid numbers', () => {
      expect(() => {
        InputValidator.validateNumber('not-a-number', 'field')
      }).toThrow('field must be a valid number')

      // Empty string converts to 0, so it doesn't throw
      expect(InputValidator.validateNumber('', 'field')).toBe(0)
    })
  })

  describe('validateEmail', () => {
    test('should validate valid email addresses', () => {
      expect(InputValidator.validateEmail('user@example.com')).toBe('user@example.com')
      expect(InputValidator.validateEmail('test.email+tag@domain.co.uk')).toBe('test.email+tag@domain.co.uk')
    })

    test('should convert email to lowercase', () => {
      expect(InputValidator.validateEmail('USER@EXAMPLE.COM')).toBe('user@example.com')
    })

    test('should throw error for invalid email formats', () => {
      expect(() => {
        InputValidator.validateEmail('invalid-email')
      }).toThrow('email has invalid format')

      expect(() => {
        InputValidator.validateEmail('@example.com')
      }).toThrow('email has invalid format')

      expect(() => {
        InputValidator.validateEmail('user@')
      }).toThrow('email has invalid format')
    })

    test('should throw error for missing email', () => {
      expect(() => {
        InputValidator.validateEmail('')
      }).toThrow('email cannot be empty')
    })
  })

  describe('validateId', () => {
    test('should validate valid IDs', () => {
      expect(InputValidator.validateId('abc123')).toBe('abc123')
      expect(InputValidator.validateId('valid_id-123')).toBe('valid_id-123')
    })

    test('should throw error for invalid ID formats', () => {
      expect(() => {
        InputValidator.validateId('invalid@id')
      }).toThrow('id has invalid format')

      expect(() => {
        InputValidator.validateId('')
      }).toThrow('id cannot be empty')
    })

    test('should validate ID length constraints', () => {
      const longId = 'a'.repeat(101)
      expect(() => {
        InputValidator.validateId(longId)
      }).toThrow('id must be at most 100 characters')
    })
  })

  describe('validateEnum', () => {
    test('should validate allowed enum values', () => {
      const allowedValues = ['VPS', 'DEDICATED', 'ADDON']
      
      expect(InputValidator.validateEnum('VPS', 'type', allowedValues)).toBe('VPS')
      expect(InputValidator.validateEnum('DEDICATED', 'type', allowedValues)).toBe('DEDICATED')
    })

    test('should throw error for invalid enum values', () => {
      const allowedValues = ['VPS', 'DEDICATED', 'ADDON']
      
      expect(() => {
        InputValidator.validateEnum('INVALID', 'type', allowedValues)
      }).toThrow('type must be one of: VPS, DEDICATED, ADDON')
    })
  })

  describe('sanitizeHtml', () => {
    test('should remove script tags', () => {
      const input = '<div>Safe content</div><script>alert("xss")</script>'
      const result = InputValidator.sanitizeHtml(input)
      expect(result).toBe('<div>Safe content</div>')
    })

    test('should remove dangerous attributes', () => {
      const input = '<div onclick="alert(1)">Content</div>'
      const result = InputValidator.sanitizeHtml(input)
      expect(result).toBe('<div >Content</div>')
      expect(result).not.toContain('onclick')
    })

    test('should remove javascript: protocols', () => {
      const input = '<a href="javascript:alert(1)">Link</a>'
      const result = InputValidator.sanitizeHtml(input)
      expect(result).toBe('<a href="alert(1)">Link</a>')
      expect(result).not.toContain('javascript:')
    })

    test('should preserve safe HTML', () => {
      const input = '<div class="safe"><p>Safe content</p></div>'
      const result = InputValidator.sanitizeHtml(input)
      expect(result).toBe('<div class="safe"><p>Safe content</p></div>')
    })
  })

  describe('validateUserId', () => {
    test('should allow user to access own data', () => {
      const userId = 'user123'
      expect(InputValidator.validateUserId(userId, userId)).toBe(userId)
    })

    test('should allow admin to access any user data', () => {
      const userId = 'user123'
      const adminUserId = 'admin456'
      expect(InputValidator.validateUserId(userId, adminUserId, true)).toBe(userId)
    })

    test('should deny non-admin access to other user data', () => {
      expect(() => {
        InputValidator.validateUserId('user123', 'user456', false)
      }).toThrow('Access denied: Cannot access other user\'s data')
    })
  })
})

describe('ValidationError', () => {
  test('should create validation error with message', () => {
    const error = new ValidationError('Test validation error')
    expect(error.message).toBe('Test validation error')
    expect(error.name).toBe('ValidationError')
    expect(error instanceof Error).toBe(true)
  })
})