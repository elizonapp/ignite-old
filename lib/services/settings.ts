import { prisma } from '@/lib/prisma'

// Settings cache to avoid frequent database queries
const settingsCache = new Map<string, { value: any; expires: number }>()
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

export class SettingsService {
  /**
   * Get a setting value by key
   */
  static async getSetting(key: string, defaultValue?: any): Promise<any> {
    // Check cache first
    const cached = settingsCache.get(key)
    if (cached && Date.now() < cached.expires) {
      return cached.value
    }

    try {
      const setting = await prisma.setting.findUnique({
        where: { key }
      })

      if (!setting) {
        return defaultValue
      }

      const value = this.parseSettingValue(setting.value, setting.type)
      
      // Cache the result
      settingsCache.set(key, {
        value,
        expires: Date.now() + CACHE_DURATION
      })

      return value
    } catch (error) {
      console.error(`Fehler beim Abrufen der Einstellung ${key}:`, error)
      return defaultValue
    }
  }

  /**
   * Get multiple settings at once
   */
  static async getSettings(keys: string[]): Promise<Record<string, any>> {
    const result: Record<string, any> = {}
    
    // First check cache for all keys
    const uncachedKeys = []
    for (const key of keys) {
      const cached = settingsCache.get(key)
      if (cached && Date.now() < cached.expires) {
        result[key] = cached.value
      } else {
        uncachedKeys.push(key)
      }
    }

    // Fetch uncached settings from database
    if (uncachedKeys.length > 0) {
      try {
        const settings = await prisma.setting.findMany({
          where: { key: { in: uncachedKeys } }
        })

        for (const setting of settings) {
          const value = this.parseSettingValue(setting.value, setting.type)
          result[setting.key] = value
          
          // Cache the result
          settingsCache.set(setting.key, {
            value,
            expires: Date.now() + CACHE_DURATION
          })
        }
      } catch (error) {
        console.error('Fehler beim Abrufen der Einstellungen:', error)
      }
    }

    return result
  }

  /**
   * Get settings by category
   */
  static async getSettingsByCategory(category: string): Promise<Record<string, any>> {
    try {
      const settings = await prisma.setting.findMany({
        where: { category }
      })

      const result: Record<string, any> = {}
      for (const setting of settings) {
        const value = this.parseSettingValue(setting.value, setting.type)
        result[setting.key] = value
        
        // Cache the result
        settingsCache.set(setting.key, {
          value,
          expires: Date.now() + CACHE_DURATION
        })
      }

      return result
    } catch (error) {
      console.error(`Fehler beim Abrufen der Einstellungen für Kategorie ${category}:`, error)
      return {}
    }
  }

  /**
   * Clear cache for a specific key or all cache
   */
  static clearCache(key?: string) {
    if (key) {
      settingsCache.delete(key)
    } else {
      settingsCache.clear()
    }
  }

  /**
   * Parse setting value based on type
   */
  private static parseSettingValue(value: string, type: string): any {
    switch (type) {
      case 'NUMBER':
        return parseFloat(value)
      case 'BOOLEAN':
        return value === 'true' || value === '1'
      case 'JSON':
      case 'MULTISELECT':
        try {
          return JSON.parse(value)
        } catch {
          return value
        }
      default:
        return value
    }
  }

  /**
   * Get VPS configuration limits
   */
  static async getVPSLimits() {
    const settings = await this.getSettings([
      'vps.min_ram',
      'vps.max_ram', 
      'vps.min_cpu',
      'vps.max_cpu',
      'vps.min_storage',
      'vps.max_storage',
      'vps.storage_step',
      'vps.ram_price_per_gb',
      'vps.cpu_price_per_vcore',
      'vps.storage_price_per_10gb'
    ])

    return {
      minRam: settings['vps.min_ram'] || 1,
      maxRam: settings['vps.max_ram'] || 32,
      minCpu: settings['vps.min_cpu'] || 1,
      maxCpu: settings['vps.max_cpu'] || 8,
      minStorage: settings['vps.min_storage'] || 10,
      maxStorage: settings['vps.max_storage'] || 1000,
      storageStep: settings['vps.storage_step'] || 10,
      ramPricePerGB: settings['vps.ram_price_per_gb'] || 0.3,
      cpuPricePerVCore: settings['vps.cpu_price_per_vcore'] || 0.35,
      storagePricePer10GB: settings['vps.storage_price_per_10gb'] || 0.2
    }
  }

