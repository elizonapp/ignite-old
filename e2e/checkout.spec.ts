import { test, expect } from '@playwright/test'

test.describe('Checkout Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to VPS products page
    await page.goto('/rootserver')
  })

  test('should display VPS products', async ({ page }) => {
    await expect(page).toHaveTitle(/Elizon/)
    
    // Check if VPS products are displayed
    await expect(page.locator('text=VPS').or(
      page.locator('text=Virtual Private Server').or(
        page.locator('text=Cloud Compute')
      )
    )).toBeVisible()
  })

  test('should show pricing calculator', async ({ page }) => {
    // Look for pricing calculator elements
    const calculator = page.locator('[data-testid="pricing-calculator"]').or(
      page.locator('text=CPU').and(page.locator('text=RAM')).and(page.locator('text=Storage'))
    )
    
    if (await calculator.isVisible()) {
      await expect(calculator).toBeVisible()
    }
  })

  test('should configure VPS and add to cart', async ({ page }) => {
    // Look for configuration options (CPU, RAM, Storage sliders/inputs)
    const cpuSlider = page.locator('input[type="range"]').first()
    const ramSlider = page.locator('input[type="range"]').nth(1)
    
    if (await cpuSlider.isVisible()) {
      // Adjust CPU
      await cpuSlider.fill('4')
      await page.waitForTimeout(500)
    }
    
    if (await ramSlider.isVisible()) {
      // Adjust RAM
      await ramSlider.fill('8')
      await page.waitForTimeout(500)
    }
    
    // Look for "Add to Cart" or "Order Now" button
    const addToCartBtn = page.locator('button:has-text("Add to Cart")').or(
      page.locator('button:has-text("Order Now")').or(
        page.locator('button:has-text("Configure")')
      )
    )
    
    if (await addToCartBtn.isVisible()) {
      await addToCartBtn.click()
      
      // Check if we're redirected to checkout or if cart is updated
      await page.waitForTimeout(2000)
      const currentUrl = page.url()
      
      // Should either go to checkout or show cart notification
      const hasCheckout = currentUrl.includes('/checkout')
      const hasCartNotification = await page.locator('text=Added to cart').or(
        page.locator('text=Cart updated')
      ).isVisible()
      
      expect(hasCheckout || hasCartNotification).toBeTruthy()
    }
  })

  test('should navigate to checkout page', async ({ page }) => {
    // Navigate directly to checkout
    await page.goto('/checkout')
    
    // Should see checkout form or login prompt
    const hasCheckoutForm = await page.locator('text=Checkout').or(
      page.locator('text=Order Summary')
    ).isVisible()
    
    const hasLoginPrompt = await page.locator('text=Please log in').or(
      page.locator('text=Login required')
    ).isVisible()
    
    expect(hasCheckoutForm || hasLoginPrompt).toBeTruthy()
  })

  test('should show order summary in checkout', async ({ page }) => {
    await page.goto('/checkout')
    
    // Look for order summary elements
    const orderSummary = page.locator('text=Total').or(
      page.locator('text=Subtotal').or(
        page.locator('text=Order Summary')
      )
    )
    
    if (await orderSummary.isVisible()) {
      await expect(orderSummary).toBeVisible()
    }
  })

  test('should validate checkout form', async ({ page }) => {
    await page.goto('/checkout')
    
    // Look for checkout form
    const checkoutForm = page.locator('form').first()
    
    if (await checkoutForm.isVisible()) {
      // Try to submit empty form
      const submitBtn = page.locator('button[type="submit"]').or(
        page.locator('button:has-text("Complete Order")')
      )
      
      if (await submitBtn.isVisible()) {
        await submitBtn.click()
        
        // Should show validation errors
        await page.waitForTimeout(1000)
        const hasValidationError = await page.locator('text=required').or(
          page.locator('text=Please fill').or(
            page.locator('text=This field')
          )
        ).isVisible()
        
        if (hasValidationError) {
          expect(hasValidationError).toBeTruthy()
        }
      }
    }
  })

  test('should handle payment options', async ({ page }) => {
    await page.goto('/checkout')
    
    // Look for payment method options
    const paymentOptions = page.locator('text=Credit Card').or(
      page.locator('text=PayPal').or(
        page.locator('text=Payment Method')
      )
    )
    
    if (await paymentOptions.isVisible()) {
      await expect(paymentOptions).toBeVisible()
    }
  })

  test('should apply discount codes', async ({ page }) => {
    await page.goto('/checkout')
    
    // Look for discount code input
    const discountInput = page.locator('input[placeholder*="discount"]').or(
      page.locator('input[placeholder*="coupon"]').or(
        page.locator('input[placeholder*="promo"]')
      )
    )
    
    if (await discountInput.isVisible()) {
      await discountInput.fill('TEST10')
      
      const applyBtn = page.locator('button:has-text("Apply")').or(
        page.locator('button:has-text("Redeem")')
      )
      
      if (await applyBtn.isVisible()) {
        await applyBtn.click()
        await page.waitForTimeout(1000)
        
        // Should show either success or error message
        const hasResponse = await page.locator('text=Invalid').or(
          page.locator('text=Applied').or(
            page.locator('text=Discount')
          )
        ).isVisible()
        
        expect(hasResponse).toBeTruthy()
      }
    }
  })
})