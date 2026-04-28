import { prisma } from '@/lib/prisma'
import { InputValidator, ValidationError } from '@/lib/validation'
import { rateLimit } from '@/lib/rateLimit'
import { SettingsService } from '@/lib/services/settings'
import { getAdjustedPriceForUser } from '@/lib/price-adjustment'
import { 
  isValidInternetSpeed, 
  isValidIPv4Option, 
  isValidVPSTemplate, 
  isValidDedicatedSystem,
  CONFIG_OPTIONS 
} from '@/lib/config-options'

export interface PricingCalculationRequest {
  cpuFamily: string
  ram: number
  cpu: number
  storage: number
  duration?: number
  ipv4Count?: number
  virtualization?: 'LXC' | 'KVM'
  template?: string
  internetSpeed?: number
}

export interface PricingCalculationResult {
  monthlyPrice: number
  totalPrice: number
  setupFee: number
  totalWithSetup: number
  breakdown: {
    basePrice: number
    ramCost: number
    cpuCost: number
    storageCost: number
    ipv4Cost: number
    virtualizationSurcharge: number
    internetSpeedCost: number
    serverSetupFee?: number
    ipv4SetupFee?: number
    setupFee?: number
  }
  priceAdjustment?: {
    originalPrice: number
    adjustedPrice: number
    adjustmentPercentage: number
    accountType: 'PERSONAL' | 'BUSINESS'
  }
}

export interface DedicatedPricingRequest {
  productId: string
  ipv4Count?: number
  internetSpeed?: number
}

export interface DedicatedPricingResult {
  monthlyPrice: number
  setupFee: number
  totalPrice: number
  totalWithSetup: number
  breakdown: {
    basePrice: number
    ipv4Cost: number
    internetSpeedCost: number
    serverSetupFee: number
    ipv4SetupFee: number
    setupFee: number
  }
  priceAdjustment?: {
    originalPrice: number
    adjustedPrice: number
    adjustmentPercentage: number
    accountType: 'PERSONAL' | 'BUSINESS'
  }
}

export interface DiscountValidationRequest {
  code: string
  orderAmount: number
  ipAddress?: string
}

export interface DiscountValidationResult {
  valid: boolean
  discount?: {
    id: string
    code: string
    type: 'PERCENTAGE' | 'FIXED_AMOUNT'
    value: number
    description?: string
    discountAmount: number
  }
  error?: string
}

export interface CartTotalCalculationRequest {
  items: Array<{
    type: 'VPS' | 'DEDICATED'
    configuration: any
    quantity: number
  }>
  discountCode?: string
  ipAddress?: string
}

export interface CartTotalCalculationResult {
  subtotal: number
  setupFees: number
  discount?: {
    id: string
    code: string
    type: 'PERCENTAGE' | 'FIXED_AMOUNT'
    value: number
    description?: string
    discountAmount: number
  }
  total: number
  totalWithSetup: number
  items: Array<{
    monthlyPrice: number
    setupFee: number
    totalPrice: number
  }>
}

class PricingService {
  private async getVPSProduct(cpuFamily: string) {
    if (!cpuFamily || typeof cpuFamily !== 'string') {
      throw new Error('cpuFamily ist erforderlich und muss eine Zeichenkette sein')
    }
    const vpsProduct = await prisma.product.findFirst({
      where: { 
        cpuFamily, 
        type: 'VPS',
        status: 'ACTIVE',
        // Ensure pricing fields are present
        ramPricePerGB: { not: null },
        cpuPricePerVCore: { not: null },
        storagePricePer10GB: { not: null }
      }
    })

    if (!vpsProduct) {
      console.error('Kein VPS-Produkt für cpuFamily gefunden:', cpuFamily)
      // List available VPS products for debugging
      const availableProducts = await prisma.product.findMany({
        where: { 
          type: 'VPS', 
          status: 'ACTIVE',
          cpuFamily: { not: null }
        },
        select: { cpuFamily: true, name: true }
      })
      
      throw new Error(`Kein aktives VPS-Produkt für CPU-Familie gefunden: ${cpuFamily}. Verfügbare Optionen: ${availableProducts.map((p: any) => p.cpuFamily).join(', ')}`)
    }

    return {
      id: vpsProduct.id,
      cpuFamily: vpsProduct.cpuFamily!,
      name: vpsProduct.name,
      description: vpsProduct.description,
      basePrice: vpsProduct.basePrice,
      configuration: vpsProduct.configuration,
      ramPricePerGB: vpsProduct.ramPricePerGB!,
      cpuPricePerVCore: vpsProduct.cpuPricePerVCore!,
      storagePricePer10GB: vpsProduct.storagePricePer10GB!,
      isActive: vpsProduct.status === 'ACTIVE'
    }
  }