  /**
   * Get rate limiting settings
   */
  static async getRateLimitSettings() {
    const settings = await this.getSettings([
      'rate_limit.auth_max_requests',
      'rate_limit.auth_window_minutes',
      'rate_limit.pricing_max_requests',
      'rate_limit.pricing_window_minutes'
    ])

    return {
      authMaxRequests: settings['rate_limit.auth_max_requests'] || 5,
      authWindowMinutes: settings['rate_limit.auth_window_minutes'] || 15,
      pricingMaxRequests: settings['rate_limit.pricing_max_requests'] || 30,
      pricingWindowMinutes: settings['rate_limit.pricing_window_minutes'] || 1
    }
  }

  /**
   * Get product configuration defaults
   */
  static async getProductDefaults() {
    const settings = await this.getSettings([
      'products.default_status',
      'products.auto_approve',
      'products.max_per_user'
    ])

    return {
      defaultStatus: settings['products.default_status'] || 'ACTIVE',
      autoApprove: settings['products.auto_approve'] || true,
      maxPerUser: settings['products.max_per_user'] || 10
    }
  }

  /**
   * Get Proxmox configuration
   */
  static async getProxmoxConfig() {
    const settings = await this.getSettings([
      'proxmox.datacenters',
      'proxmox.server_assignments',
      'proxmox.enable_statistics',
      'proxmox.ram_limit_percentage',
      'proxmox.auto_migrate',
      'proxmox.download_link_expiry_hours',
      'proxmox.user_templates',
      'proxmox.cpu_family_templates'
    ])

    return {
      datacenters: settings['proxmox.datacenters'] || [],
      serverAssignments: settings['proxmox.server_assignments'] || {},
      enableStatistics: settings['proxmox.enable_statistics'] || true,
      ramLimitPercentage: settings['proxmox.ram_limit_percentage'] || 75,
      autoMigrate: settings['proxmox.auto_migrate'] || true,
      downloadLinkExpiryHours: settings['proxmox.download_link_expiry_hours'] || 24,
      userTemplates: settings['proxmox.user_templates'] || {},
      cpuFamilyTemplates: settings['proxmox.cpu_family_templates'] || {}
    }
  }

  /**
   * Set Proxmox datacenter configuration
   */
  static async setProxmoxDatacenters(datacenters: any[]) {
    try {
      const setting = await prisma.setting.upsert({
        where: { key: 'proxmox.datacenters' },
        update: {
          value: JSON.stringify(datacenters)
        },
        create: {
          key: 'proxmox.datacenters',
          value: JSON.stringify(datacenters),
          type: 'JSON',
          category: 'Proxmox Configuration',
          label: 'Datacenters',
          description: 'JSON array of Proxmox datacenter configurations',
          required: false
        }
      })

      // Clear cache for this setting
      this.clearCache('proxmox.datacenters')
      
      return setting
    } catch (error) {
      console.error('Fehler beim Setzen der Proxmox-Rechenzentren:', error)
      throw error
    }
  }

  /**
   * Set Proxmox server assignments
   */
  static async setProxmoxServerAssignments(assignments: Record<string, string>) {
    try {
      const setting = await prisma.setting.upsert({
        where: { key: 'proxmox.server_assignments' },
        update: {
          value: JSON.stringify(assignments)
        },
        create: {
          key: 'proxmox.server_assignments',
          value: JSON.stringify(assignments),
          type: 'JSON',
          category: 'Proxmox Configuration',
          label: 'Server CPU Family Assignments',
          description: 'JSON object mapping server IDs to CPU families',
          required: false
        }
      })

      // Clear cache for this setting
      this.clearCache('proxmox.server_assignments')
      
      return setting
    } catch (error) {
      console.error('Fehler beim Setzen der Proxmox-Server-Zuweisungen:', error)
      throw error
    }
  }

