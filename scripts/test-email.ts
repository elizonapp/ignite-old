/**
 * Manual Email Service Test Script
 * 
 * This script can be used to test the email service functionality.
 * Before running, ensure your .env.local file has valid SMTP configuration:
 * 
 * SMTP_HOST=your-smtp-host
 * SMTP_PORT=587
 * SMTP_SECURE=false
 * SMTP_USER=your-email@domain.com
 * SMTP_PASS=your-password
 * EMAIL_FROM=noreply@yourdomain.com
 * EMAIL_FROM_NAME="Your Company Name"
 * 
 * Run with: npx tsx scripts/test-email.ts
 */

import { emailService } from '../lib/email'

async function testEmailService() {
  console.log('🧪 Testing Email Service...\n')

  // Test 1: Configuration validation
  console.log('1. Testing configuration validation...')
  try {
    // This will validate SMTP configuration
    await emailService.sendEmail({
      to: 'test@example.com',
      subject: 'Test Email',
      text: 'This is a test email'
    })
    console.log('✅ SMTP configuration is valid and email sent successfully')
  } catch (error) {
    if (error instanceof Error && error.message.includes('SMTP configuration is incomplete')) {
      console.log('⚠️  SMTP configuration is incomplete. Please configure your .env.local file.')
      console.log('   Required variables: SMTP_HOST, SMTP_USER, SMTP_PASS, EMAIL_FROM')
      return
    } else {
      console.log('❌ Email sending failed:', error)
      return
    }
  }

  // Test 2: Password reset email
  console.log('\n2. Testing password reset email...')
  try {
    await emailService.sendPasswordResetEmail({
      email: 'user@example.com',
      resetLink: 'https://yourapp.com/reset?token=test123',
      userName: 'John Doe'
    })
    console.log('✅ Password reset email template sent successfully')
  } catch (error) {
    console.log('❌ Password reset email failed:', error)
  }

  // Test 3: Invoice email
  console.log('\n3. Testing invoice email...')
  try {
    await emailService.sendInvoiceEmail({
      email: 'customer@example.com',
      invoiceNumber: 'INV-2024-001',
      amount: 29.99,
      dueDate: '2024-02-15',
      userName: 'Jane Smith'
    })
    console.log('✅ Invoice email template sent successfully')
  } catch (error) {
    console.log('❌ Invoice email failed:', error)
  }

  console.log('\n🎉 Email service tests completed!')
}

// Run the test
testEmailService().catch(console.error)