import { NextRequest, NextResponse } from 'next/server'

async function seedDefaultSettings(prisma: any) {
  const defaultSettings: Array<{
    key: string;
    value: string;
    type: string;
    category: string;
    label: string;
    description: string;
    min?: number;
    max?: number;
    options?: string;
    required: boolean;
    visible?: boolean;
  }> = [
    // VPS Configuration
    {
      key: 'vps.min_ram',
      value: '1',
      type: 'NUMBER',
      category: 'VPS Configuration',
      label: 'Minimum RAM (GB)',
      description: 'Minimum allowed RAM for VPS configurations',
      min: 0.5,
      max: 128,
      required: true
    },
    {
      key: 'vps.max_ram',
      value: '32',
      type: 'NUMBER',
      category: 'VPS Configuration',
      label: 'Maximum RAM (GB)',
      description: 'Maximum allowed RAM for VPS configurations',
      min: 1,
      max: 1024,
      required: true
    },
    {
      key: 'vps.min_cpu',
      value: '1',
      type: 'NUMBER',
      category: 'VPS Configuration',
      label: 'Minimum CPU Cores',
      description: 'Minimum allowed CPU cores for VPS configurations',
      min: 1,
      max: 64,
      required: true
    },
    {
      key: 'vps.max_cpu',
      value: '8',
      type: 'NUMBER',
      category: 'VPS Configuration',
      label: 'Maximum CPU Cores',
      description: 'Maximum allowed CPU cores for VPS configurations',
      min: 1,
      max: 128,
      required: true
    },
    {
      key: 'vps.min_storage',
      value: '10',
      type: 'NUMBER',
      category: 'VPS Configuration',
      label: 'Minimum Storage (GB)',
      description: 'Minimum allowed storage for VPS configurations',
      min: 5,
      max: 10000,
      required: true
    },
    {
      key: 'vps.max_storage',
      value: '1000',
      type: 'NUMBER',
      category: 'VPS Configuration',
      label: 'Maximum Storage (GB)',
      description: 'Maximum allowed storage for VPS configurations',
      min: 10,
      max: 100000,
      required: true
    },
    {
      key: 'vps.storage_step',
      value: '10',
      type: 'NUMBER',
      category: 'VPS Configuration',
      label: 'Storage Step Size (GB)',
      description: 'Increment size for storage adjustments',
      min: 1,
      max: 100,
      required: true
    },

    // VPS Pricing
    {
      key: 'vps.ram_price_per_gb',
      value: '0.3',
      type: 'NUMBER',
      category: 'VPS Pricing',
      label: 'RAM Price per GB (€)',
      description: 'Monthly price per GB of RAM',
      min: 0.01,
      max: 10,
      required: true
    },
    {
      key: 'vps.cpu_price_per_vcore',
      value: '0.35',
      type: 'NUMBER',
      category: 'VPS Pricing',
      label: 'CPU Price per vCore (€)',
      description: 'Monthly price per vCPU core',
      min: 0.01,
      max: 10,
      required: true
    },
    {
      key: 'vps.storage_price_per_10gb',
      value: '0.2',
      type: 'NUMBER',
      category: 'VPS Pricing',
      label: 'Storage Price per 10GB (€)',
      description: 'Monthly price per 10GB of storage',
      min: 0.01,
      max: 5,
      required: true
    },

    // IPv4 Configuration
    {
      key: 'ipv4_price_per_ip',
      value: '1.00',
      type: 'NUMBER',
      category: 'IPv4 Configuration',
      label: 'IPv4 Price per IP (€)',
      description: 'Monthly price per additional IPv4 address',
      min: 0,
      max: 50,
      required: true
    },
    {
      key: 'ipv4_setup_fee',
      value: '0.00',
      type: 'NUMBER',
      category: 'IPv4 Configuration',
      label: 'IPv4 Setup Fee (€)',
      description: 'One-time setup fee for IPv4 addresses',
      min: 0,
      max: 100,
      required: true
    },
    {
      key: 'ipv4_max_per_vps',
      value: '5',
      type: 'NUMBER',
      category: 'IPv4 Configuration',
      label: 'Max IPv4 per VPS',
      description: 'Maximum IPv4 addresses per VPS',
      min: 1,
      max: 50,
      required: true
    },
    {
      key: 'ipv4_max_per_dedicated',
      value: '10',
      type: 'NUMBER',
      category: 'IPv4 Configuration',
      label: 'Max IPv4 per Dedicated',
      description: 'Maximum IPv4 addresses per dedicated server',
      min: 1,
      max: 100,
      required: true
    },

    // Traffic Configuration
    {
      key: 'traffic_price_per_tb',
      value: '0.50',
      type: 'NUMBER',
      category: 'Traffic Configuration',
      label: 'Traffic Price per TB (€)',
      description: 'Price per TB of additional traffic',
      min: 0,
      max: 10,
      required: true
    },
    {
      key: 'traffic_included_tb',
      value: '1.0',
      type: 'NUMBER',
      category: 'Traffic Configuration',
      label: 'Included Traffic (TB)',
      description: 'Amount of traffic included per month',
      min: 0,
      max: 100,
      required: true
    },

    // Product Configuration
    {
      key: 'products.auto_approve',
      value: 'true',
      type: 'BOOLEAN',
      category: 'Product Configuration',
      label: 'Auto-approve Products',
      description: 'Automatically approve new product orders',
      required: true
    },
    {
      key: 'products.max_per_user',
      value: '10',
      type: 'NUMBER',
      category: 'Product Configuration',
      label: 'Max Products per User',
      description: 'Maximum number of products a user can order',
      min: 1,
      max: 1000,
      required: true
    },

    // Service Configuration
    {
      key: 'services.auto_provision',
      value: 'false',
      type: 'BOOLEAN',
      category: 'Service Configuration',
      label: 'Auto-provision Services',
      description: 'Automatically provision services after payment',
      required: true
    },
    {
      key: 'services.default_expiry_days',
      value: '30',
      type: 'NUMBER',
      category: 'Service Configuration',
      label: 'Default Expiry (days)',
      description: 'Default service expiry period in days',
      min: 1,
      max: 3650,
      required: true
    },

    // User Management
    {
      key: 'users.max_balance',
      value: '1000',
      type: 'NUMBER',
      category: 'User Management',
      label: 'Maximum User Balance (€)',
      description: 'Maximum allowed balance for user accounts',
      min: 100,
      max: 100000,
      required: true
    },
    {
      key: 'users.email_verification_required',
      value: 'true',
      type: 'BOOLEAN',
      category: 'User Management',
      label: 'Email Verification Required',
      description: 'Require email verification for new accounts',
      required: true
    },
    {
      key: 'users.password_min_length',
      value: '8',
      type: 'NUMBER',
      category: 'User Management',
      label: 'Minimum Password Length',
      description: 'Minimum required password length',
      min: 6,
      max: 128,
      required: true
    },

    // Billing Configuration
    {
      key: 'billing.invoice_due_days',
      value: '14',
      type: 'NUMBER',
      category: 'Billing Configuration',
      label: 'Invoice Due Days',
      description: 'Number of days until invoice is due',
      min: 1,
      max: 90,
      required: true
    },
    {
      key: 'billing.auto_invoice',
      value: 'true',
      type: 'BOOLEAN',
      category: 'Billing Configuration',
      label: 'Auto-generate Invoices',
      description: 'Automatically generate invoices for services',
      required: true
    },

    // System Configuration
    {
      key: 'system.maintenance_mode',
      value: 'false',
      type: 'BOOLEAN',
      category: 'System Configuration',
      label: 'Maintenance Mode',
      description: 'Enable maintenance mode',
      required: true
    },
    {
      key: 'system.debug_mode',
      value: 'false',
      type: 'BOOLEAN',
      category: 'System Configuration',
      label: 'Debug Mode',
      description: 'Enable debug mode for development',
      required: true
    }
  ]

  console.log('🌱 Seeding default settings...')

  try {
    // Process settings in batches to avoid connection pool issues
    const batchSize = 10
    for (let i = 0; i < defaultSettings.length; i += batchSize) {
      const batch = defaultSettings.slice(i, i + batchSize)
      
      await Promise.all(batch.map(async (setting) => {
        try {
        await prisma.setting.upsert({
          where: { key: setting.key },
          update: {
            type: setting.type,
            category: setting.category,
            label: setting.label,
            description: setting.description,
            min: setting.min,
            max: setting.max,
            options: setting.options || null,
            required: setting.required,
            visible: setting.visible !== false
          },
          create: {
            ...setting,
            options: setting.options || null,
            visible: setting.visible !== false
          }
        })
        } catch (error) {
          console.warn(`Failed to seed setting ${setting.key}:`, error)
        }
      }))
      
      // Small delay between batches to prevent connection pool exhaustion
      if (i + batchSize < defaultSettings.length) {
        await new Promise(resolve => setTimeout(resolve, 100))
      }
    }

    console.log(`✅ Seeded ${defaultSettings.length} settings successfully`)
  } catch (error) {
    console.error('❌ Failed to seed settings:', error)
    throw error
  }
}

