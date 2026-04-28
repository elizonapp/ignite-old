import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const defaultSettings = [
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
    description: 'Price per GB of RAM for VPS',
    min: 0,
    max: 10,
    required: true
  },
  {
    key: 'vps.cpu_price_per_vcore',
    value: '0.35',
    type: 'NUMBER',
    category: 'VPS Pricing',
    label: 'CPU Price per vCore (€)',
    description: 'Price per CPU core for VPS',
    min: 0,
    max: 50,
    required: true
  },
  {
    key: 'vps.storage_price_per_10gb',
    value: '0.2',
    type: 'NUMBER',
    category: 'VPS Pricing',
    label: 'Storage Price per 10GB (€)',
    description: 'Price per 10GB of storage for VPS',
    min: 0,
    max: 10,
    required: true
  },

  // Affiliate System Settings
  {
    key: 'affiliate.default_single_time_percentage',
    value: '5',
    type: 'NUMBER',
    category: 'Affiliate System',
    label: 'Default Single-Time Percentage (%)',
    description: 'Default commission percentage for single-time purchases',
    min: 1,
    max: 75,
    required: true
  },
  {
    key: 'affiliate.default_recurring_percentage',
    value: '2',
    type: 'NUMBER',
    category: 'Affiliate System',
    label: 'Default Recurring Percentage (%)',
    description: 'Default commission percentage for recurring purchases',
    min: 1,
    max: 75,
    required: true
  },
  {
    key: 'affiliate.minimum_payout_amount',
    value: '25',
    type: 'NUMBER',
    category: 'Affiliate System',
    label: 'Minimum Payout Amount (€)',
    description: 'Minimum amount required for affiliate payouts',
    min: 10,
    max: 100,
    required: true
  },
  {
    key: 'affiliate.auto_approve_requests',
    value: 'true',
    type: 'BOOLEAN',
    category: 'Affiliate System',
    label: 'Auto-Approve New Requests',
    description: 'Automatically approve new affiliate code requests',
    required: true
  },
  {
    key: 'affiliate.quote_cooldown_days',
    value: '14',
    type: 'NUMBER',
    category: 'Affiliate System',
    label: 'Quote Adjustment Cooldown (days)',
    description: 'Days between allowed quote adjustment requests',
    min: 1,
    max: 90,
    required: true
  },

  // Rate Limiting
  {
    key: 'rate_limit.auth_max_requests',
    value: '5',
    type: 'NUMBER',
    category: 'Rate Limiting',
    label: 'Authentication Max Requests',
    description: 'Maximum authentication attempts per window',
    min: 1,
    max: 100,
    required: true
  },
  {
    key: 'rate_limit.auth_window_minutes',
    value: '15',
    type: 'NUMBER',
    category: 'Rate Limiting',
    label: 'Authentication Window (minutes)',
    description: 'Time window for authentication rate limiting',
    min: 1,
    max: 1440,
    required: true
  },
  {
    key: 'rate_limit.pricing_max_requests',
    value: '30',
    type: 'NUMBER',
    category: 'Rate Limiting',
    label: 'Pricing API Max Requests',
    description: 'Maximum pricing API requests per window',
    min: 5,
    max: 1000,
    required: true
  },
  {
    key: 'rate_limit.pricing_window_minutes',
    value: '1',
    type: 'NUMBER',
    category: 'Rate Limiting',
    label: 'Pricing API Window (minutes)',
    description: 'Time window for pricing API rate limiting',
    min: 1,
    max: 60,
    required: true
  },

  // Product Configuration
  {
    key: 'products.default_status',
    value: 'ACTIVE',
    type: 'SELECT',
    category: 'Product Configuration',
    label: 'Default Product Status',
    description: 'Default status for new products',
    options: JSON.stringify(['ACTIVE', 'INACTIVE', 'SOLD_OUT']),
    required: true
  },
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
    description: 'Days until invoice is due after creation',
    min: 1,
    max: 365,
    required: true
  },
  {
    key: 'billing.overdue_grace_days',
    value: '7',
    type: 'NUMBER',
    category: 'Billing Configuration',
    label: 'Overdue Grace Period (days)',
    description: 'Grace period before service suspension for overdue invoices',
    min: 0,
    max: 90,
    required: true
  },
  {
    key: 'billing.auto_suspend_on_overdue',
    value: 'true',
    type: 'BOOLEAN',
    category: 'Billing Configuration',
    label: 'Auto-suspend on Overdue',
    description: 'Automatically suspend services when invoices are overdue',
    required: true
  },

  // System Configuration
  {
    key: 'system.maintenance_mode',
    value: 'false',
    type: 'BOOLEAN',
    category: 'System Configuration',
    label: 'Maintenance Mode',
    description: 'Enable maintenance mode to restrict access',
    required: true
  },
  {
    key: 'system.support_email',
    value: 'support@elizon.com',
    type: 'STRING',
    category: 'System Configuration',
    label: 'Support Email',
    description: 'Primary support email address',
    min: 5,
    max: 255,
    required: true
  },
  {
    key: 'system.company_name',
    value: 'Elizon',
    type: 'STRING',
    category: 'System Configuration',
    label: 'Company Name',
    description: 'Company name displayed throughout the application',
    min: 1,
    max: 255,
    required: true
  },

  // Feature Toggles
  {
    key: 'features.two_factor_auth',
    value: 'true',
    type: 'BOOLEAN',
    category: 'Feature Toggles',
    label: 'Two-Factor Authentication',
    description: 'Enable two-factor authentication feature',
    required: true
  },
  {
    key: 'features.service_permissions',
    value: 'true',
    type: 'BOOLEAN',
    category: 'Feature Toggles',
    label: 'Service Permissions',
    description: 'Enable service permission sharing feature',
    required: true
  },
  {
    key: 'features.live_chat',
    value: 'false',
    type: 'BOOLEAN',
    category: 'Feature Toggles',
    label: 'Live Chat Support',
    description: 'Enable live chat support widget',
    required: true
  },

  // Proxmox Configuration
  {
    key: 'proxmox.datacenters',
    value: '[]',
    type: 'JSON',
    category: 'Proxmox Configuration',
    label: 'Datacenters',
    description: 'JSON array of Proxmox datacenter configurations',
    required: false
  },
  {
    key: 'proxmox.server_assignments',
    value: '{}',
    type: 'JSON',
    category: 'Proxmox Configuration',
    label: 'Server CPU Family Assignments',
    description: 'JSON object mapping server IDs to CPU families',
    required: false
  },
  {
    key: 'proxmox.enable_statistics',
    value: 'true',
    type: 'BOOLEAN',
    category: 'Proxmox Configuration',
    label: 'Enable Statistics Collection',
    description: 'Enable collection of statistics from Proxmox API',
    required: true
  },
  {
    key: 'proxmox.ram_limit_percentage',
    value: '75',
    type: 'NUMBER',
    category: 'Proxmox Configuration',
    label: 'RAM Limit Percentage',
    description: 'Percentage of RAM usage at which a server is marked as sold out',
    min: 50,
    max: 95,
    required: true
  },
  {
    key: 'proxmox.auto_migrate',
    value: 'true',
    type: 'BOOLEAN',
    category: 'Proxmox Configuration', 
    label: 'Auto Migration',
    description: 'Enable automatic live migration during upgrades',
    required: true
  },
  {
    key: 'proxmox.download_link_expiry_hours',
    value: '24',
    type: 'NUMBER',
    category: 'Proxmox Configuration',
    label: 'Download Link Expiry (Hours)',
    description: 'Hours after which user-uploaded download links expire',
    min: 1,
    max: 168,
    required: true
  },
  {
    key: 'proxmox.user_templates',
    value: '{}',
    type: 'JSON',
    category: 'Proxmox Configuration',
    label: 'User Available Templates',
    description: 'JSON object defining which templates are available for users to select by datacenter and node',
    required: false
  },
  {
    key: 'proxmox.cpu_family_templates',
    value: '{}',
    type: 'JSON',
    category: 'Proxmox Configuration',
    label: 'CPU Family VM Templates',
    description: 'JSON object mapping CPU families to their designated VM templates for cloning',
    required: false
  }
]

export async function seedSettings() {
  console.log('🌱 Seeding default settings...')

  try {
    // Insert or update each setting
    for (const setting of defaultSettings) {
      await prisma.setting.upsert({
        where: { key: setting.key },
        update: {
          type: setting.type,
          category: setting.category,
          label: setting.label,
          description: setting.description,
          min: setting.min,
          max: setting.max,
          options: setting.options,
          required: setting.required,
          visible: setting.visible !== false
        },
        create: {
          ...setting,
          visible: setting.visible !== false
        }
      })
    }

    console.log(`✅ Seeded ${defaultSettings.length} settings successfully`)
  } catch (error) {
    console.error('❌ Failed to seed settings:', error)
    throw error
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedSettings()
    .then(() => {
      console.log('✅ Settings seeding completed')
      process.exit(0)
    })
    .catch((error) => {
      console.error('❌ Settings seeding failed:', error)
      process.exit(1)
    })
}