/**
 * Restore complete product configurations from the seed data
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function restoreConfigurations() {
  console.log('Starting restoration of complete product configurations...');
  
  const completeConfigs = {
    'cmh4ia2c2000trtd098twrjx7': { // Intel Xeon VPS
      configuration: JSON.stringify({
        type: 'VPS',
        virtualization: ['LXC', 'KVM'],
        cpuFamily: 'intel-xeon',
        ramPricePerGB: 0.3,
        cpuPricePerVCore: 0.35,
        storagePricePer10GB: 0.2,
        minRam: 1,
        maxRam: 32,
        minCpu: 1,
        maxCpu: 8,
        minStorage: 10,
        maxStorage: 1000,
        storageStep: 10,
        includedRam: 1,
        includedCpu: 1,
        includedStorage: 10,
        logo: '/Intel_Xeon_2020_logo.svg',
        tags: ['HDD/SSD', '3.6GHz Boost']
      }),
      features: JSON.stringify(['HDD/SSD', '3.6GHz Boost', 'KVM Virtualization'])
    },
    'cmh4ia2cc000urtd03uylqund': { // Intel Xeon Gold VPS
      configuration: JSON.stringify({
        type: 'VPS',
        virtualization: ['LXC', 'KVM'],
        cpuFamily: 'intel-xeon-gold',
        ramPricePerGB: 0.38,
        cpuPricePerVCore: 0.4,
        storagePricePer10GB: 0.25,
        minRam: 1,
        maxRam: 32,
        minCpu: 1,
        maxCpu: 8,
        minStorage: 10,
        maxStorage: 1000,
        storageStep: 10,
        includedRam: 1,
        includedCpu: 1,
        includedStorage: 10,
        logo: '/Intel_Xeon_Gold_2020_logo.svg',
        tags: ['SSD', '3.7GHz Boost']
      }),
      features: JSON.stringify(['SSD', '3.7GHz Boost', 'Enterprise Grade'])
    },
    'cmh4ia2cg000vrtd0bbs7gz8m': { // AMD EPYC VPS
      configuration: JSON.stringify({
        type: 'VPS',
        virtualization: ['LXC', 'KVM'],
        cpuFamily: 'amd-epyc',
        ramPricePerGB: 0.45,
        cpuPricePerVCore: 0.5,
        storagePricePer10GB: 0.345,
        minRam: 1,
        maxRam: 32,
        minCpu: 1,
        maxCpu: 8,
        minStorage: 10,
        maxStorage: 1000,
        storageStep: 10,
        includedRam: 1,
        includedCpu: 1,
        includedStorage: 10,
        logo: '/amd_epyc_logo.svg',
        tags: ['NVMe SSD', '4.0GHz Boost']
      }),
      features: JSON.stringify(['NVMe SSD', '4.0GHz Boost', 'High Performance'])
    },
    'cmh4ia2cn000wrtd0u7ancyht': { // DEDI-01 Server
      configuration: JSON.stringify({
        server: 'DEDI-01',
        location: 'Karlsruhe',
        ram: 384,
        ramType: 'DDR4 ECC',
        raidCompatible: true,
        includedTraffic: 0,
        exactStorageConfig: '2x 1TB SSD, 2x 300GB HDD',
        totalStorage: 2.6,
        worthStorageType: 'SSD',
        cpu: '2x Intel® Xeon® Processor E5-2680 v4',
        threadsPerCPU: 28,
        totalCPUs: 2,
        maxPerCore: 3.3,
        setup: 10,
        internetSpeed: [100],
        soldout: false,
        special: false,
        powerMgmtSelf: false,
        maxIPs: 512
      }),
      features: JSON.stringify(['384GB DDR4 ECC', '2x Intel Xeon E5-2680 v4', '100 Mbit/s', 'RAID Compatible'])
    },
    'cmh4ia2cr000xrtd07ph3veu2': { // DEDI-02 Server
      configuration: JSON.stringify({
        server: 'DEDI-02',
        location: 'Karlsruhe',
        ram: 64,
        ramType: 'DDR4 ECC',
        raidCompatible: true,
        includedTraffic: 0,
        exactStorageConfig: '1x 1TB SSD, 1x 120GB SSD',
        totalStorage: 1.12,
        worthStorageType: 'SSD',
        cpu: '1x Intel® Xeon® Processor',
        threadsPerCPU: 8,
        totalCPUs: 1,
        maxPerCore: 3.0,
        setup: 10,
        internetSpeed: [100],
        soldout: false,
        special: false,
        powerMgmtSelf: false,
        maxIPs: 128
      }),
      features: JSON.stringify(['64GB DDR4 ECC', 'Intel Xeon', '100 Mbit/s', 'RAID Compatible'])
    },
    'cmh4ia2cv000yrtd0451lad04': { // DEDI-03 Server
      configuration: JSON.stringify({
        server: 'DEDI-03',
        location: 'Karlsruhe',
        ram: 96,
        ramType: 'DDR4 ECC',
        raidCompatible: true,
        includedTraffic: 0,
        exactStorageConfig: '1x 1TB SSD, 1x 120GB SSD',
        totalStorage: 1.12,
        worthStorageType: 'SSD',
        cpu: '1x Intel® Xeon® Processor',
        threadsPerCPU: 12,
        totalCPUs: 1,
        maxPerCore: 3.5,
        setup: 10,
        internetSpeed: [100],
        soldout: false,
        special: false,
        powerMgmtSelf: false,
        maxIPs: 256
      }),
      features: JSON.stringify(['96GB DDR4 ECC', 'Intel Xeon', '100 Mbit/s', 'RAID Compatible'])
    }
  };
  
  try {
    let updatedCount = 0;
    
    for (const [productId, data] of Object.entries(completeConfigs)) {
      try {
        await prisma.product.update({
          where: { id: productId },
          data: {
            configuration: data.configuration,
            features: data.features
          }
        });
        console.log(`✅ Restored configuration for product ${productId}`);
        updatedCount++;
      } catch (error) {
        console.error(`❌ Failed to restore configuration for product ${productId}:`, error.message);
      }
    }
    
    console.log(`\n✅ Restoration complete! Updated ${updatedCount} products`);
    
  } catch (error) {
    console.error('Error during restoration:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

restoreConfigurations()
  .then(() => {
    console.log('Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Script failed:', error);
    process.exit(1);
  });