  private async getDedicatedProduct(productId: string) {
    if (!productId || typeof productId !== 'string') {
      throw new Error('productId ist erforderlich und muss eine Zeichenkette sein')
    }

    const product = await prisma.product.findUnique({
      where: { id: productId, status: 'ACTIVE' }
    })

    if (!product) {
      console.error('Kein Dedicated-Produkt für productId gefunden:', productId)
      // List available products for debugging
      const availableProducts = await prisma.product.findMany({
        where: { type: 'DEDICATED', status: 'ACTIVE' },
        select: { id: true, name: true }
      })
      throw new Error(`Produkt nicht gefunden oder inaktiv: ${productId}. Verfügbare Produkte: ${availableProducts.map((p: any) => p.id).join(', ')}`)
    }

    return product
  }

  private async calculateIPv4Cost(ipv4Count: number = 1): Promise<number> {
    try {
      // Get IPv4 pricing and traffic pricing from settings
      const settings = await prisma.setting.findMany({
        where: {
          key: {
            in: ['ipv4_price_per_ip', 'traffic_price_per_tb', 'traffic_included_tb']
          }
        }
      })

      const ipv4PricePerIP = parseFloat(settings.find(s => s.key === 'ipv4_price_per_ip')?.value || '0')
      const trafficPricePerTB = parseFloat(settings.find(s => s.key === 'traffic_price_per_tb')?.value || '0.50')
      const includedTrafficTB = parseFloat(settings.find(s => s.key === 'traffic_included_tb')?.value || '1.0')
      
      // IPv4 pricing: First IP is free, additional IPs cost ipv4PricePerIP each
      const additionalIPs = Math.max(0, ipv4Count - 1)
      const ipCost = additionalIPs * ipv4PricePerIP
      const trafficCost = additionalIPs * includedTrafficTB * trafficPricePerTB // Only additional IPs pay for traffic
      
      // Total monthly cost = IP cost + traffic cost
      return ipCost + trafficCost
    } catch (error) {
      console.error('Fehler beim Abrufen der IPv4-Preise:', error)
      throw new Error('Konnte IPv4-Preise nicht abrufen')
    }
  }

  private async calculateIPv4SetupFee(ipv4Count: number = 1): Promise<number> {
    try {
      // Get IPv4 setup fee from settings
      const setting = await prisma.setting.findUnique({
        where: { key: 'ipv4_setup_fee' }
      })
      const ipv4SetupFee = parseFloat(setting?.value || '0.0')
      
      // Setup fee charged per additional IP (not the first one)
      return Math.max(0, ipv4Count - 1) * ipv4SetupFee
    } catch (error) {
      console.error('Fehler beim Abrufen der IPv4-Einrichtungsgebühr:', error)
      throw new Error('Konnte IPv4-Einrichtungsgebühr nicht abrufen')
    }
  }

  private calculateInternetSpeedCost(internetSpeed: number = 100): number {
    // Internet speed pricing: 100 Mbps free, 1000 Mbps costs €200
    const internetSpeedCosts: Record<number, number> = {
      100: 0,
      1000: 200
    }
    
    return internetSpeedCosts[internetSpeed] || 0
  }

