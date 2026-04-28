import { prisma } from './prisma'

export interface VerificationLimitInfo {
  currentLimit: number;
  maxLimit: number;
  isVerified: boolean;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'UNDER_REVIEW';
  accountType: 'PERSONAL' | 'BUSINESS';
  requiredDocuments: string[];
  missingDocuments: string[];
}

/**
 * Get verification limit information for a user
 */
export async function getVerificationLimitInfo(userId: string): Promise<VerificationLimitInfo> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      throw new Error('Benutzer nicht gefunden')
    }

    // Get verification documents and business details separately
    const verificationDocuments = await (prisma as any).verificationDocument.findMany({
      where: { userId }
    })
    
    const businessDetails = await (prisma as any).businessDetails.findUnique({
      where: { userId }
    })

    const isVerified = (user as any).verificationStatus === 'VERIFIED'
    const maxLimit = isVerified ? 10000 : 250

    // Determine required documents based on account type
    let requiredDocuments: string[] = []
    let missingDocuments: string[] = []

    if ((user as any).accountType === 'BUSINESS') {
      requiredDocuments = ['ID_CARD', 'GEWERBEANMELDUNG']
      
      // Add additional required documents based on business type
      if (businessDetails) {
        if (businessDetails.hasHandelsregister) {
          requiredDocuments.push('HANDELSREGISTER')
        }
        if (businessDetails.isSociety) {
          requiredDocuments.push('PARTNERSHIP_CONTRACT')
        }
        if (businessDetails.isRegisteredVerein) {
          requiredDocuments.push('VEREINSREGISTER')
        }
        if (!businessDetails.isRegisteredVerein && businessDetails.businessType === 'VEREIN') {
          requiredDocuments.push('FOUNDATION_PROTOCOL')
        }
        if (businessDetails.isAuthorizedPerson) {
          requiredDocuments.push('AUTHORIZATION_LETTER')
        }
      }
    } else {
      // Personal account - only require ID card if balance exceeds 250€
      if ((user as any).balance > 250) {
        requiredDocuments = ['ID_CARD']
      }
    }

    // Check which documents are missing
    const uploadedDocumentTypes = verificationDocuments
      .filter((doc: any) => doc.status === 'VERIFIED')
      .map((doc: any) => doc.documentType)

    missingDocuments = requiredDocuments.filter(
      docType => !uploadedDocumentTypes.includes(docType)
    )

    return {
      currentLimit: (user as any).verificationLimit,
      maxLimit,
      isVerified,
      verificationStatus: (user as any).verificationStatus,
      accountType: (user as any).accountType,
      requiredDocuments,
      missingDocuments
    }
  } catch (error) {
    console.error('Error getting verification limit info:', error)
    // Preserve original error message if it's more specific
    if (error instanceof Error && error.message !== 'Fehler beim Abrufen der Verifizierungsinformationen') {
      throw new Error(`Fehler beim Abrufen der Verifizierungsinformationen: ${error.message}`)
    }
    throw new Error('Fehler beim Abrufen der Verifizierungsinformationen')
  }
}

/**
 * Check if user can perform a transaction with given amount
 */
export async function canPerformTransaction(
  userId: string, 
  amount: number,
  transactionType: 'BALANCE_INCREASE' | 'DIRECT_PAYMENT' = 'BALANCE_INCREASE'
): Promise<{ allowed: boolean; reason?: string; currentLimit: number }> {
  try {
    const limitInfo = await getVerificationLimitInfo(userId)

    // Direct payments (without balance increase) have no limit
    if (transactionType === 'DIRECT_PAYMENT') {
      return { allowed: true, currentLimit: limitInfo.currentLimit }
    }

    // For balance increases, check against verification limit
    const newBalance = limitInfo.currentLimit + amount
    if (newBalance > limitInfo.maxLimit && !limitInfo.isVerified) {
      return {
        allowed: false,
        reason: `Verifizierung erforderlich. Aktuelles Limit: €${limitInfo.currentLimit}, Maximum: €${limitInfo.maxLimit}`,
        currentLimit: limitInfo.currentLimit
      }
    }

    return { allowed: true, currentLimit: limitInfo.currentLimit }
  } catch (error) {
    console.error('Error checking transaction permission:', error)
    return { allowed: false, reason: 'Fehler bei der Limitprüfung', currentLimit: 0 }
  }
}

/**
 * Update user verification status
 */
export async function updateVerificationStatus(
  userId: string,
  status: 'VERIFIED' | 'REJECTED' | 'UNDER_REVIEW',
  verifiedBy: string,
  reason?: string
): Promise<void> {
  try {
    const updateData: any = {
      verificationStatus: status as any,
      updatedAt: new Date()
    }

    // If verified, increase limit to maximum
    if (status === 'VERIFIED') {
      updateData.verificationLimit = 10000
    }

    await (prisma as any).user.update({
      where: { id: userId },
      data: updateData
    })

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId,
        title: 'Verifizierungsstatus aktualisiert',
        message: status === 'VERIFIED' 
          ? 'Ihr Konto wurde erfolgreich verifiziert. Ihr Limit wurde auf €10.000 erhöht.'
          : status === 'REJECTED'
          ? `Ihre Verifizierung wurde abgelehnt.${reason ? ' Grund: ' + reason : ''}`
          : 'Ihre Verifizierung wird derzeit geprüft.',
        type: status === 'VERIFIED' ? 'SUCCESS' : status === 'REJECTED' ? 'ERROR' : 'INFO'
      }
    })
  } catch (error) {
    console.error('Error updating verification status:', error)
    throw new Error('Fehler beim Aktualisieren des Verifizierungsstatus')
  }
}

/**
 * Check if user needs to upload documents
 */
export async function needsDocumentUpload(userId: string): Promise<boolean> {
  try {
    const limitInfo = await getVerificationLimitInfo(userId)
    return limitInfo.missingDocuments.length > 0
  } catch (error) {
    console.error('Error checking document upload requirement:', error)
    return false
  }
}

/**
 * Get verification statistics for admin
 */
export async function getVerificationStatistics() {
  try {
    const stats = await (prisma as any).user.groupBy({
      by: ['accountType', 'verificationStatus'],
      _count: {
        id: true
      }
    })

    const totalUsers = await (prisma as any).user.count()
    const verifiedUsers = await (prisma as any).user.count({
      where: { verificationStatus: 'VERIFIED' }
    })
    const pendingVerifications = await (prisma as any).user.count({
      where: { verificationStatus: 'PENDING' }
    })
    const underReview = await (prisma as any).user.count({
      where: { verificationStatus: 'UNDER_REVIEW' }
    })

    return {
      totalUsers,
      verifiedUsers,
      pendingVerifications,
      underReview,
      verificationRate: totalUsers > 0 ? (verifiedUsers / totalUsers) * 100 : 0,
      breakdown: stats
    }
  } catch (error) {
    console.error('Error getting verification statistics:', error)
    return {
      totalUsers: 0,
      verifiedUsers: 0,
      pendingVerifications: 0,
      underReview: 0,
      verificationRate: 0,
      breakdown: []
    }
  }
}
