import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Development only - reset product status
export async function POST(request: NextRequest) {
  // Only allow in development
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Only available in development' }, { status: 403 })
  }

  try {
    const { productId } = await request.json()

    if (!productId) {
      return NextResponse.json({ error: 'Product ID required' }, { status: 400 })
    }

    // Reset product status to ACTIVE
    const product = await prisma.product.update({
      where: { id: productId },
      data: { status: 'ACTIVE' }
    })

    console.log(`✅ Product ${productId} (${product.name}) reset to ACTIVE`)

    return NextResponse.json({
      success: true,
      message: `Product ${product.name} reset to ACTIVE`,
      product: {
        id: product.id,
        name: product.name,
        status: product.status
      }
    })

  } catch (error) {
    console.error('Reset product status error:', error)
    return NextResponse.json(
      { 
        error: 'Failed to reset product status', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      }, 
      { status: 500 }
    )
  }
}

// GET: List all SOLD_OUT products
export async function GET(request: NextRequest) {
  // Only allow in development
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Only available in development' }, { status: 403 })
  }

  try {
    const soldOutProducts = await prisma.product.findMany({
      where: { status: 'SOLD_OUT' },
      select: {
        id: true,
        name: true,
        type: true,
        status: true,
        basePrice: true
      }
    })

    return NextResponse.json({
      success: true,
      count: soldOutProducts.length,
      products: soldOutProducts
    })

  } catch (error) {
    console.error('Get sold out products error:', error)
    return NextResponse.json(
      { 
        error: 'Failed to get products', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      }, 
      { status: 500 }
    )
  }
}