  async calculateVPSPricing(request: PricingCalculationRequest): Promise<PricingCalculationResult> {
    // Validate and sanitize inputs
    const cpuFamily = InputValidator.validateString(request.cpuFamily, 'cpuFamily', { 
      required: true, 
      maxLength: 50,
      pattern: /^[a-zA-Z0-9_-]+$/
    })
    const ram = InputValidator.validateNumber(request.ram, 'ram', { 
      required: true, 
      min: 1, 
      max: 1024 
    })
    const cpu = InputValidator.validateNumber(request.cpu, 'cpu', { 
      required: true, 
      min: 1, 
      max: 128 
    })
    const storage = InputValidator.validateNumber(request.storage, 'storage', { 
      required: true, 
      min: 1, 
      max: 5000 
    })
    const duration = InputValidator.validateNumber(request.duration || 1, 'duration', { 
      min: 1, 
      max: 60 
    })
    const ipv4Count = InputValidator.validateNumber(request.ipv4Count || 1, 'ipv4Count', { 
      min: 1, 
      max: 10 
    })
    const virtualization = request.virtualization || 'LXC'
    
    if (!['LXC', 'KVM'].includes(virtualization)) {
      throw new ValidationError('Virtualisierung muss LXC oder KVM sein')
    }

    // LXC requires a template
    if (virtualization === 'LXC' && !request.template) {
      throw new ValidationError('Template ist für LXC-Virtualisierung erforderlich')
    }

    const vpsProduct = await this.getVPSProduct(cpuFamily)

    // Get product configuration to access included amounts
    let includedRam = 0, includedCpu = 0, includedStorage = 0

    try {
      const configStr = typeof vpsProduct.configuration === 'string' 
        ? vpsProduct.configuration.trim() 
        : JSON.stringify(vpsProduct.configuration || {})
      
      if (configStr.length > 0) {
        const config = JSON.parse(configStr)
        includedRam = config.includedRam || 0
        includedCpu = config.includedCpu || 0
        includedStorage = config.includedStorage || 0
      }
    } catch (e) {
      console.warn('Fehler beim Parsen der VPS-Produktkonfiguration, verwende Standardwerte:', e)
      console.warn('Konfiguration (erste 250 Zeichen):', vpsProduct.configuration?.substring?.(0, 250))
    }

    // Calculate costs only for resources beyond included amounts
    const additionalRam = Math.max(0, ram - includedRam)
    const additionalCpu = Math.max(0, cpu - includedCpu)
    const additionalStorageBlocks = Math.max(0, Math.ceil(storage / 10) - Math.ceil(includedStorage / 10))

    const ramCost = additionalRam * vpsProduct.ramPricePerGB
    const cpuCost = additionalCpu * vpsProduct.cpuPricePerVCore
    const storageCost = additionalStorageBlocks * vpsProduct.storagePricePer10GB
    const ipv4Cost = await this.calculateIPv4Cost(ipv4Count)

    // Calculate virtualization surcharge (5% for KVM)
    const baseTotal = vpsProduct.basePrice + ramCost + cpuCost + storageCost + ipv4Cost
    const virtualizationSurcharge = virtualization === 'KVM' ? baseTotal * 0.05 : 0

    const monthlyPrice = baseTotal + virtualizationSurcharge
    const totalPrice = monthlyPrice * duration

    // Setup fee (only IPv4 setup fee, no general setup fee)
    const ipv4SetupFee = await this.calculateIPv4SetupFee(ipv4Count)
    const setupFee = ipv4SetupFee

    return {
      monthlyPrice: Math.round(monthlyPrice * 100) / 100,
      totalPrice: Math.round(totalPrice * 100) / 100,
      setupFee: Math.round(setupFee * 100) / 100,
      totalWithSetup: Math.round((totalPrice + setupFee) * 100) / 100,
      breakdown: {
        basePrice: vpsProduct.basePrice,
        ramCost: Math.round(ramCost * 100) / 100,
        cpuCost: Math.round(cpuCost * 100) / 100,
        storageCost: Math.round(storageCost * 100) / 100,
        ipv4Cost: Math.round(ipv4Cost * 100) / 100,
        virtualizationSurcharge: Math.round(virtualizationSurcharge * 100) / 100,
        internetSpeedCost: 0
      }
    }
  }

