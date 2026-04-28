#!/usr/bin/env node

/**
 * Database Setup Script
 * Sets up the database for development or production
 */

const { execSync } = require('child_process');

console.log('🚀 Setting up Elizon database...');

// First, update the schema provider to match the DATABASE_URL
console.log('\n🔧 Updating schema provider...');
try {
  execSync('node scripts/update-schema.js', { stdio: 'inherit' });
} catch (error) {
  console.error('❌ Failed to update schema provider:', error.message);
  process.exit(1);
}

// Check database type from DATABASE_URL
const databaseUrl = process.env.DATABASE_URL || 'file:./dev.db';
let dbType = 'sqlite';

if (databaseUrl.startsWith('postgresql://') || databaseUrl.startsWith('postgres://')) {
  dbType = 'postgresql';
} else if (databaseUrl.startsWith('mysql://')) {
  dbType = 'mysql';
}

console.log(`📊 Database type: ${dbType}`);
console.log(`🔗 Database URL: ${databaseUrl.replace(/:[^:]*@/, ':***@')}`);

try {
  console.log('\n🔨 Generating Prisma client...');
  execSync('npx prisma generate', { stdio: 'inherit' });

  if (dbType === 'sqlite') {
    console.log('\n📤 Pushing schema to SQLite database...');
    execSync('npx prisma db push', { stdio: 'inherit' });
  } else {
    console.log('\n📋 Creating migration...');
    execSync('npx prisma migrate dev --name init', { stdio: 'inherit' });
  }

  console.log('\n✅ Database setup completed!');
  console.log('🎉 Your application is now configured to use the real database');

} catch (error) {
  console.error('\n❌ Database setup failed:', error.message);
  console.log('\n🔧 Troubleshooting:');
  console.log('- For PostgreSQL/MySQL: Ensure server is running and accessible');
  console.log('- Check DATABASE_URL format');
  console.log('- Verify database permissions and credentials');
  process.exit(1);
}