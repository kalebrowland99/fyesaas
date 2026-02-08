import { test, expect } from '@playwright/test'

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the homepage
    await page.goto('/')
  })

  test('should display login page for unauthenticated users', async ({ page }) => {
    // Check if redirected to login or if login button is visible
    await expect(page).toHaveURL(/\/(login|$)/)
    
    // Look for login-related elements
    const loginButton = page.locator('text=Login').or(page.locator('text=Sign In'))
    const emailInput = page.locator('input[type="email"]')
    
    // At least one of these should be visible
    const isLoginVisible = await loginButton.isVisible().catch(() => false)
    const isEmailVisible = await emailInput.isVisible().catch(() => false)
    
    expect(isLoginVisible || isEmailVisible).toBeTruthy()
  })

  test('should navigate to signup page', async ({ page }) => {
    // Try to find and click signup link
    const signupLink = page.locator('text=Sign Up').or(page.locator('text=Create Account'))
    
    if (await signupLink.isVisible()) {
      await signupLink.click()
      await expect(page).toHaveURL(/signup/)
    } else {
      // Navigate directly to signup page
      await page.goto('/signup')
    }
    
    // Check for signup form elements
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('input[type="password"]')).toBeVisible()
  })

  test('should show validation errors for invalid login', async ({ page }) => {
    // Navigate to login page if not already there
    await page.goto('/login')
    
    // Try to submit empty form
    const submitButton = page.locator('button[type="submit"]').or(page.locator('text=Login'))
    await submitButton.click()
    
    // Check for validation errors (this will depend on your validation implementation)
    const errorMessage = page.locator('text=required').or(page.locator('[role="alert"]'))
    await expect(errorMessage.first()).toBeVisible({ timeout: 5000 })
  })

  test('should handle password reset flow', async ({ page }) => {
    // Navigate to login page
    await page.goto('/login')
    
    // Look for forgot password link
    const forgotPasswordLink = page.locator('text=Forgot Password').or(page.locator('text=Reset Password'))
    
    if (await forgotPasswordLink.isVisible()) {
      await forgotPasswordLink.click()
      
      // Check if redirected to reset password page
      await expect(page).toHaveURL(/forgot-password|reset-password/)
      
      // Check for email input
      await expect(page.locator('input[type="email"]')).toBeVisible()
    } else {
      // Navigate directly to forgot password page
      await page.goto('/forgot-password')
    }
  })

  test('should display landing page elements', async ({ page }) => {
    // Check for key landing page elements
    await expect(page.locator('text=GummyBook')).toBeVisible()
    
    // Check for navigation elements
    const navItems = ['Features', 'Pricing', 'About', 'Contact']
    for (const item of navItems) {
      const navItem = page.locator(`text=${item}`)
      if (await navItem.isVisible()) {
        console.log(`✓ Found nav item: ${item}`)
      }
    }
  })
})

test.describe('Protected Routes', () => {
  test('should redirect unauthenticated users from dashboard', async ({ page }) => {
    // Try to access dashboard directly
    await page.goto('/dashboard')
    
    // Should be redirected to login
    await expect(page).toHaveURL(/login/)
  })

  test('should redirect unauthenticated users from client pages', async ({ page }) => {
    // Try to access clients page directly
    await page.goto('/clients')
    
    // Should be redirected to login
    await expect(page).toHaveURL(/login/)
  })
}) 