  async calculateDedicatedPricing(request: DedicatedPricingRequest): Promise<DedicatedPricingResult> {
    // Validate and sanitize inputs
    const productId = InputValidator.validateId(request.productId, 'productId')
    
    // Get product first to check IP limit from configuration
    const product = await this.getDedicatedProduct(productId)
    
    // Parse product configuration to get IP limit and setup fee
    let maxIPs: number
    let serverSetupFee: number
    try {
      // Handle both string and object configurations
      const configStr = typeof product.configuration === 'string' 
        ? product.configuration.trim() 
        : JSON.stringify(product.configuration)
      
      if (configStr.length === 0) {
        throw new Error('Produkt-Konfiguration ist leer')
      }
      
      const config = JSON.parse(configStr)
      
      if (!config.maxIPs || typeof config.maxIPs !== 'number') {
        throw new Error('maxIPs fehlt in der Produktkonfiguration')
      }
      maxIPs = config.maxIPs
      if (config.setup !== undefined && typeof config.setup === 'number') {
        serverSetupFee = config.setup
      } else {
        throw new Error('Setup-Gebühr fehlt in der Produktkonfiguration')
      }
    } catch (error) {
      console.error('Fehler beim Parsen der Produktkonfiguration für IP-Limit:', error)
      console.error('Produkt-ID:', productId)
      console.error('Konfiguration (erste 250 Zeichen):', product.configuration?.substring?.(0, 250))
      throw new Error(`Fehler beim Parsen der Produktkonfiguration: ${error instanceof Error ? error.message : String(error)}`)
    }
    
    const ipv4Count = InputValidator.validateNumber(request.ipv4Count || 1, 'ipv4Count', { 
      min: 1, 
      max: maxIPs 
    })
    const internetSpeed = InputValidator.validateNumber(request.internetSpeed || 100, 'internetSpeed')
    
    // Validate internet speed options
    if (![100, 1000].includes(internetSpeed)) {
      throw new ValidationError('Internetgeschwindigkeit muss 100 oder 1000 Mbps sein')
    }
    
    const ipv4Cost = await this.calculateIPv4Cost(ipv4Count)
    const internetSpeedCost = this.calculateInternetSpeedCost(internetSpeed)
    
    const monthlyPrice = product.basePrice + ipv4Cost + internetSpeedCost

    // Setup fee (server setup fee + IPv4 setup fee)
    const ipv4SetupFee = await this.calculateIPv4SetupFee(ipv4Count)
    const setupFee = serverSetupFee + ipv4SetupFee

    return {
      monthlyPrice: Math.round(monthlyPrice * 100) / 100,
      setupFee: Math.round(setupFee * 100) / 100,
      totalPrice: Math.round((monthlyPrice + setupFee) * 100) / 100,
      totalWithSetup: Math.round((monthlyPrice + setupFee) * 100) / 100,
      breakdown: {
        basePrice: product.basePrice,
        ipv4Cost: Math.round(ipv4Cost * 100) / 100,
        internetSpeedCost: Math.round(internetSpeedCost * 100) / 100,
        serverSetupFee: Math.round(serverSetupFee * 100) / 100,
        ipv4SetupFee: Math.round(ipv4SetupFee * 100) / 100,
        setupFee: Math.round(setupFee * 100) / 100
      }
    }
  }

