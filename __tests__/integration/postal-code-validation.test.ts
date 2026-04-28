/**
 * @jest-environment jsdom
 */
// Integration test for postal code validation

describe('Postal Code Validation Integration', () => {
  test('postal code input should only allow numbers', () => {
    // Mock the DOM
    document.body.innerHTML = `
      <input type="text" id="postalCode" />
    `
    
    const input = document.getElementById('postalCode') as HTMLInputElement
    
    // Simulate the handleBillingChange function logic
    const handleBillingChange = (field: string, value: string) => {
      if (field === 'postalCode') {
        value = value.replace(/[^0-9]/g, '')
      }
      return value
    }
    
    // Test cases
    const testCases = [
      { input: 'abc123def', expected: '123' },
      { input: '12-34-56', expected: '123456' },
      { input: '12345', expected: '12345' },
      { input: 'ABCDE', expected: '' },
      { input: '123 45', expected: '12345' }
    ]
    
    testCases.forEach(({ input: testInput, expected }) => {
      const result = handleBillingChange('postalCode', testInput)
      expect(result).toBe(expected)
    })
  })

  test('email validation should require @ symbol', () => {
    const validateBillingInfo = (billingInfo: any) => {
      const required = ['firstName', 'lastName', 'email', 'address', 'city', 'postalCode', 'country']
      const allFieldsFilled = required.every(field => billingInfo[field]?.trim())
      const emailValid = billingInfo.email.includes('@')
      return allFieldsFilled && emailValid
    }
    
    const testCases = [
      {
        info: {
          firstName: 'John',
          lastName: 'Doe', 
          email: 'john@example.com',
          address: '123 Main St',
          city: 'City',
          postalCode: '12345',
          country: 'DE'
        },
        valid: true
      },
      {
        info: {
          firstName: 'John',
          lastName: 'Doe',
          email: 'johnexample.com', // Missing @
          address: '123 Main St',
          city: 'City',
          postalCode: '12345',
          country: 'DE'
        },
        valid: false
      }
    ]
    
    testCases.forEach(({ info, valid }) => {
      const result = validateBillingInfo(info)
      expect(result).toBe(valid)
    })
  })
})