/**
 * Script to clean up invalid JSON in product configuration fields
 * Run with: node scripts/cleanup-product-configurations.js
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function cleanupConfigurations() {
  console.log('Starting cleanup of product configurations...');
  
  try {
    // Get all products
    const products = await prisma.product.findMany({
      select: {
        id: true,
        name: true,
        configuration: true,
        features: true
      }
    });
    
    console.log(`Found ${products.length} products to check`);
    
    let fixedCount = 0;
    let errorCount = 0;
    
    for (const product of products) {
      let needsUpdate = false;
      let newConfiguration = product.configuration;
      let newFeatures = product.features;
      
      // Check and fix configuration
      if (typeof product.configuration === 'string' && product.configuration.trim().length > 0) {
        try {
          JSON.parse(product.configuration);
        } catch (error) {
          console.error(`Invalid configuration for product ${product.id} (${product.name}):`, error.message);
          console.error(`Raw data (first 250 chars):`, product.configuration.substring(0, 250));
          
          // Try to fix common issues
          const trimmed = product.configuration.trim();
          
          // Check if it looks like it was truncated
          if (!trimmed.endsWith('}') && !trimmed.endsWith(']')) {
            console.warn(`Configuration appears to be truncated - attempting to fix`);
            
            // Find the last complete JSON object/array
            let fixedJson = trimmed;
            
            // If it starts with {, try to close it properly
            if (trimmed.startsWith('{')) {
              // Try to find where the truncation happened by looking for the last valid JSON structure
              // Remove incomplete keys and close the object
              const lastCommaIndex = fixedJson.lastIndexOf(',');
              if (lastCommaIndex > 0) {
                // Try to fix by removing the incomplete key and closing brace
                let attempt = fixedJson.substring(0, lastCommaIndex);
                if (!attempt.endsWith('}')) {
                  attempt += '}';
                }
                try {
                  JSON.parse(attempt);
                  fixedJson = attempt;
                  newConfiguration = fixedJson;
                  needsUpdate = true;
                  fixedCount++;
                  console.log(`Successfully fixed truncated configuration for ${product.id}`);
                } catch (e) {
                  console.error(`Could not fix truncated configuration for ${product.id}`);
                  newConfiguration = '{}';
                  needsUpdate = true;
                  errorCount++;
                }
              } else {
                // Just try to close it
                fixedJson = fixedJson.replace(/,[^}]*$/, '}');
                try {
                  JSON.parse(fixedJson);
                  newConfiguration = fixedJson;
                  needsUpdate = true;
                  fixedCount++;
                } catch (e) {
                  newConfiguration = '{}';
                  needsUpdate = true;
                  errorCount++;
                }
              }
            } else {
              // Set to empty object as it's corrupted beyond repair
              newConfiguration = '{}';
              needsUpdate = true;
              errorCount++;
            }
            continue;
          }
          
          // Try to fix unclosed strings or other issues
          // This is a basic fix - you might need to adjust based on actual data
          try {
            // Attempt to fix by adding missing closing brace
            if (trimmed.startsWith('{') && !trimmed.endsWith('}')) {
              const lastCommaIndex = trimmed.lastIndexOf(',');
              if (lastCommaIndex > 0 && lastCommaIndex < trimmed.length - 1) {
                const fixedJson = trimmed.substring(0, lastCommaIndex) + '}';
                JSON.parse(fixedJson);
                newConfiguration = fixedJson;
                needsUpdate = true;
              }
            }
          } catch (fixError) {
            console.error(`Could not auto-fix configuration for ${product.id}`);
          }
        }
      }
      
      // Check and fix features
      if (typeof product.features === 'string' && product.features.trim().length > 0) {
        try {
          JSON.parse(product.features);
        } catch (error) {
          console.error(`Invalid features for product ${product.id} (${product.name}):`, error.message);
          newFeatures = '[]';
          needsUpdate = true;
          errorCount++;
        }
      }
      
      // Update the product if needed
      if (needsUpdate) {
        await prisma.product.update({
          where: { id: product.id },
          data: {
            configuration: newConfiguration,
            features: newFeatures
          }
        });
        fixedCount++;
        console.log(`Fixed product ${product.id} (${product.name})`);
      }
    }
    
    console.log(`\nCleanup complete!`);
    console.log(`Products fixed: ${fixedCount}`);
    console.log(`Products with errors: ${errorCount}`);
    
  } catch (error) {
    console.error('Error during cleanup:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the cleanup
cleanupConfigurations()
  .then(() => {
    console.log('Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Script failed:', error);
    process.exit(1);
  });