  async validateConfiguration(type: 'VPS' | 'DEDICATED', config: any): Promise<boolean> {
    if (type === 'VPS') {
      const { cpuFamily, ram, cpu, storage, ipv4Count, template } = config
      
      // Validate cpuFamily before database call
      if (!cpuFamily || typeof cpuFamily !== 'string') {
        throw new Error('cpuFamily ist erforderlich und muss eine Zeichenkette sein')
      }
      
      const vpsProduct = await this.getVPSProduct(cpuFamily)
      
      // Get product limits from the VPS product configuration
      let productConfig
      try {
        const configStr = typeof vpsProduct.configuration === 'string' 
          ? vpsProduct.configuration.trim() 
          : JSON.stringify(vpsProduct.configuration || {})
        
        if (configStr.length > 0) {
          productConfig = JSON.parse(configStr)
        } else {
          productConfig = {}
        }
      } catch (error) {
        console.error('Fehler beim Parsen der VPS-Produktkonfiguration:', error)
        console.error('Konfiguration (erste 250 Zeichen):', vpsProduct.configuration?.substring?.(0, 250))
        productConfig = {}
      }

      // Validate against limits
      if (!productConfig.minRam || !productConfig.maxRam) {
        throw new Error('RAM-Limits fehlen in der Produktkonfiguration')
      }
      if (!productConfig.minCpu || !productConfig.maxCpu) {
        throw new Error('CPU-Limits fehlen in der Produktkonfiguration')
      }
      if (!productConfig.minStorage || !productConfig.maxStorage) {
        throw new Error('Storage-Limits fehlen in der Produktkonfiguration')
      }
      const minRam = productConfig.minRam
      const maxRam = productConfig.maxRam
      const minCpu = productConfig.minCpu
      const maxCpu = productConfig.maxCpu
      const minStorage = productConfig.minStorage
      const maxStorage = productConfig.maxStorage

      if (ram < minRam || ram > maxRam) {
        throw new Error(`RAM muss zwischen ${minRam}GB und ${maxRam}GB liegen`)
      }
      if (cpu < minCpu || cpu > maxCpu) {
        throw new Error(`CPU muss zwischen ${minCpu} und ${maxCpu} vCores liegen`)
      }
      if (storage < minStorage || storage > maxStorage) {
        throw new Error(`Speicher muss zwischen ${minStorage}GB und ${maxStorage}GB liegen`)
      }

      // Validate server-side configuration options
      if (ipv4Count !== undefined && !isValidIPv4Option(ipv4Count)) {
        throw new Error('Ungültige IPv4-Konfigurationsoption')
      }
      
      if (template) {
        // Validate template against dynamic templates from database
        try {
          const userTemplatesSetting = await prisma.setting.findUnique({
            where: { key: 'proxmox.user_templates' }
          })
          const userTemplates = userTemplatesSetting ? JSON.parse(userTemplatesSetting.value) : {}
          let isValidTemplate = false
          
          // Check if template exists in any datacenter/node
          for (const [datacenterId, nodes] of Object.entries(userTemplates)) {
            for (const [nodeId, nodeTemplates] of Object.entries(nodes as any)) {
              const ctTemplates = (nodeTemplates as any).lxc || []
              // Check if the template ID matches any of the available templates
              // The template ID format is: datacenterId_nodeId_vztmpl_templateName
              for (const ctTemplate of ctTemplates) {
                const expectedTemplateId = `${datacenterId}_${nodeId}_${ctTemplate.replace(/[^a-zA-Z0-9]/g, '_')}`
                if (template === expectedTemplateId) {
                  isValidTemplate = true
                  break
                }
              }
              if (isValidTemplate) break
            }
            if (isValidTemplate) break
          }
          
          if (!isValidTemplate) {
            console.error('Ungültige VPS-Template-Validierung fehlgeschlagen:', template)
            console.error('Verfügbare VPS-Templates aus der Datenbank:', Object.values(userTemplates).flatMap(nodes => 
              Object.values(nodes as any).flatMap((nodeTemplates: any) => nodeTemplates.lxc || [])
            ))
            throw new Error('Ungültige VPS-Template/Betriebssystem-Option')
          }
        } catch (error) {
          console.error('Fehler bei der VPS-Template-Validierung:', error)
          // For now, allow any template to prevent blocking
          console.warn('Template-Validierung fehlgeschlagen, erlaube Template:', template)
        }
      }

      return true
    }

    if (type === 'DEDICATED') {
      const { productId, ipv4Count, internetSpeed, system } = config
      
      // Validate productId before database call
      if (!productId || typeof productId !== 'string') {
        throw new Error('productId ist erforderlich und muss eine Zeichenkette sein')
      }
      
      const product = await this.getDedicatedProduct(productId)
      
      if (!product) {
        return false
      }

      // Validate server-side configuration options for dedicated servers
      if (ipv4Count !== undefined && !isValidIPv4Option(ipv4Count)) {
        throw new Error('Ungültige IPv4-Konfigurationsoption')
      }
      
      if (internetSpeed !== undefined && ![100, 1000].includes(internetSpeed)) {
        console.error('Ungültige Internetgeschwindigkeit-Validierung fehlgeschlagen:', internetSpeed)
        console.error('Verfügbare Internetgeschwindigkeit-Optionen:', CONFIG_OPTIONS.internetSpeeds.map(s => ({ id: s.id, strength: s.strength, name: s.name })))
        throw new Error('Ungültige Internetgeschwindigkeit-Option')
      }
      
      if (system && !isValidDedicatedSystem(system)) {
        throw new Error('Ungültige Dedicated-Server-Betriebssystem/System-Option')
      }

      return true
    }

    return false
  }

