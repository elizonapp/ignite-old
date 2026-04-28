#!/usr/bin/env node

/**
 * Database Migration Script
 * Migrates database schema and seeds initial data
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔄 Starting database migration...');

// First, update the schema provider to match the DATABASE_URL
console.log('\n🔧 Updating schema provider...');
try {
  const { execSync } = require('child_process');
  execSync('node scripts/update-schema.js', { stdio: 'inherit' });
} catch (error) {
  console.error('❌ Failed to update schema provider:', error.message);
  process.exit(1);
}

// Check if DATABASE_URL is set
if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL must be set');
  console.log('Example: DATABASE_URL="postgresql://user:password@localhost:5432/elizon"');
  process.exit(1);
}

console.log('📋 Database migration steps:');
console.log('1. Generate Prisma client');
console.log('2. Push schema to database');
console.log('3. Seed database with initial data');

try {
  // Step 1: Generate Prisma client
  console.log('\n🔨 Generating Prisma client...');
  execSync('npx prisma generate', { stdio: 'inherit' });

  // Step 2: Push schema to database
  console.log('\n📤 Pushing schema to database...');
  execSync('npx prisma db push', { stdio: 'inherit' });

  // Step 3: Seed database (optional)
  console.log('\n🌱 Seeding database...');
  try {
    execSync('npx prisma db seed', { stdio: 'inherit' });
  } catch (error) {
    console.log('ℹ️  No seed script found. You can add one in package.json:');
    console.log('  "prisma": { "seed": "node prisma/seed.js" }');
  }

  console.log('\n✅ Database migration completed successfully!');
  console.log('💡 Your application is now using the real database');

} catch (error) {
  console.error('\n❌ Migration failed:', error.message);
  console.log('\n🔧 Troubleshooting:');
  console.log('- Ensure your database server is running');
  console.log('- Check DATABASE_URL format is correct');
  console.log('- Verify database permissions');
  process.exit(1);
}