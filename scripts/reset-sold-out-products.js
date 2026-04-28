// Reset all SOLD_OUT products to ACTIVE
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function resetSoldOutProducts() {
  try {
    console.log('🔄 Resetting SOLD_OUT products to ACTIVE...')
    
    const result = await prisma.product.updateMany({
      where: { status: 'SOLD_OUT' },
      data: { status: 'ACTIVE' }
    })
    
    console.log(`✅ Reset ${result.count} products to ACTIVE`)
    
    // List all dedicated products
    const dedicatedProducts = await prisma.product.findMany({
      where: { type: 'DEDICATED' },
      select: {
        id: true,
        name: true,
        status: true,
        basePrice: true
      }
    })
    
    console.log('\n📦 Dedicated Products:')
    dedicatedProducts.forEach(p => {
      console.log(`  - ${p.name}: ${p.status} (€${p.basePrice})`)
    })
    
  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

resetSoldOutProducts()