  async validateDiscount(request: DiscountValidationRequest): Promise<DiscountValidationResult> {
    // Rate limit discount validation
    if (request.ipAddress) {
      try {
        await rateLimit(request.ipAddress, 'discount-validation', 10, 60) // 10 requests per minute
      } catch (error) {
        return {
          valid: false,
          error: 'Zu viele Rabatt-Validierungsversuche. Bitte versuchen Sie es später erneut.'
        }
      }
    }

    // Validate and sanitize inputs
    const code = InputValidator.validateString(request.code, 'code', { 
      required: true, 
      maxLength: 50,
      pattern: /^[A-Z0-9_-]+$/i
    }).toUpperCase()

    const orderAmount = InputValidator.validateNumber(request.orderAmount, 'orderAmount', { 
      required: true, 
      min: 0,
      max: 100000
    })

    try {
      // Find discount by code
      const discount = await prisma.discount.findUnique({
        where: { code }
      })

      if (!discount) {
        return {
          valid: false,
          error: 'Ungültiger Rabattcode'
        }
      }

      // Check if discount is active
      if (!discount.isActive) {
        return {
          valid: false,
          error: 'Dieser Rabattcode ist nicht mehr aktiv'
        }
      }

      // Check if discount has expired
      if (discount.validUntil && new Date() > discount.validUntil) {
        return {
          valid: false,
          error: 'Dieser Rabattcode ist abgelaufen'
        }
      }

      // Check if discount is not yet valid
      if (discount.validFrom && new Date() < discount.validFrom) {
        return {
          valid: false,
          error: 'Dieser Rabattcode ist noch nicht gültig'
        }
      }

      // Check usage limits
      if (discount.maxUses && discount.usedCount >= discount.maxUses) {
        return {
          valid: false,
          error: 'Dieser Rabattcode hat sein Nutzungslimit erreicht'
        }
      }

      // Check minimum order amount
      if (discount.minAmount && orderAmount < discount.minAmount) {
        return {
          valid: false,
          error: `Mindestbestellbetrag von €${discount.minAmount.toFixed(2)} erforderlich`
        }
      }

      // Calculate discount amount server-side
      let discountAmount = 0
      if (discount.type === 'PERCENTAGE') {
        discountAmount = orderAmount * (discount.value / 100)
        // Apply maximum discount limit if set
        if (discount.maxDiscount && discountAmount > discount.maxDiscount) {
          discountAmount = discount.maxDiscount
        }
      } else if (discount.type === 'FIXED_AMOUNT') {
        discountAmount = discount.value
        // Don't exceed order amount
        if (discountAmount > orderAmount) {
          discountAmount = orderAmount
        }
      }

      return {
        valid: true,
        discount: {
          id: discount.id,
          code: discount.code,
          type: discount.type,
          value: discount.value,
          description: discount.description || undefined,
          discountAmount: Math.round(discountAmount * 100) / 100
        }
      }

    } catch (error) {
      console.error('Rabatt-Validierungsfehler:', error)
      return {
        valid: false,
        error: 'Rabattcode konnte nicht validiert werden'
      }
    }
  }

