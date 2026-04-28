#!/usr/bin/env node

/**
 * Script to automatically update Prisma schema provider based on DATABASE_URL
 * 
 * This script detects the database type from the DATABASE_URL environment variable
 * and updates the provider in the datasource block of schema.prisma accordingly:
 * 
 * - mysql://... or mysql2://... → provider = "mysql"
 * - postgresql://... or postgres://... → provider = "postgresql"
 * - file:... → provider = "sqlite"
 * 
 * This prevents Prisma validation errors when the DATABASE_URL format doesn't 
 * match the configured provider in schema.prisma.
 */

const fs = require('fs');
const path = require('path');

const databaseUrl = process.env.DATABASE_URL || 'file:./dev.db';
let provider = 'sqlite';

if (databaseUrl.startsWith('postgresql://') || databaseUrl.startsWith('postgres://')) {
  provider = 'postgresql';
} else if (databaseUrl.startsWith('mysql://')) {
  provider = 'mysql';
}

console.log(`📊 Detected database provider: ${provider}`);

// Read the current schema
const schemaPath = path.join(__dirname, '..', 'prisma', 'schema.prisma');
let schema = fs.readFileSync(schemaPath, 'utf8');

// Update the provider in the datasource block specifically
schema = schema.replace(
  /(datasource\s+db\s*{[^}]*provider\s*=\s*)["'][^"']*["']/,
  `$1"${provider}"`
);

// Write the updated schema
fs.writeFileSync(schemaPath, schema);

console.log(`✅ Updated schema.prisma with provider: ${provider}`);