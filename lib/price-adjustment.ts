import { prisma } from './prisma'

export interface PriceAdjustmentSettings {
  personalAdjustment: number; // Percentage
  businessAdjustment: number; // Percentage
}

export interface PriceCalculationResult {
  originalPrice: number;
  adjustedPrice: number;
  adjustmentPercentage: number;
  accountType: 'PERSONAL' | 'BUSINESS';
}

/**
 * Get current price adjustment settings from database
 */
export async function getPriceAdjustmentSettings(): Promise<PriceAdjustmentSettings> {
  try {
    const settings = await prisma.setting.findMany({
      where: {
        key: {
          in: ['price_adjustment_personal', 'price_adjustment_business']
        }
      }
    })

    const personalSetting = settings.find(s => s.key === 'price_adjustment_personal')
    const businessSetting = settings.find(s => s.key === 'price_adjustment_business')

    return {
      personalAdjustment: personalSetting ? parseFloat(personalSetting.value) : 0,
      businessAdjustment: businessSetting ? parseFloat(businessSetting.value) : 0
    }
  } catch (error) {
    console.error('Error getting price adjustment settings:', error)
    return { personalAdjustment: 0, businessAdjustment: 0 }
  }
}

/**
 * Calculate adjusted price based on account type
 */
export function calculateAdjustedPrice(
  originalPrice: number, 
  accountType: 'PERSONAL' | 'BUSINESS',
  adjustmentPercentage: number
): PriceCalculationResult {
  const adjustedPrice = originalPrice * (1 + adjustmentPercentage / 100)
  
  return {
    originalPrice,
    adjustedPrice: Math.round(adjustedPrice * 100) / 100, // Round to 2 decimal places
    adjustmentPercentage,
    accountType
  }
}

/**
 * Get adjusted price for a user
 */
export async function getAdjustedPriceForUser(
  originalPrice: number, 
  accountType: 'PERSONAL' | 'BUSINESS'
): Promise<PriceCalculationResult> {
  const settings = await getPriceAdjustmentSettings()
  const adjustmentPercentage = accountType === 'BUSINESS' 
    ? settings.businessAdjustment 
    : settings.personalAdjustment

  return calculateAdjustedPrice(originalPrice, accountType, adjustmentPercentage)
}

/**
 * Update price adjustment settings and log the change
 */
export async function updatePriceAdjustmentSettings(
  personalAdjustment: number,
  businessAdjustment: number,
  changedBy: string,
  reason?: string
): Promise<void> {
  try {
    // Update settings
    await Promise.all([
      prisma.setting.upsert({
        where: { key: 'price_adjustment_personal' },
        update: { value: personalAdjustment.toString() },
        create: {
          key: 'price_adjustment_personal',
          value: personalAdjustment.toString(),
          type: 'NUMBER',
          category: 'pricing',
          label: 'Preisanpassung Privatkunden (%)',
          description: 'Prozentuale Preisanpassung für Privatkunden',
          required: false,
          visible: true
        }
      }),
      prisma.setting.upsert({
        where: { key: 'price_adjustment_business' },
        update: { value: businessAdjustment.toString() },
        create: {
          key: 'price_adjustment_business',
          value: businessAdjustment.toString(),
          type: 'NUMBER',
          category: 'pricing',
          label: 'Preisanpassung Unternehmen (%)',
          description: 'Prozentuale Preisanpassung für Unternehmen',
          required: false,
          visible: true
        }
      })
    ])

    // Log the changes
    const oldSettings = await getPriceAdjustmentSettings()
    
    if (oldSettings.personalAdjustment !== personalAdjustment) {
      await (prisma as any).priceAdjustmentLog.create({
        data: {
          accountType: 'PERSONAL',
          adjustmentType: personalAdjustment > oldSettings.personalAdjustment ? 'INCREASE' : 
                         personalAdjustment < oldSettings.personalAdjustment ? 'DECREASE' : 'RESET',
          oldPercentage: oldSettings.personalAdjustment,
          newPercentage: personalAdjustment,
          changedBy,
          reason
        }
      })
    }

    if (oldSettings.businessAdjustment !== businessAdjustment) {
      await (prisma as any).priceAdjustmentLog.create({
        data: {
          accountType: 'BUSINESS',
          adjustmentType: businessAdjustment > oldSettings.businessAdjustment ? 'INCREASE' : 
                         businessAdjustment < oldSettings.businessAdjustment ? 'DECREASE' : 'RESET',
          oldPercentage: oldSettings.businessAdjustment,
          newPercentage: businessAdjustment,
          changedBy,
          reason
        }
      })
    }
  } catch (error) {
    console.error('Error updating price adjustment settings:', error)
    throw new Error('Fehler beim Aktualisieren der Preisanpassungen')
  }
}

/**
 * Get price adjustment history
 */
export async function getPriceAdjustmentHistory(limit: number = 50) {
  try {
    const history = await (prisma as any).priceAdjustmentLog.findMany({
      take: limit,
      orderBy: { changedAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        }
      }
    })

    return history
  } catch (error) {
    console.error('Error getting price adjustment history:', error)
    return []
  }
}
