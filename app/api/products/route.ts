import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAdmin } from '@/lib/middleware'

// GET /api/products - Get all products (public endpoint for product information, no pricing)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') // VPS, DEDICATED, ADDON
    const activeOnly = searchParams.get('active') !== 'false' // Default to true

    const whereClause: any = {}
    
    if (activeOnly) {
      whereClause.status = 'ACTIVE'
    }
    
    if (type) {
      whereClause.type = type
    }

    // SECURITY FIX: Remove sensitive pricing data from public endpoint
    const products = await prisma.product.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        type: true,
        category: true,
        description: true,
        status: true,
        // SECURITY FIX: Remove pricing data from public endpoint
        configuration: true,
        features: true,
        cpuFamily: true,
        // SECURITY FIX: Remove sensitive pricing fields
        createdAt: true,
        updatedAt: true
      }
    })

    // Parse JSON fields for frontend compatibility
    const parsedProducts = products.map((product: any) => ({
      ...product,
      features: typeof product.features === 'string' ? JSON.parse(product.features) : product.features,
      configuration: typeof product.configuration === 'string' ? JSON.parse(product.configuration) : product.configuration
    }))

    return NextResponse.json({ 
      success: true, 
      products: parsedProducts 
    })
  } catch (error) {
    console.error('Get products error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}

// POST /api/products - Create new product (admin only)
export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const {
      name,
      type,
      category,
      description,
      basePrice,
      configuration,
      features = [],
      status = 'ACTIVE'
    } = await request.json()

    if (!name || !type || !category || !description || basePrice === undefined) {
      return NextResponse.json(
        { error: 'Erforderliche Felder fehlen' },
        { status: 400 }
      )
    }

    const product = await prisma.product.create({
      data: {
        name,
        type,
        category,
        description,
        basePrice,
        configuration: JSON.stringify(configuration || {}),
        features: JSON.stringify(features || []),
        status
      }
    })

    return NextResponse.json({
      success: true,
      product
    })

  } catch (error) {
    console.error('Create product error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// PUT /api/products - Update product (admin only)
export const PUT = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const {
      id,
      name,
      type,
      category,
      description,
      basePrice,
      configuration,
      features,
      status
    } = await request.json()

    if (!id) {
      return NextResponse.json(
        { error: 'Produkt-ID ist erforderlich' },
        { status: 400 }
      )
    }

    const updateData: any = {}
    if (name !== undefined) updateData.name = name
    if (type !== undefined) updateData.type = type
    if (category !== undefined) updateData.category = category
    if (description !== undefined) updateData.description = description
    if (basePrice !== undefined) updateData.basePrice = basePrice
    if (configuration !== undefined) updateData.configuration = JSON.stringify(configuration)
    if (features !== undefined) updateData.features = JSON.stringify(features)
    if (status !== undefined) updateData.status = status

    const product = await prisma.product.update({
      where: { id },
      data: updateData
    })

    return NextResponse.json({
      success: true,
      product
    })

  } catch (error) {
    console.error('Update product error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// DELETE /api/products - Delete product (admin only)
export const DELETE = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Produkt-ID ist erforderlich' },
        { status: 400 }
      )
    }

    // Check if product is in use by any services
    const servicesCount = await prisma.service.findMany({
      where: { productId: id }
    }).then((services: any[]) => services.length)

    if (servicesCount > 0) {
      return NextResponse.json(
        { error: 'Produkt kann nicht gelöscht werden, da es von Diensten verwendet wird' },
        { status: 400 }
      )
    }

    // Instead of deleting, we'll mark as inactive to preserve data integrity
    const product = await prisma.product.update({
      where: { id },
      data: { status: 'INACTIVE' }
    })

    return NextResponse.json({
      success: true,
      message: 'Produkt erfolgreich deaktiviert',
      product
    })

  } catch (error) {
    console.error('Delete product error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})