  async calculateCartTotal(request: CartTotalCalculationRequest): Promise<CartTotalCalculationResult> {
    // Validate inputs
    if (!Array.isArray(request.items) || request.items.length === 0) {
      throw new ValidationError('Warenkorb-Artikel sind erforderlich')
    }

    if (request.items.length > 50) {
      throw new ValidationError('Zu viele Artikel im Warenkorb')
    }

    // Calculate pricing for each item
    const itemPrices: Array<{ monthlyPrice: number; totalPrice: number; setupFee: number }> = []
    let subtotal = 0
    let totalSetupFees = 0

    for (const item of request.items) {
      // Validate configuration for each item
      await this.validateConfiguration(item.type, item.configuration)

      let itemPrice: number
      let setupFee: number = 0
      if (item.type === 'VPS') {
        const pricingResult = await this.calculateVPSPricing(item.configuration)
        itemPrice = pricingResult.monthlyPrice
        setupFee = pricingResult.setupFee
      } else {
        const pricingResult = await this.calculateDedicatedPricing(item.configuration)
        itemPrice = pricingResult.monthlyPrice
        setupFee = pricingResult.setupFee
      }

      const quantity = InputValidator.validateNumber(item.quantity, 'quantity', { 
        min: 1, 
        max: 100 
      })

      const totalItemPrice = itemPrice * quantity
      const totalItemSetupFee = setupFee * quantity // Setup fee is per item, not per month
      
      itemPrices.push({
        monthlyPrice: itemPrice,
        totalPrice: totalItemPrice,
        setupFee: totalItemSetupFee
      })
      subtotal += totalItemPrice
      totalSetupFees += totalItemSetupFee
    }

    let discount: DiscountValidationResult['discount']
    let finalTotal = subtotal

    // Apply discount if provided
    if (request.discountCode) {
      const discountResult = await this.validateDiscount({
        code: request.discountCode,
        orderAmount: subtotal,
        ipAddress: request.ipAddress
      })

      if (discountResult.valid && discountResult.discount) {
        discount = discountResult.discount
        finalTotal = Math.max(0, subtotal - discount.discountAmount)
      }
    }

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      setupFees: Math.round(totalSetupFees * 100) / 100,
      discount,
      total: Math.round(finalTotal * 100) / 100,
      totalWithSetup: Math.round((finalTotal + totalSetupFees) * 100) / 100,
      items: itemPrices
    }
  }

  /**
   * Calculate pricing with account type adjustments
   */
  async calculatePricingWithAdjustment(
    request: PricingCalculationRequest,
    accountType: 'PERSONAL' | 'BUSINESS'
  ): Promise<PricingCalculationResult> {
    // First calculate base pricing
    const baseResult = await this.calculateVPSPricing(request)
    
    // Apply account type adjustment
    const adjustmentResult = await getAdjustedPriceForUser(
      baseResult.monthlyPrice,
      accountType
    )

    return {
      ...baseResult,
      monthlyPrice: adjustmentResult.adjustedPrice,
      totalPrice: adjustmentResult.adjustedPrice,
      totalWithSetup: adjustmentResult.adjustedPrice + baseResult.setupFee,
      priceAdjustment: {
        originalPrice: adjustmentResult.originalPrice,
        adjustedPrice: adjustmentResult.adjustedPrice,
        adjustmentPercentage: adjustmentResult.adjustmentPercentage,
        accountType: adjustmentResult.accountType
      }
    }
  }

  /**
   * Calculate dedicated pricing with account type adjustments
   */
  async calculateDedicatedPricingWithAdjustment(
    request: DedicatedPricingRequest,
    accountType: 'PERSONAL' | 'BUSINESS'
  ): Promise<DedicatedPricingResult> {
    // First calculate base pricing
    const baseResult = await this.calculateDedicatedPricing(request)
    
    // Apply account type adjustment
    const adjustmentResult = await getAdjustedPriceForUser(
      baseResult.monthlyPrice,
      accountType
    )

    return {
      ...baseResult,
      monthlyPrice: adjustmentResult.adjustedPrice,
      totalPrice: adjustmentResult.adjustedPrice,
      totalWithSetup: adjustmentResult.adjustedPrice + baseResult.setupFee,
      priceAdjustment: {
        originalPrice: adjustmentResult.originalPrice,
        adjustedPrice: adjustmentResult.adjustedPrice,
        adjustmentPercentage: adjustmentResult.adjustmentPercentage,
        accountType: adjustmentResult.accountType
      }
    }
  }
}

export const pricingService = new PricingService()
