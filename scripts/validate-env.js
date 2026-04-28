#!/usr/bin/env node

/**
 * Environment Configuration Validator
 * Checks that all required environment variables are properly set
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Validating Elizon environment configuration...\n');

// Required environment variables
const REQUIRED_VARS = {
  development: [
    'NODE_ENV',
    'JWT_SECRET',
    'NEXT_PUBLIC_APP_URL'
  ],
  production: [
    'NODE_ENV',
    'JWT_SECRET',
    'NEXT_PUBLIC_APP_URL',
    'DATABASE_URL'
  ]
};

// Optional but recommended variables
const RECOMMENDED_VARS = [
  'SMTP_HOST',
  'SMTP_USER',
  'SMTP_PASS',
  'STRIPE_SECRET_KEY',
  'SEVDESK_API_TOKEN',
  'SENTRY_DSN'
];

function validateEnvironment() {
  const env = process.env.NODE_ENV || 'development';
  const requiredVars = REQUIRED_VARS[env] || REQUIRED_VARS.development;
  
  let hasErrors = false;
  let hasWarnings = false;

  console.log(`Environment: ${env}\n`);

  // Check required variables
  console.log('✅ Required Variables:');
  requiredVars.forEach(varName => {
    const value = process.env[varName];
    if (!value) {
      console.log(`❌ ${varName}: Missing`);
      hasErrors = true;
    } else if (varName.includes('SECRET') && value.length < 32) {
      console.log(`⚠️  ${varName}: Too short (recommend 32+ characters)`);
      hasWarnings = true;
    } else {
      console.log(`✅ ${varName}: Set`);
    }
  });

  // Check recommended variables
  console.log('\n📋 Recommended Variables:');
  RECOMMENDED_VARS.forEach(varName => {
    const value = process.env[varName];
    if (!value) {
      console.log(`⚠️  ${varName}: Not set (optional but recommended)`);
      hasWarnings = true;
    } else {
      console.log(`✅ ${varName}: Set`);
    }
  });

  // Database configuration check
  console.log('\n🗄️  Database Configuration:');
  const databaseUrl = process.env.DATABASE_URL;
  
  if (databaseUrl) {
    if (databaseUrl.startsWith('postgresql://') || databaseUrl.startsWith('postgres://')) {
      console.log('✅ PostgreSQL database configured');
    } else if (databaseUrl.startsWith('mysql://')) {
      console.log('✅ MySQL database configured');
    } else if (databaseUrl.startsWith('file:')) {
      console.log('📁 SQLite database configured');
    } else {
      console.log('⚠️  Unknown database type in DATABASE_URL');
      hasWarnings = true;
    }
  } else {
    console.log('❌ DATABASE_URL is required');
    hasErrors = true;
  }

  // Security checks
  console.log('\n🔒 Security Configuration:');
  
  // JWT Secret strength
  const jwtSecret = process.env.JWT_SECRET;
  if (jwtSecret) {
    if (jwtSecret.length >= 32) {
      console.log('✅ JWT_SECRET strength: Good');
    } else {
      console.log('⚠️  JWT_SECRET strength: Weak (recommend 32+ characters)');
      hasWarnings = true;
    }
  }

  // Environment-specific checks
  if (env === 'production') {
    console.log('\n🚀 Production Environment Checks:');
    
    // Check for development values in production
    const devValues = ['dev', 'test', 'localhost', 'example.com'];
    const prodUrl = process.env.NEXT_PUBLIC_APP_URL;
    
    if (prodUrl && devValues.some(val => prodUrl.includes(val))) {
      console.log('⚠️  NEXT_PUBLIC_APP_URL contains development values');
      hasWarnings = true;
    } else {
      console.log('✅ Production URL configured');
    }

    // Check HTTPS
    if (prodUrl && prodUrl.startsWith('https://')) {
      console.log('✅ HTTPS enabled');
    } else {
      console.log('⚠️  HTTPS not enabled (recommended for production)');
      hasWarnings = true;
    }
  }

  // Environment file checks
  console.log('\n📄 Environment Files:');
  const envFiles = ['.env.local', '.env.production', '.env.example'];
  envFiles.forEach(file => {
    if (fs.existsSync(file)) {
      console.log(`✅ ${file}: Exists`);
    } else {
      console.log(`⚠️  ${file}: Not found`);
      if (file === '.env.local' && env === 'development') {
        hasWarnings = true;
      }
    }
  });

  // Summary
  console.log('\n📊 Summary:');
  if (hasErrors) {
    console.log('❌ Configuration has errors - please fix before deploying');
    process.exit(1);
  } else if (hasWarnings) {
    console.log('⚠️  Configuration has warnings - review recommended');
    process.exit(0);
  } else {
    console.log('✅ Configuration looks good!');
    process.exit(0);
  }
}

// Load environment files
const envFiles = ['.env.local', '.env.production', '.env'];
envFiles.forEach(file => {
  if (fs.existsSync(file)) {
    require('dotenv').config({ path: file });
  }
});

validateEnvironment();