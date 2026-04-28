/**
 * Script to remove IPv4 fields from products table
 * This script removes the ipv4PricePerIP and ipv4SetupFee columns
 * as IPv4 pricing is now handled through the settings system
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function removeIPv4FieldsFromProducts() {
  try {
    console.log('Starting IPv4 fields removal from products table...');
    
    // First, let's check if the columns exist
    const result = await prisma.$queryRaw`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'products' 
      AND COLUMN_NAME IN ('ipv4PricePerIP', 'ipv4SetupFee')
    `;
    
    console.log('Found IPv4 columns:', result);
    
    if (result.length > 0) {
      // Remove the columns
      await prisma.$executeRaw`ALTER TABLE products DROP COLUMN IF EXISTS ipv4PricePerIP`;
      await prisma.$executeRaw`ALTER TABLE products DROP COLUMN IF EXISTS ipv4SetupFee`;
      
      console.log('✅ Successfully removed IPv4 fields from products table');
    } else {
      console.log('ℹ️  IPv4 fields not found in products table (already removed)');
    }
    
    // Verify the removal
    const remainingColumns = await prisma.$queryRaw`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'products' 
      AND COLUMN_NAME LIKE '%ipv4%'
    `;
    
    if (remainingColumns.length === 0) {
      console.log('✅ Confirmed: No IPv4-related columns remain in products table');
    } else {
      console.log('⚠️  Warning: Some IPv4-related columns still exist:', remainingColumns);
    }
    
  } catch (error) {
    console.error('❌ Error removing IPv4 fields:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
if (require.main === module) {
  removeIPv4FieldsFromProducts()
    .then(() => {
      console.log('🎉 IPv4 fields removal completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Script failed:', error);
      process.exit(1);
    });
}

module.exports = { removeIPv4FieldsFromProducts };
