import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { SettingsService } from '@/lib/services/settings'

export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const products = await prisma.product.findMany({
      orderBy: { createdAt: 'desc' }
    })

    // Parse JSON fields for frontend compatibility
    const parsedProducts = products.map((product: any) => ({
      ...product,
      features: typeof product.features === 'string' ? JSON.parse(product.features) : product.features,
      configuration: typeof product.configuration === 'string' ? JSON.parse(product.configuration) : product.configuration
    }))

    return NextResponse.json({ products: parsedProducts })
  } catch (error) {
    console.error('Get products error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { name, type, category, description, basePrice, configuration, features } = await request.json()

    if (!name || !type || !basePrice) {
      return NextResponse.json(
        { error: 'Name, Typ und Grundpreis sind erforderlich' },
        { status: 400 }
      )
    }

    // Get product defaults from settings
    const productDefaults = await SettingsService.getProductDefaults()

    const product = await prisma.product.create({
      data: {
        name,
        type,
        category: category || 'General',
        description: description || '',
        basePrice,
        configuration: JSON.stringify(configuration || {}),
        features: JSON.stringify(features || []),
        status: productDefaults.defaultStatus || 'ACTIVE'
      }
    })

    return NextResponse.json({
      message: 'Product created successfully',
      product: {
        ...product,
        features: typeof product.features === 'string' ? JSON.parse(product.features) : product.features,
        configuration: typeof product.configuration === 'string' ? JSON.parse(product.configuration) : product.configuration
      }
    })
  } catch (error) {
    console.error('Create product error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

export const PUT = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { id, name, type, category, description, basePrice, configuration, features, status } = await request.json()

    if (!id) {
      return NextResponse.json(
        { error: 'Product ID is required' },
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

    console.log('Updating product with data:', updateData)

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: updateData
    })

    console.log('Product updated successfully:', updatedProduct)

    return NextResponse.json({
      message: 'Product updated successfully',
      product: {
        ...updatedProduct,
        features: typeof updatedProduct.features === 'string' ? JSON.parse(updatedProduct.features) : updatedProduct.features,
        configuration: typeof updatedProduct.configuration === 'string' ? JSON.parse(updatedProduct.configuration) : updatedProduct.configuration
      }
    })
  } catch (error) {
    console.error('Update product error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})