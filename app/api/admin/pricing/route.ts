import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { SettingsService } from '@/lib/services/settings'
import { Product } from '@/lib/types/products'

const ProductStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE'
} as const

const ProductType = {
  VPS: 'VPS'
} as const

export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    // Get VPS limits and pricing from settings
    const vpsSettings = await SettingsService.getVPSLimits()
    
    const products = await prisma.product.findMany({
      where: {
        type: ProductType.VPS,
        status: ProductStatus.ACTIVE,
        cpuFamily: { not: null },
        ramPricePerGB: { not: null },
        cpuPricePerVCore: { not: null },
        storagePricePer10GB: { not: null }
      },
      orderBy: { createdAt: 'asc' }
    })

    // If no products exist, create default ones using settings
    if (products.length === 0) {
      const defaultProducts = [
        {
          name: 'Intel Xeon VPS',
          type: ProductType.VPS,
          category: 'vps',
          description: 'Reliable Intel Xeon CPUs for general purpose VPS servers',
          status: ProductStatus.ACTIVE,
          basePrice: 3.8,
          configuration: JSON.stringify({
            type: 'VPS',
            virtualization: ['LXC', 'KVM'],
            minRam: vpsSettings.minRam,
            maxRam: vpsSettings.maxRam,
            minCpu: vpsSettings.minCpu,
            maxCpu: vpsSettings.maxCpu,
            minStorage: vpsSettings.minStorage,
            maxStorage: vpsSettings.maxStorage
          }),
          features: JSON.stringify([
            'CPU: Intel Xeon',
            'Flexible RAM',
            'Flexible Storage',
            '24/7 Support'
          ]),
          cpuFamily: 'intel-xeon',
          ramPricePerGB: vpsSettings.ramPricePerGB,
          cpuPricePerVCore: vpsSettings.cpuPricePerVCore,
          storagePricePer10GB: vpsSettings.storagePricePer10GB
        },
        {
          name: 'Intel Xeon Gold VPS',
          type: ProductType.VPS,
          category: 'vps',
          description: 'Premium Intel Xeon Gold CPUs for enterprise-grade performance',
          status: ProductStatus.ACTIVE,
          basePrice: 4.1,
          configuration: JSON.stringify({
            type: 'VPS',
            virtualization: ['LXC', 'KVM'],
            minRam: vpsSettings.minRam,
            maxRam: Math.min(vpsSettings.maxRam * 2, 64), // Allow higher for premium
            minCpu: vpsSettings.minCpu,
            maxCpu: Math.min(vpsSettings.maxCpu * 2, 16), // Allow higher for premium
            minStorage: vpsSettings.minStorage,
            maxStorage: Math.min(vpsSettings.maxStorage * 2, 2000) // Allow higher for premium
          }),
          features: JSON.stringify([
            'CPU: Intel Xeon Gold',
            'Flexible RAM',
            'Flexible Storage',
            'Priority Support'
          ]),
          cpuFamily: 'intel-xeon-gold',
          ramPricePerGB: vpsSettings.ramPricePerGB * 1.27, // Premium pricing
          cpuPricePerVCore: vpsSettings.cpuPricePerVCore * 1.14,
          storagePricePer10GB: vpsSettings.storagePricePer10GB * 1.25
        },
        {
          name: 'AMD EPYC VPS',
          type: ProductType.VPS,
          category: 'vps',
          description: 'High performance AMD EPYC CPUs for compute-intensive workloads',
          status: ProductStatus.ACTIVE,
          basePrice: 4.5,
          configuration: JSON.stringify({
            type: 'VPS',
            virtualization: ['LXC', 'KVM'],
            minRam: Math.max(vpsSettings.minRam, 2), // EPYC minimum is 2GB
            maxRam: Math.min(vpsSettings.maxRam * 4, 128), // Allow much higher for EPYC
            minCpu: vpsSettings.minCpu,
            maxCpu: Math.min(vpsSettings.maxCpu * 4, 32), // Allow much higher for EPYC
            minStorage: Math.max(vpsSettings.minStorage, 20), // EPYC minimum is 20GB
            maxStorage: Math.min(vpsSettings.maxStorage * 5, 5000) // Allow much higher for EPYC
          }),
          features: JSON.stringify([
            'CPU: AMD EPYC',
            'High-Performance RAM',
            'NVMe Storage',
            'Premium Support'
          ]),
          cpuFamily: 'amd-epyc',
          ramPricePerGB: vpsSettings.ramPricePerGB * 1.17, // Competitive pricing
          cpuPricePerVCore: vpsSettings.cpuPricePerVCore * 1.29,
          storagePricePer10GB: vpsSettings.storagePricePer10GB * 1.5
        }
      ]

      await prisma.product.createMany({ data: defaultProducts })

      const newProducts = await prisma.product.findMany({
        where: {
          type: ProductType.VPS,
          status: ProductStatus.ACTIVE,
          cpuFamily: { not: null }
        },
        orderBy: { createdAt: 'asc' }
      })

      // Transform to pricing plans format for backward compatibility
      interface Product {
        id: string | unknown
        name: string
        type: string
        category: string
        description: string
        status: string
        basePrice: number
        configuration: string
        features: string
        cpuFamily: string
        ramPricePerGB: number
        cpuPricePerVCore: number
        storagePricePer10GB: number
        createdAt: Date
        updatedAt: Date
      }

      interface PricingPlan {
        id: string | unknown
        cpuFamily: string
        name: string
        description: string
        basePrice: number
        ramPricePerGB: number
        cpuPricePerVCore: number
        storagePricePer10GB: number
        isActive: boolean
        createdAt: Date
        updatedAt: Date
      }

      const pricingPlans: PricingPlan[] = (newProducts as Product[]).map((product: Product): PricingPlan => ({
        id: product.id,
        cpuFamily: product.cpuFamily,
        name: product.name,
        description: product.description,
        basePrice: product.basePrice,
        ramPricePerGB: product.ramPricePerGB,
        cpuPricePerVCore: product.cpuPricePerVCore,
        storagePricePer10GB: product.storagePricePer10GB,
        isActive: product.status === 'ACTIVE',
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      }))

      return NextResponse.json({ products: newProducts, pricingPlans })
    }

    // Transform existing products to pricing plans format for backward compatibility
    interface Product {
      id: string | unknown
      name: string
      type: string
      category: string
      description: string
      status: string
      basePrice: number
      configuration: string
      features: string
      cpuFamily: string
      ramPricePerGB: number
      cpuPricePerVCore: number
      storagePricePer10GB: number
      createdAt: Date
      updatedAt: Date
    }

    interface PricingPlan {
      id: string | unknown
      cpuFamily: string
      name: string
      description: string
      basePrice: number
      ramPricePerGB: number
      cpuPricePerVCore: number
      storagePricePer10GB: number
      // IPv4 pricing is now handled through settings system
      configuration: string
      isActive: boolean
      createdAt: Date
      updatedAt: Date
    }

    const pricingPlans: PricingPlan[] = products.map((product: any): PricingPlan => ({
      id: product.id,
      cpuFamily: product.cpuFamily,
      name: product.name,
      description: product.description,
      basePrice: product.basePrice,
      ramPricePerGB: product.ramPricePerGB,
      cpuPricePerVCore: product.cpuPricePerVCore,
      storagePricePer10GB: product.storagePricePer10GB,
      // IPv4 pricing is now handled through settings system
      configuration: product.configuration || '{}',
      isActive: product.status === 'ACTIVE',
      createdAt: product.createdAt,
      updatedAt: product.updatedAt
    }))

    return NextResponse.json({ products, pricingPlans })
  } catch (error) {
    console.error('Get products error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

export const PUT = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { cpuFamily, name, description, basePrice, ramPricePerGB, cpuPricePerVCore, storagePricePer10GB, isActive, configuration } = await request.json()

    console.log('Received VPS pricing update:', { cpuFamily, name, configuration });

    if (!cpuFamily) {
      return NextResponse.json(
        { error: 'CPU family is required' },
        { status: 400 }
      )
    }

    const existingProduct = await prisma.product.findFirst({
      where: { 
        cpuFamily,
        type: ProductType.VPS
      }
    })

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Product with this CPU family not found' },
        { status: 404 }
      )
    }

    // Parse existing configuration
    let existingConfig = {};
    if (existingProduct.configuration) {
      try {
        existingConfig = typeof existingProduct.configuration === 'string' 
          ? JSON.parse(existingProduct.configuration) 
          : existingProduct.configuration;
      } catch (error) {
        console.warn('Failed to parse existing configuration:', error);
      }
    }

    // Merge new configuration with existing
    const mergedConfig = {
      ...existingConfig,
      ...(configuration || {})
    };

    const updatedProduct = await prisma.product.update({
      where: { id: existingProduct.id },
      data: {
        name: name || undefined,
        description: description || undefined,
        basePrice: basePrice !== undefined ? basePrice : undefined,
        ramPricePerGB: ramPricePerGB !== undefined ? ramPricePerGB : undefined,
        cpuPricePerVCore: cpuPricePerVCore !== undefined ? cpuPricePerVCore : undefined,
        storagePricePer10GB: storagePricePer10GB !== undefined ? storagePricePer10GB : undefined,
        // IPv4 pricing is now handled through settings system
        status: isActive !== undefined ? (isActive ? ProductStatus.ACTIVE : ProductStatus.INACTIVE) : undefined,
        configuration: configuration ? JSON.stringify(mergedConfig) : undefined,
        updatedAt: new Date()
      } as any
    })

    console.log('VPS product updated successfully:', updatedProduct);

    return NextResponse.json({
      message: 'Product updated successfully',
      success: true,
      product: updatedProduct
    })
  } catch (error) {
    console.error('Update product error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { cpuFamily, name, description, basePrice, ramPricePerGB, cpuPricePerVCore, storagePricePer10GB, isActive } = await request.json()

    if (!cpuFamily || !name) {
      return NextResponse.json(
        { error: 'CPU family and name are required' },
        { status: 400 }
      )
    }

    const existingProduct = await prisma.product.findFirst({
      where: { 
        cpuFamily,
        type: ProductType.VPS
      }
    })

    if (existingProduct) {
      return NextResponse.json(
        { error: 'Product with this CPU family already exists' },
        { status: 409 }
      )
    }

    const newProduct = await prisma.product.create({
      data: {
        name,
        type: ProductType.VPS,
        category: 'vps',
        description: description || `${name} VPS servers`,
        status: isActive !== undefined ? (isActive ? ProductStatus.ACTIVE : ProductStatus.INACTIVE) : ProductStatus.ACTIVE,
        basePrice: basePrice || 0,
        configuration: JSON.stringify({
          type: 'VPS',
          virtualization: ['LXC', 'KVM'],
          minRam: 1,
          maxRam: 32,
          minCpu: 1,
          maxCpu: 8,
          minStorage: 10,
          maxStorage: 1000
        }),
        features: JSON.stringify([
          `CPU: ${name}`,
          'Flexible RAM',
          'Flexible Storage',
          '24/7 Support'
        ]),
        cpuFamily,
        ramPricePerGB: ramPricePerGB || 0,
        cpuPricePerVCore: cpuPricePerVCore || 0,
        storagePricePer10GB: storagePricePer10GB || 0
      }
    })

    return NextResponse.json({
      message: 'Product created successfully',
      product: newProduct
    }, { status: 201 })
  } catch (error) {
    console.error('Create product error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

export const DELETE = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const cpuFamily = searchParams.get('cpuFamily')

    if (!cpuFamily) {
      return NextResponse.json(
        { error: 'CPU family is required' },
        { status: 400 }
      )
    }

    const existingProduct = await prisma.product.findFirst({
      where: { 
        cpuFamily,
        type: ProductType.VPS
      }
    })

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Product with this CPU family not found' },
        { status: 404 }
      )
    }

    await prisma.product.update({
      where: { id: existingProduct.id },
      data: { status: ProductStatus.INACTIVE }
    })

    return NextResponse.json({
      message: 'Product deleted successfully'
    })
  } catch (error) {
    console.error('Delete product error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})