export async function POST() {
  try {
    // Skip during build time
    if (process.env.NODE_ENV === 'production' && !process.env.DATABASE_URL?.startsWith('file:')) {
      return NextResponse.json({
        error: 'Seed endpoint not available in production build'
      }, { status: 503 })
    }

    // Dynamic imports to avoid build-time issues
    const { hashPassword } = await import('@/lib/auth')
    const { prisma } = await import('@/lib/prisma')
    
    // Check if Prisma is available during build
    if (!prisma) {
      return NextResponse.json({
        error: 'Database not available during build'
      }, { status: 503 })
    }
    
    // Check if admin already exists with timeout
    const existingAdmin = await Promise.race([
      prisma.user.findUnique({
        where: { email: 'admin@elizon.com' }
      }),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Database timeout')), 5000)
      )
    ]) as any

    if (existingAdmin) {
      return NextResponse.json({
        message: 'Default values already exist'
      })
    }

    // Seed default settings first (in smaller batches)
    await seedDefaultSettings(prisma)

    // Create admin user
    const crypto = await import('crypto');
    const hashPasswordClient = (password: string): string => {
      return crypto.createHash('sha256').update(password).digest('hex');
    };
    
    const adminPasswordClientHash = hashPasswordClient('admin123');
    const adminPassword = await hashPassword(adminPasswordClientHash);
    const admin = await prisma.user.create({
      data: {
        email: 'admin@elizon.com',
        passwordHash: adminPassword,
        firstName: 'Admin',
        lastName: 'User',
        role: 'ADMIN',
        balance: 1000,
        isActive: true,
        isEmailVerified: true
      }
    })

    // Create demo user
    const userPasswordClientHash = hashPasswordClient('user123');
    const userPassword = await hashPassword(userPasswordClientHash);
    const user = await prisma.user.create({
      data: {
        email: 'user@example.com',
        passwordHash: userPassword,
        firstName: 'Demo',
        lastName: 'User',
        role: 'USER',
        balance: 50,
        isActive: true,
        isEmailVerified: true
      }
    })

    // Create sample products (VPS and Dedicated) - sequential to avoid connection issues
    const products = []
    
    // VPS Products
    products.push(await prisma.product.create({
      data: {
        name: 'Intel Xeon VPS',
        type: 'VPS',
        category: 'Standard',
        description: 'Reliable Intel Xeon CPUs for general purpose servers',
        basePrice: 3.8,
        cpuFamily: 'intel-xeon',
        ramPricePerGB: 0.3,
        cpuPricePerVCore: 0.35,
        storagePricePer10GB: 0.2,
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
        features: JSON.stringify(['HDD/SSD', '3.6GHz Boost', 'KVM Virtualization']),
        status: 'ACTIVE'
      }
    }))

    products.push(await prisma.product.create({
      data: {
        name: 'Intel Xeon Gold VPS',
        type: 'VPS',
        category: 'Premium',
        description: 'Premium Intel Xeon Gold CPUs for enterprise-grade performance',
        basePrice: 4.1,
        cpuFamily: 'intel-xeon-gold',
        ramPricePerGB: 0.38,
        cpuPricePerVCore: 0.4,
        storagePricePer10GB: 0.25,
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
        features: JSON.stringify(['SSD', '3.7GHz Boost', 'Enterprise Grade']),
        status: 'ACTIVE'
      }
    }))

    products.push(await prisma.product.create({
      data: {
        name: 'AMD EPYC VPS',
        type: 'VPS',
        category: 'High Performance',
        description: 'High performance AMD EPYC CPUs for compute-intensive workloads',
        basePrice: 4.5,
        cpuFamily: 'amd-epyc',
        ramPricePerGB: 0.45,
        cpuPricePerVCore: 0.5,
        storagePricePer10GB: 0.345,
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
        features: JSON.stringify(['NVMe SSD', '4.0GHz Boost', 'High Performance']),
        status: 'ACTIVE'
      }
    }))

    // Dedicated Server Products
    products.push(await prisma.product.create({
      data: {
        name: 'DEDI-01 Server',
        type: 'DEDICATED',
        category: 'High Performance',
        description: 'High-performance dedicated server with dual Intel Xeon processors',
        basePrice: 140.0,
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
          powerMgmtSelf: false
        }),
        features: JSON.stringify(['384GB DDR4 ECC', '2x Intel Xeon E5-2680 v4', '100 Mbit/s', 'RAID Compatible']),
        status: 'ACTIVE'
      }
    }))

    products.push(await prisma.product.create({
      data: {
        name: 'DEDI-02 Server',
        type: 'DEDICATED',
        category: 'Entry Level',
        description: 'Special offer entry-level dedicated server',
        basePrice: 45.0,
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
          cpu: '1x Intel® Xeon® Processor E5-2690 v4',
          threadsPerCPU: 28,
          totalCPUs: 1,
          setup: 10,
          internetSpeed: [100],
          soldout: false,
          special: true,
          powerMgmtSelf: false
        }),
        features: JSON.stringify(['64GB DDR4 ECC', 'Intel Xeon E5-2690 v4', '100 Mbit/s', 'Special Offer']),
        status: 'ACTIVE'
      }
    }))

    products.push(await prisma.product.create({
      data: {
        name: 'DEDI-03 Server',
        type: 'DEDICATED',
        category: 'Standard',
        description: 'Standard dedicated server with dual Intel Xeon processors',
        basePrice: 110.0,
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
          cpu: '2x Intel® Xeon® Processor E5-2690 v4',
          threadsPerCPU: 28,
          totalCPUs: 2,
          setup: 10,
          internetSpeed: [100],
          soldout: false,
          special: false,
          powerMgmtSelf: false
        }),
        features: JSON.stringify(['96GB DDR4 ECC', '2x Intel Xeon E5-2690 v4', '100 Mbit/s', 'RAID Compatible']),
        status: 'ACTIVE'
      }
    }))


    return NextResponse.json({
      message: 'Default values created successfully',
      data: {
        admin: { id: admin.id, email: admin.email },
        user: { id: user.id, email: user.email },
        products: products.length,
        settings: 'All default settings seeded'
      }
    })
  } catch (error) {
    console.error('Seed data error:', error)
    return NextResponse.json(
      { error: 'Error creating default values', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  } finally {
    // Ensure Prisma connection is properly closed
    try {
      const { prisma } = await import('@/lib/prisma')
      await prisma.$disconnect()
    } catch (disconnectError) {
      console.warn('Error disconnecting Prisma:', disconnectError)
    }
  }
}