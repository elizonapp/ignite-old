import { prisma } from './prisma'

export interface AccountUpgradeInfo {
  canUpgrade: boolean;
  reason?: string;
  hasPendingRequest: boolean;
  currentAccountType: 'PERSONAL' | 'BUSINESS';
  upgradeRequest?: {
    id: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
    requestedAt: Date;
    reviewedAt?: Date;
    rejectionReason?: string;
    notes?: string;
  };
}

/**
 * Check if user can request account upgrade
 */
export async function canRequestAccountUpgrade(userId: string): Promise<AccountUpgradeInfo> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return {
        canUpgrade: false,
        reason: 'Benutzer nicht gefunden',
        hasPendingRequest: false,
        currentAccountType: 'PERSONAL'
      }
    }

    // Check for existing upgrade request FIRST (before checking accountType)
    const upgradeRequest = await (prisma as any).accountUpgradeRequest.findUnique({
      where: { userId }
    })

    // If user has pending upgrade request, return that info
    if (upgradeRequest) {
      return {
        canUpgrade: upgradeRequest.status === 'REJECTED' || upgradeRequest.status === 'CANCELLED', // Can upgrade again if rejected or cancelled
        reason: upgradeRequest.status === 'PENDING' 
          ? 'Ein Upgrade-Antrag ist bereits eingereicht'
          : upgradeRequest.status === 'REJECTED'
          ? 'Upgrade wurde abgelehnt. Sie können einen neuen Antrag stellen.'
          : upgradeRequest.status === 'CANCELLED'
          ? 'Upgrade wurde storniert. Sie können einen neuen Antrag stellen.'
          : upgradeRequest.status === 'APPROVED'
          ? 'Upgrade wurde genehmigt'
          : 'Ein Upgrade-Antrag existiert bereits',
        hasPendingRequest: upgradeRequest.status === 'PENDING',
        currentAccountType: (user as any).accountType, // Use actual account type
        upgradeRequest: {
          id: upgradeRequest.id,
          status: upgradeRequest.status,
          requestedAt: upgradeRequest.requestedAt,
          reviewedAt: upgradeRequest.reviewedAt || undefined,
          rejectionReason: upgradeRequest.rejectionReason || undefined,
          notes: upgradeRequest.notes || undefined
        }
      }
    }

    // Can't upgrade if already business account (and no upgrade request exists)
    if ((user as any).accountType === 'BUSINESS') {
      return {
        canUpgrade: false,
        reason: 'Konto ist bereits ein Unternehmenskonto',
        hasPendingRequest: false,
        currentAccountType: 'BUSINESS'
      }
    }

    return {
      canUpgrade: true,
      hasPendingRequest: false,
      currentAccountType: 'PERSONAL'
    }
  } catch (error) {
    console.error('Error checking account upgrade eligibility:', error)
    return {
      canUpgrade: false,
      reason: 'Fehler beim Überprüfen der Upgrade-Berechtigung',
      hasPendingRequest: false,
      currentAccountType: 'PERSONAL'
    }
  }
}

/**
 * Request account upgrade from personal to business
 */
export async function requestAccountUpgrade(userId: string): Promise<{ success: boolean; message: string; requestId?: string }> {
  try {
    console.log('Starting account upgrade request for user:', userId)
    
    // First check if user can upgrade
    const upgradeInfo = await canRequestAccountUpgrade(userId)
    console.log('Upgrade info:', upgradeInfo)
    
    if (!upgradeInfo.canUpgrade) {
      console.log('Cannot upgrade, reason:', upgradeInfo.reason)
      return {
        success: false,
        message: upgradeInfo.reason || 'Upgrade nicht möglich'
      }
    }

    console.log('Creating upgrade request...')
    // Create upgrade request
    const upgradeRequest = await (prisma as any).accountUpgradeRequest.create({
      data: {
        userId,
        status: 'PENDING'
      }
    })
    console.log('Upgrade request created:', upgradeRequest.id)

    console.log('Creating notification...')
    // Create notification for user
    await prisma.notification.create({
      data: {
        userId,
        title: 'Kontoupgradierung beantragt',
        message: 'Ihr Antrag auf Upgradierung zu einem Geschäftskonto wurde eingereicht und wird von unserem Team geprüft.',
        type: 'INFO'
      }
    })
    console.log('Notification created')

    return {
      success: true,
      message: 'Upgrade-Antrag erfolgreich eingereicht',
      requestId: upgradeRequest.id
    }
  } catch (error) {
    console.error('Error requesting account upgrade:', error)
    console.error('Error details:', {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    })
    return {
      success: false,
      message: 'Fehler beim Einreichen des Upgrade-Antrags'
    }
  }
}

/**
 * Cancel pending upgrade request
 */
export async function cancelAccountUpgrade(userId: string): Promise<{ success: boolean; message: string }> {
  try {
    const upgradeRequest = await (prisma as any).accountUpgradeRequest.findUnique({
      where: { userId }
    })

    if (!upgradeRequest) {
      return {
        success: false,
        message: 'Kein Upgrade-Antrag gefunden'
      }
    }

    if (upgradeRequest.status !== 'PENDING') {
      return {
        success: false,
        message: 'Upgrade-Antrag kann nur im ausstehenden Status storniert werden'
      }
    }

    await (prisma as any).accountUpgradeRequest.update({
      where: { id: upgradeRequest.id },
      data: {
        status: 'CANCELLED',
        reviewedAt: new Date()
      }
    })

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId,
        title: 'Upgrade-Antrag storniert',
        message: 'Ihr Antrag auf Kontoupgradierung wurde storniert.',
        type: 'INFO'
      }
    })

    return {
      success: true,
      message: 'Upgrade-Antrag erfolgreich storniert'
    }
  } catch (error) {
    console.error('Error cancelling account upgrade:', error)
    return {
      success: false,
      message: 'Fehler beim Stornieren des Upgrade-Antrags'
    }
  }
}

