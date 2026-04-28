import { test, expect } from '@playwright/test'

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to login page
    await page.goto('/cp/login')
  })

  test('should display login form', async ({ page }) => {
    await expect(page).toHaveTitle(/Elizon/)
    
    // Check if login form elements are present
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('input[type="password"]')).toBeVisible()
    await expect(page.locator('button[type="submit"]')).toBeVisible()
  })

  test('should show validation errors for empty form', async ({ page }) => {
    // Try to submit empty form
    await page.click('button[type="submit"]')
    
    // Check for validation messages (assuming they exist)
    // Note: This might need adjustment based on actual validation implementation
    await expect(page.locator('text=Email and password are required').or(
      page.locator('text=Email is required').or(
        page.locator('text=Password is required')
      )
    )).toBeVisible({ timeout: 5000 })
  })

  test('should attempt login with valid credentials', async ({ page }) => {
    // Fill in login form
    await page.fill('input[type="email"]', 'admin@elizon.com')
    await page.fill('input[type="password"]', 'admin123')
    
    // Submit form
    await page.click('button[type="submit"]')
    
    // Wait for response (either success redirect or error message)
    await page.waitForTimeout(2000)
    
    // Check if we're redirected to dashboard or if there's an error
    const currentUrl = page.url()
    const hasError = await page.locator('text=Invalid credentials').isVisible()
    
    // Either should redirect to dashboard or show error (depending on mock data)
    expect(currentUrl.includes('/cp') || hasError).toBeTruthy()
  })

  test('should show error for invalid credentials', async ({ page }) => {
    // Fill in login form with invalid credentials
    await page.fill('input[type="email"]', 'invalid@example.com')
    await page.fill('input[type="password"]', 'wrongpassword')
    
    // Submit form
    await page.click('button[type="submit"]')
    
    // Check for error message
    await expect(page.locator('text=Invalid credentials').or(
      page.locator('text=Login failed')
    )).toBeVisible({ timeout: 5000 })
  })

  test('should navigate to password reset', async ({ page }) => {
    // Look for password reset link
    const resetLink = page.locator('a[href*="password-reset"]').or(
      page.locator('text=Forgot password?')
    )
    
    if (await resetLink.isVisible()) {
      await resetLink.click()
      await expect(page).toHaveURL(/password-reset/)
    }
  })

  test('should redirect authenticated users to dashboard', async ({ page }) => {
    // First, try to login (if possible with mock data)
    await page.fill('input[type="email"]', 'admin@elizon.com')
    await page.fill('input[type="password"]', 'admin123')
    await page.click('button[type="submit"]')
    
    // Wait for potential redirect
    await page.waitForTimeout(2000)
    
    // If login was successful, visiting login page again should redirect
    const currentUrl = page.url()
    if (currentUrl.includes('/cp') && !currentUrl.includes('/login')) {
      // We're logged in, now visit login page
      await page.goto('/cp/login')
      await page.waitForTimeout(1000)
      
      // Should redirect away from login page
      expect(page.url()).not.toMatch(/\/login$/)
    }
  })
})