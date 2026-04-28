import { prisma } from './prisma'
import { VerificationDocumentType } from '@prisma/client'

export type VerificationType = 'DOCUMENT' | 'BUSINESS' | 'ACCOUNT_UPGRADE' | 'IDENTITY'
export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'UNDER_REVIEW'

export interface BusinessDetailsData {
  companyName: string
  taxNumber?: string
  vatNumber?: string
  businessType: 'INDIVIDUAL' | 'VEREIN' | 'GESELLSCHAFT' | 'CORPORATION'
  isRegisteredBusiness: boolean
  isRegisteredVerein: boolean
  isSociety: boolean
  isAuthorizedPerson: boolean
  hasHandelsregister: boolean
  hasGewerbeanmeldung: boolean
}

export interface VerificationRequest {
  userId: string
  verificationType: VerificationType
  documentType?: string
  businessDetails?: BusinessDetailsData
  files?: {
    fileName: string
    storedName: string
    filePath: string
    fileSize: number
    mimeType: string
  }[]
}

/**
 * Konsolidiertes Verifikationssystem
 */
export class ConsolidatedVerificationService {
  /**
   * Erstellt eine neue Verifikationsanfrage
   */
  static async createVerificationRequest(request: VerificationRequest) {
    const { userId, verificationType, documentType, businessDetails, files } = request

    // Prüfe ob bereits eine Verifikation läuft
    const existingVerification = await prisma.verificationDocument.findFirst({
      where: {
        userId,
        verificationType,
        status: { in: ['PENDING', 'UNDER_REVIEW'] }
      }
    })

    if (existingVerification) {
      throw new Error('Verifikation bereits in Bearbeitung')
    }

    // Erstelle Verifikationsdokument
    const verification = await prisma.verificationDocument.create({
      data: {
        userId,
        verificationType,
        documentType: (documentType || 'IDENTITY') as VerificationDocumentType,
        fileName: files?.[0]?.fileName || 'verification',
        storedName: files?.[0]?.storedName || 'verification',
        filePath: files?.[0]?.filePath || '',
        fileSize: files?.[0]?.fileSize || 0,
        mimeType: files?.[0]?.mimeType || 'application/pdf',
        businessDetails: businessDetails ? JSON.stringify(businessDetails) : null,
        status: 'PENDING'
      }
    })

    return verification
  }

  /**
   * Aktualisiert den Verifikationsstatus
   */
  static async updateVerificationStatus(
    verificationId: string,
    status: VerificationStatus,
    verifiedBy: string,
    rejectionReason?: string
  ) {
    const verification = await prisma.verificationDocument.update({
      where: { id: verificationId },
      data: {
        status,
        verifiedBy,
        verifiedAt: status === 'VERIFIED' ? new Date() : null,
        rejectionReason: status === 'REJECTED' ? rejectionReason : null
      }
    })

    // Aktualisiere Benutzerverifikationsstatus
    if (status === 'VERIFIED') {
      await prisma.user.update({
        where: { id: verification.userId },
        data: {
          verificationStatus: 'VERIFIED',
          verificationLimit: 1000.0 // Erhöhtes Limit für verifizierte Benutzer
        }
      })
    }

    return verification
  }

  /**
   * Holt alle Verifikationsanfragen für einen Benutzer
   */
  static async getUserVerifications(userId: string) {
    return await prisma.verificationDocument.findMany({
      where: { userId },
      orderBy: { uploadedAt: 'desc' },
      include: {
        verifier: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        }
      }
    })
  }

  /**
   * Holt alle ausstehenden Verifikationsanfragen (Admin)
   */
  static async getPendingVerifications() {
    return await prisma.verificationDocument.findMany({
      where: {
        status: { in: ['PENDING', 'UNDER_REVIEW'] }
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            accountType: true,
            verificationStatus: true
          }
        },
        verifier: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: { uploadedAt: 'asc' }
    })
  }

  /**
   * Erstellt Business-Details für Verifikation
   */
  static async createBusinessVerification(
    userId: string,
    businessDetails: BusinessDetailsData,
    files: VerificationRequest['files']
  ) {
    return await this.createVerificationRequest({
      userId,
      verificationType: 'BUSINESS',
      documentType: 'BUSINESS_REGISTRATION',
      businessDetails,
      files
    })
  }

  /**
   * Erstellt Account-Upgrade-Anfrage
   */
  static async createAccountUpgradeRequest(userId: string) {
    // Prüfe ob bereits eine Anfrage läuft
    const existingRequest = await prisma.accountUpgradeRequest.findUnique({
      where: { userId }
    })

    if (existingRequest && existingRequest.status === 'PENDING') {
      throw new Error('Account-Upgrade-Anfrage bereits in Bearbeitung')
    }

    // Erstelle sowohl Verifikationsdokument als auch Upgrade-Anfrage
    const verification = await this.createVerificationRequest({
      userId,
      verificationType: 'ACCOUNT_UPGRADE',
      documentType: 'ACCOUNT_UPGRADE'
    })

    const upgradeRequest = await prisma.accountUpgradeRequest.upsert({
      where: { userId },
      update: {
        status: 'PENDING',
        requestedAt: new Date()
      },
      create: {
        userId,
        status: 'PENDING'
      }
    })

    return { verification, upgradeRequest }
  }

  /**
   * Validiert Verifikationsdaten
   */
  static validateBusinessDetails(details: BusinessDetailsData): boolean {
    if (!details.companyName || details.companyName.trim().length < 2) {
      return false
    }

    if (details.businessType === 'CORPORATION' && !details.hasHandelsregister) {
      return false
    }

    if (details.businessType === 'VEREIN' && !details.isRegisteredVerein) {
      return false
    }

    return true
  }

  /**
   * Berechnet Verifikationslimit basierend auf Status
   */
  static calculateVerificationLimit(
    accountType: 'PERSONAL' | 'BUSINESS',
    verificationStatus: VerificationStatus,
    businessVerified: boolean = false
  ): number {
    if (verificationStatus === 'VERIFIED') {
      if (accountType === 'BUSINESS' && businessVerified) {
        return 5000.0 // Höchstes Limit für verifizierte Business-Accounts
      }
      return 1000.0 // Standard-Limit für verifizierte Accounts
    }
    
    return 250.0 // Basis-Limit für unverifizierte Accounts
  }
}

// Export für Rückwärtskompatibilität
export const createVerificationRequest = ConsolidatedVerificationService.createVerificationRequest
export const updateVerificationStatus = ConsolidatedVerificationService.updateVerificationStatus
export const getUserVerifications = ConsolidatedVerificationService.getUserVerifications
export const getPendingVerifications = ConsolidatedVerificationService.getPendingVerifications