  /**
   * Set Proxmox user templates
   */
  static async setProxmoxUserTemplates(userTemplates: any) {
    try {
      const setting = await prisma.setting.upsert({
        where: { key: 'proxmox.user_templates' },
        update: {
          value: JSON.stringify(userTemplates)
        },
        create: {
          key: 'proxmox.user_templates',
          value: JSON.stringify(userTemplates),
          type: 'JSON',
          category: 'Proxmox Configuration',
          label: 'User Available Templates',
          description: 'JSON object of templates available to users per datacenter/node',
          required: false
        }
      })

      // Clear cache for this setting
      this.clearCache('proxmox.user_templates')
      
      return setting
    } catch (error) {
      console.error('Fehler beim Setzen der Proxmox-Benutzer-Templates:', error)
      throw error
    }
  }

  /**
   * Set CPU family to VM template mapping
   */
  static async setProxmoxCpuFamilyTemplates(mapping: Record<string, string>) {
    try {
      const setting = await prisma.setting.upsert({
        where: { key: 'proxmox.cpu_family_templates' },
        update: {
          value: JSON.stringify(mapping)
        },
        create: {
          key: 'proxmox.cpu_family_templates',
          value: JSON.stringify(mapping),
          type: 'JSON',
          category: 'Proxmox Configuration',
          label: 'CPU Family VM Templates',
          description: 'JSON object mapping CPU families to VM template identifiers',
          required: false
        }
      })

      // Clear cache for this setting
      this.clearCache('proxmox.cpu_family_templates')

      return setting
    } catch (error) {
      console.error('Fehler beim Setzen der Proxmox-CPU-Familie-Templates:', error)
      throw error
    }
  }

  /**
   * Set per-node VM clone templates mapping: { [datacenterId]: { [nodeId]: templateName } }
   */
  static async setProxmoxNodeCloneTemplates(mapping: Record<string, Record<string, string>>) {
    try {
      const setting = await prisma.setting.upsert({
        where: { key: 'proxmox.node_clone_templates' },
        update: {
          value: JSON.stringify(mapping)
        },
        create: {
          key: 'proxmox.node_clone_templates',
          value: JSON.stringify(mapping),
          type: 'JSON',
          category: 'Proxmox Configuration',
          label: 'Per-node VM Clone Templates',
          description: 'Mapping of datacenterId->nodeId->VM template to clone',
          required: false
        }
      })

      this.clearCache('proxmox.node_clone_templates')
      return setting
    } catch (error) {
      console.error('Fehler beim Setzen der Proxmox-Node-Klon-Templates:', error)
      throw error
    }
  }

  /**
   * Set CT template images mapping: { [dc]: { [node]: { [template]: url } } }
   */
  static async setProxmoxCtTemplateImages(mapping: Record<string, Record<string, Record<string, string>>>) {
    try {
      const setting = await prisma.setting.upsert({
        where: { key: 'proxmox.ct_template_images' },
        update: {
          value: JSON.stringify(mapping)
        },
        create: {
          key: 'proxmox.ct_template_images',
          value: JSON.stringify(mapping),
          type: 'JSON',
          category: 'Proxmox Configuration',
          label: 'CT Template Images',
          description: 'Mapping of CT templates to image URLs per datacenter/node',
          required: false
        }
      })

      this.clearCache('proxmox.ct_template_images')
      return setting
    } catch (error) {
      console.error('Fehler beim Setzen der Proxmox-CT-Template-Bilder:', error)
      throw error
    }
  }

  /**
   * Set global CT image library (array of URLs)
   */
  static async setProxmoxCtImageLibrary(images: string[]) {
    try {
      const setting = await prisma.setting.upsert({
        where: { key: 'proxmox.ct_image_library' },
        update: {
          value: JSON.stringify(images)
        },
        create: {
          key: 'proxmox.ct_image_library',
          value: JSON.stringify(images),
          type: 'JSON',
          category: 'Proxmox Configuration',
          label: 'CT Image Library',
          description: 'Global library of CT image URLs for template previews',
          required: false
        }
      })
      this.clearCache('proxmox.ct_image_library')
      return setting
    } catch (error) {
      console.error('Fehler beim Setzen der CT-Bildbibliothek:', error)
      throw error
    }
  }
}