import { prisma } from './prisma'

export type ServicePermissionType = 
  | 'POWER_MANAGEMENT'
  | 'REMOTE_CONSOLE'
  | 'IP_MANAGEMENT'
  | 'BACKUP_ACCESS'
  | 'MONITORING'
  | 'CONFIGURATION'

export interface ServiceAccessCheck {
  isOwner: boolean
  isAdmin: boolean
  hasPermission: boolean
  hasSpecificPermission: (permission: ServicePermissionType) => boolean
  canAccess: boolean
  canManage: boolean
}

/**
 * Optimierte Service-Permissions mit vereinfachter Struktur
 */
export class OptimizedServicePermissions {
  /**
   * Prüft ob ein Benutzer Zugriff auf einen Service hat
   */
  static async checkServiceAccess(
    serviceId: string, 
    user: any, 
    requiredPermission?: ServicePermissionType
  ): Promise<ServiceAccessCheck> {
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
      include: {
        permissions: {
          where: { userId: user.id }
        }
      }
    })

    if (!service) {
      throw new Error('Service nicht gefunden')
    }

    const isOwner = service.userId === user.id
    const isAdmin = user.role === 'ADMIN'
    const permissionsJson = service.permissions[0]?.permissions || '[]'
    const userPermissions = JSON.parse(permissionsJson) as ServicePermissionType[]
    
    const hasSpecificPermission = (permission: ServicePermissionType) => {
      return userPermissions.includes(permission)
    }

    const hasPermission = userPermissions.length > 0
    const canAccess = isOwner || isAdmin || hasPermission
    const canManage = isOwner || isAdmin

    // Prüfe spezifische Berechtigung falls erforderlich
    const hasRequiredPermission = requiredPermission 
      ? hasSpecificPermission(requiredPermission)
      : true

    return {
      isOwner,
      isAdmin,
      hasPermission,
      hasSpecificPermission,
      canAccess: canAccess && hasRequiredPermission,
      canManage
    }
  }

  /**
   * Erfordert Service-Zugriff oder wirft Fehler
   */
  static async requireServiceAccess(
    serviceId: string,
    user: any,
    requiredPermission?: ServicePermissionType
  ): Promise<void> {
    const access = await this.checkServiceAccess(serviceId, user, requiredPermission)
    
    if (!access.canAccess) {
      const errorMessage = requiredPermission 
        ? `Zugriff verweigert. ${requiredPermission.toLowerCase().replace('_', ' ')} Berechtigung erforderlich.`
        : 'Zugriff verweigert'
      
      throw new Error(errorMessage)
    }
  }

  /**
   * Validiert Berechtigungstypen
   */
  static validatePermissions(permissions: string[]): ServicePermissionType[] {
    const validPermissions: ServicePermissionType[] = [
      'POWER_MANAGEMENT',
      'REMOTE_CONSOLE', 
      'IP_MANAGEMENT',
      'BACKUP_ACCESS',
      'MONITORING',
      'CONFIGURATION'
    ]

    const invalidPermissions = permissions.filter(p => !validPermissions.includes(p as ServicePermissionType))
    
    if (invalidPermissions.length > 0) {
      throw new Error(`Ungültige Berechtigungen: ${invalidPermissions.join(', ')}`)
    }

    return permissions as ServicePermissionType[]
  }

  /**
   * Erstellt oder aktualisiert Service-Berechtigungen (optimiert)
   */
  static async upsertServicePermissions(
    serviceId: string,
    userId: string,
    permissions: ServicePermissionType[],
    grantedBy: string
  ) {
    // Validierte Berechtigungen
    const validatedPermissions = this.validatePermissions(permissions)

    // Upsert mit vereinfachter Struktur (JSON als String für MySQL)
    const servicePermission = await prisma.servicePermission.upsert({
      where: {
        serviceId_userId: {
          serviceId,
          userId
        }
      },
      update: {
        permissions: JSON.stringify(validatedPermissions),
        grantedBy
      },
      create: {
        serviceId,
        userId,
        permissions: JSON.stringify(validatedPermissions),
        grantedBy
      }
    })

    return servicePermission
  }

  /**
   * Entfernt alle Berechtigungen für einen Benutzer
   */
  static async revokeServicePermissions(
    serviceId: string,
    userId: string
  ) {
    return await prisma.servicePermission.deleteMany({
      where: {
        serviceId,
        userId
      }
    })
  }

  /**
   * Holt alle Berechtigungen für einen Service
   */
  static async getServicePermissions(serviceId: string) {
    return await prisma.servicePermission.findMany({
      where: { serviceId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        },
        grantor: {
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
}

// Export für Rückwärtskompatibilität
export const checkServiceAccess = OptimizedServicePermissions.checkServiceAccess
export const requireServiceAccess = OptimizedServicePermissions.requireServiceAccess
export const validatePermissions = OptimizedServicePermissions.validatePermissions
export const upsertServicePermissions = OptimizedServicePermissions.upsertServicePermissions
