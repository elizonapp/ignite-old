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
 * Check if a user has access to a service
 */
export async function checkServiceAccess(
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
  const userPermissions = service.permissions[0]?.permissions ? JSON.parse(service.permissions[0].permissions) : []
  
  const hasSpecificPermission = (permission: ServicePermissionType) => {
    return userPermissions.includes(permission)
  }

  const hasPermission = userPermissions.length > 0
  const canAccess = isOwner || isAdmin || hasPermission
  const canManage = isOwner || isAdmin

  // If a specific permission is required, check for it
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
 * Check if a user can access a service with specific permission
 */
export async function requireServiceAccess(
  serviceId: string,
  user: any,
  requiredPermission?: ServicePermissionType
): Promise<void> {
  const access = await checkServiceAccess(serviceId, user, requiredPermission)
  
  if (!access.canAccess) {
    const errorMessage = requiredPermission 
      ? `Zugriff verweigert. ${requiredPermission.toLowerCase().replace('_', ' ')} Berechtigung erforderlich.`
      : 'Zugriff verweigert'
    throw new Error(errorMessage)
  }
}

/**
 * Validate permission types
 */
export function validatePermissions(permissions: string[]): ServicePermissionType[] {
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
 * Create or update service permissions with the new relational structure
 */
export async function upsertServicePermissions(
  serviceId: string,
  userId: string,
  permissions: ServicePermissionType[],
  grantedBy: string
) {
  // Create or update the ServicePermission record
  const servicePermission = await prisma.servicePermission.upsert({
    where: {
      serviceId_userId: {
        serviceId,
        userId
      }
    },
    update: {
      grantedBy,
      permissions: JSON.stringify(permissions)
    },
    create: {
      serviceId,
      userId,
      grantedBy,
      permissions: JSON.stringify(permissions)
    }
  })

  return servicePermission
}