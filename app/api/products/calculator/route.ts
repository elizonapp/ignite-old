import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/products/calculator - Get products with pricing data for calculators (public endpoint)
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

    // Include pricing data for calculator use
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
        // Include pricing data for calculators
        basePrice: true,
        ramPricePerGB: true,
        cpuPricePerVCore: true,
        storagePricePer10GB: true,
        // Include other necessary fields
        configuration: true,
        features: true,
        cpuFamily: true,
        createdAt: true,
        updatedAt: true
      }
    })

    // Parse JSON fields for frontend compatibility
    const parsedProducts = products.map((product: any) => {
      let features = product.features;
      let configuration = product.configuration;
      
      try {
        if (typeof product.features === 'string') {
          features = product.features.trim();
          // Try to parse as JSON
          features = features.length > 0 ? JSON.parse(features) : [];
        } else {
          features = product.features;
        }
      } catch (error) {
        console.error(`Error parsing features for product ${product.id}:`, error);
        console.error(`Raw features data:`, product.features);
        features = [];
      }
      
      try {
        if (typeof product.configuration === 'string') {
          const configStr = product.configuration.trim();
          // Try to fix common JSON issues
          if (configStr.length > 0) {
            try {
              configuration = JSON.parse(configStr);
            } catch (parseError) {
              console.error(`Error parsing configuration for product ${product.id} at position 191`);
              console.error(`Raw configuration data (first 200 chars):`, configStr.substring(0, 200));
              configuration = {};
            }
          } else {
            configuration = {};
          }
        } else {
          configuration = product.configuration;
        }
      } catch (error) {
        console.error(`Error parsing configuration for product ${product.id}:`, error);
        configuration = {};
      }
      
      return {
        ...product,
        features,
        configuration
      };
    })

    return NextResponse.json({ 
      success: true, 
      products: parsedProducts 
    })
  } catch (error) {
    console.error('Get calculator products error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}