/**
 * Admin: Review account upgrade request
 */
export async function reviewAccountUpgrade(
  requestId: string,
  status: 'APPROVED' | 'REJECTED',
  reviewedBy: string,
  rejectionReason?: string,
  notes?: string
): Promise<{ success: boolean; message: string }> {
  try {
    const upgradeRequest = await (prisma as any).accountUpgradeRequest.findUnique({
      where: { id: requestId },
      include: {
        user: true
      }
    })

    if (!upgradeRequest) {
      return {
        success: false,
        message: 'Upgrade-Antrag nicht gefunden'
      }
    }

    if (upgradeRequest.status !== 'PENDING') {
      return {
        success: false,
        message: 'Upgrade-Antrag ist nicht mehr ausstehend'
      }
    }

    if (status === 'REJECTED' && !rejectionReason) {
      return {
        success: false,
        message: 'Ablehnungsgrund ist bei Ablehnung erforderlich'
      }
    }

    // Update upgrade request
    await (prisma as any).accountUpgradeRequest.update({
      where: { id: requestId },
      data: {
        status,
        reviewedAt: new Date(),
        reviewedBy,
        rejectionReason: rejectionReason || null,
        notes: notes || null
      }
    })

    // If approved, upgrade the account
    if (status === 'APPROVED') {
      await (prisma as any).user.update({
        where: { id: upgradeRequest.userId },
        data: {
          accountType: 'BUSINESS' as any,
          verificationStatus: 'VERIFIED' as any,
          updatedAt: new Date()
        }
      })

      // Create notification for user
      await prisma.notification.create({
        data: {
          userId: upgradeRequest.userId,
          title: 'Kontoupgradierung genehmigt',
          message: 'Ihr Antrag auf Upgradierung zu einem Geschäftskonto wurde genehmigt. Sie können nun Geschäftsdetails eingeben und Unternehmensdokumente hochladen.',
          type: 'SUCCESS'
        }
      })
    } else {
      // Create notification for rejection
      await prisma.notification.create({
        data: {
          userId: upgradeRequest.userId,
          title: 'Kontoupgradierung abgelehnt',
          message: `Ihr Antrag auf Kontoupgradierung wurde abgelehnt. Grund: ${rejectionReason}`,
          type: 'ERROR'
        }
      })
    }

    return {
      success: true,
      message: status === 'APPROVED' ? 'Upgrade genehmigt und Konto aktualisiert' : 'Upgrade abgelehnt'
    }
  } catch (error) {
    console.error('Error reviewing account upgrade:', error)
    return {
      success: false,
      message: 'Fehler beim Überprüfen des Upgrade-Antrags'
    }
  }
}

/**
 * Get all upgrade requests for admin (optionally filter by status)
 */
export async function getPendingUpgradeRequests(status?: string) {
  try {
    const whereClause: any = {}
    
    // If status provided, filter by it
    if (status && status !== 'ALL') {
      whereClause.status = status
    }
    
    const requests = await (prisma as any).accountUpgradeRequest.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            createdAt: true,
            accountType: true,
            verificationStatus: true as any,
            balance: true
          }
        }
      },
      orderBy: {
        requestedAt: 'asc'
      }
    })

    // Load documents for each request
    const requestsWithDocuments = await Promise.all(
      requests.map(async (request: any) => {
        const documents = await prisma.verificationDocument.findMany({
          where: {
            userId: request.userId,
            verificationType: 'ACCOUNT_UPGRADE'
          },
          select: {
            id: true,
            documentType: true,
            fileName: true,
            fileSize: true,
            status: true,
            uploadedAt: true,
            rejectionReason: true
          },
          orderBy: {
            uploadedAt: 'desc'
          }
        })

        return {
          ...request,
          documents
        }
      })
    )

    return requestsWithDocuments
  } catch (error) {
    console.error('Error getting pending upgrade requests:', error)
    return []
  }
}

/**
 * Get upgrade request statistics
 */
export async function getUpgradeRequestStatistics() {
  try {
    const stats = await (prisma as any).accountUpgradeRequest.groupBy({
      by: ['status'],
      _count: {
        id: true
      }
    })

    const totalRequests = await (prisma as any).accountUpgradeRequest.count()
    const pendingCount = stats.find((s: any) => s.status === 'PENDING')?._count.id || 0
    const approvedCount = stats.find((s: any) => s.status === 'APPROVED')?._count.id || 0
    const rejectedCount = stats.find((s: any) => s.status === 'REJECTED')?._count.id || 0

    return {
      total: totalRequests,
      pending: pendingCount,
      approved: approvedCount,
      rejected: rejectedCount,
      approvalRate: totalRequests > 0 ? (approvedCount / totalRequests) * 100 : 0
    }
  } catch (error) {
    console.error('Error getting upgrade request statistics:', error)
    return {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0,
      approvalRate: 0
    }
  }
}
