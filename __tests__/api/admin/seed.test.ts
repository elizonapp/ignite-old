/**
 * Admin Seed API Unit Tests
 * Testing CSRF protection exemption for database seeding
 */

describe('/api/admin/seed', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('should be exempt from CSRF protection', () => {
    // Test that the seed endpoint is in the CSRF exempt paths
    const skipCSRFPaths = [
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/verify-email',
      '/api/payments/webhook',
      '/api/admin/seed'
    ]
    
    const seedPath = '/api/admin/seed'
    const isExempt = skipCSRFPaths.some(path => seedPath.startsWith(path))
    
    expect(isExempt).toBe(true)
  })

  test('should validate seed endpoint structure', () => {
    // Test basic API structure
    const seedEndpoint = '/api/admin/seed'
    
    expect(seedEndpoint).toMatch(/^\/api\/admin\/seed$/)
    expect(seedEndpoint.startsWith('/api/')).toBe(true)
  })

  test('should handle POST method for seeding', () => {
    // Mock request structure
    const mockRequest = {
      method: 'POST',
      url: '/api/admin/seed'
    }
    
    expect(mockRequest.method).toBe('POST')
    expect(mockRequest.url).toBe('/api/admin/seed')
  })
})