#!/usr/bin/env node

/**
 * Seed Settings Script
 * Seeds the database with default settings configuration
 */

const { execSync } = require('child_process')

console.log('🌱 Starting settings seeding...')

try {
  // Run the settings seeding script
  execSync('node scripts/seed-settings.js', { stdio: 'inherit' })
  
  console.log('✅ Settings seeding completed successfully!')
  
} catch (error) {
  console.error('❌ Settings seeding failed:', error.message)
  console.log('\n🔧 Troubleshooting:')
  console.log('- Ensure your database is accessible')
  console.log('- Check that Prisma client is generated')
  console.log('- Verify DATABASE_URL is set correctly')
  process.exit(1)
}