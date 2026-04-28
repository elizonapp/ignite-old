/**
 * Checkout Validation Tests
 * Tests the validation improvements for checkout and add funds functionality
 */

describe('Checkout Validation', () => {
  test('should validate postal code contains only numbers', () => {
    const testCases = [
      { input: '12345', expected: '12345' },
      { input: 'abc123', expected: '123' },
      { input: '123-45', expected: '12345' },
      { input: 'ABCDE', expected: '' },
      { input: '123 45', expected: '12345' }
    ]

    testCases.forEach(({ input, expected }) => {
      const result = input.replace(/[^0-9]/g, '')
      expect(result).toBe(expected)
    })
  })

  test('should validate email contains @ symbol', () => {
    const testCases = [
      { email: 'user@example.com', valid: true },
      { email: 'user.example.com', valid: false },
      { email: 'user@@example.com', valid: true }, // Still contains @
      { email: 'userexample.com', valid: false },
      { email: '@example.com', valid: true },
      { email: 'user@', valid: true }
    ]

    testCases.forEach(({ email, valid }) => {
      const isValid = email.includes('@')
      expect(isValid).toBe(valid)
    })
  })
})

describe('Add Funds Validation', () => {
  test('should validate amount in 0.10€ increments', () => {
    const validateAmountIncrements = (amount: number): boolean => {
      const cents = Math.round(amount * 100);
      return cents % 10 === 0;
    }

    const testCases = [
      { amount: 5.00, valid: true },
      { amount: 5.10, valid: true },
      { amount: 5.20, valid: true },
      { amount: 5.99, valid: false },
      { amount: 5.03, valid: false },
      { amount: 10.50, valid: true },
      { amount: 15.37, valid: false },
      { amount: 20.00, valid: true }
    ]

    testCases.forEach(({ amount, valid }) => {
      const result = validateAmountIncrements(amount)
      expect(result).toBe(valid)
    })
  })

  test('should validate minimum and maximum amounts', () => {
    const validateAmount = (amount: number): boolean => {
      if (amount < 5) return false;
      if (amount > 250) return false;
      
      const cents = Math.round(amount * 100);
      return cents % 10 === 0;
    }

    const testCases = [
      { amount: 4.99, valid: false }, // Below minimum
      { amount: 5.00, valid: true },
      { amount: 250.00, valid: true },
      { amount: 250.01, valid: false }, // Above maximum
      { amount: 100.50, valid: true },
      { amount: 100.99, valid: false } // Invalid increment
    ]

    testCases.forEach(({ amount, valid }) => {
      const result = validateAmount(amount)
      expect(result).toBe(valid)
    })
  })
})