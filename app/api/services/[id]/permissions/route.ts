import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { OptimizedServicePermissions } from '@/lib/servicePermissionsOptimized'

// GET /api/services/[id]/permissions - Get service permissions
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    try {
      const access = await OptimizedServicePermissions.checkServiceAccess(id, user)
      
      if (!access.canAccess) {
        return NextResponse.json(
          { error: 'Zugriff verweigert' },
          { status: 403 }
        )
      }

      const service = await prisma.service.findUnique({
        where: { id },
        include: {
          permissions: {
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
          }
        }
      })

      // Parse permissions JSON for each permission
      const permissionsWithParsedData = service!.permissions.map(permission => ({
        ...permission,
        permissions: JSON.parse((permission as any).permissions || '[]')
      }))

      return NextResponse.json({ 
        permissions: permissionsWithParsedData,
        isOwner: access.isOwner,
        canManagePermissions: access.canManage
      })
    } catch (error: any) {
      if (error.message === 'Service nicht gefunden') {
        return NextResponse.json(
          { error: 'Service not found' },
          { status: 404 }
        )
      }
      
      console.error('Get service permissions error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}

// POST /api/services/[id]/permissions - Grant service permissions
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    try {
      const { userId, permissions } = await req.json()

      if (!userId || !permissions || !Array.isArray(permissions)) {
        return NextResponse.json(
          { error: 'User ID and permissions array are required' },
          { status: 400 }
        )
      }

      const access = await OptimizedServicePermissions.checkServiceAccess(id, user)
      
      // Only service owner or admin can grant permissions
      if (!access.canManage) {
        return NextResponse.json(
          { error: 'Only service owner or admin can grant permissions' },
          { status: 403 }
        )
      }

      // Check if user exists
      const targetUser = await prisma.user.findUnique({
        where: { id: userId }
      })

      if (!targetUser) {
        return NextResponse.json(
          { error: 'Target user not found' },
          { status: 404 }
        )
      }

      // Create or update permission using the optimized structure
      const permission = await OptimizedServicePermissions.upsertServicePermissions(
        id, 
        userId, 
        permissions, 
        user.id
      )

      // Get the created permission with user details
      const permissionWithUser = await prisma.servicePermission.findUnique({
        where: { id: permission.id },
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

      return NextResponse.json({
        message: 'Permissions granted successfully',
        permission: {
          ...permissionWithUser,
          permissions: JSON.parse((permissionWithUser as any).permissions || '[]')
        }
      })
    } catch (error: any) {
      if (error.message === 'Service nicht gefunden') {
        return NextResponse.json(
          { error: 'Service not found' },
          { status: 404 }
        )
      }
      
      if (error.message?.startsWith('Ungültige Berechtigungen:')) {
        return NextResponse.json(
          { error: error.message },
          { status: 400 }
        )
      }
      
      console.error('Grant service permissions error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}

// PUT /api/services/[id]/permissions - Update service permissions
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    try {
      const { userId, permissions } = await req.json()

      if (!userId || !permissions || !Array.isArray(permissions)) {
        return NextResponse.json(
          { error: 'User ID and permissions array are required' },
          { status: 400 }
        )
      }

      const access = await OptimizedServicePermissions.checkServiceAccess(id, user)
      
      // Only service owner or admin can update permissions
      if (!access.canManage) {
        return NextResponse.json(
          { error: 'Only service owner or admin can update permissions' },
          { status: 403 }
        )
      }

      // Check if permission exists
      const existingPermission = await prisma.servicePermission.findUnique({
        where: {
          serviceId_userId: {
            serviceId: id,
            userId
          }
        }
      })

      if (!existingPermission) {
        return NextResponse.json(
          { error: 'Permission not found' },
          { status: 404 }
        )
      }

      // Update permission using the optimized structure
      const updatedPermission = await OptimizedServicePermissions.upsertServicePermissions(
        id, 
        userId, 
        permissions, 
        user.id
      )

      // Get the updated permission with user details
      const permissionWithUser = await prisma.servicePermission.findUnique({
        where: { id: updatedPermission.id },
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

      return NextResponse.json({
        message: 'Permissions updated successfully',
        permission: {
          ...permissionWithUser,
          permissions: JSON.parse((permissionWithUser as any).permissions || '[]')
        }
      })
    } catch (error: any) {
      if (error.message === 'Service nicht gefunden') {
        return NextResponse.json(
          { error: 'Service not found' },
          { status: 404 }
        )
      }
      
      if (error.message?.startsWith('Ungültige Berechtigungen:')) {
        return NextResponse.json(
          { error: error.message },
          { status: 400 }
        )
      }
      
      console.error('Update service permissions error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}

// DELETE /api/services/[id]/permissions - Revoke service permissions
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    try {
      const { searchParams } = new URL(req.url)
      const userId = searchParams.get('userId')

      if (!userId) {
        return NextResponse.json(
          { error: 'User ID is required' },
          { status: 400 }
        )
      }

      const access = await OptimizedServicePermissions.checkServiceAccess(id, user)
      
      // Only service owner or admin can revoke permissions
      if (!access.canManage) {
        return NextResponse.json(
          { error: 'Only service owner or admin can revoke permissions' },
          { status: 403 }
        )
      }

      // Revoke permission using the optimized structure
      await OptimizedServicePermissions.revokeServicePermissions(id, userId)

      return NextResponse.json({
        message: 'Permissions revoked successfully'
      })
    } catch (error: any) {
      if (error.message === 'Service nicht gefunden') {
        return NextResponse.json(
          { error: 'Service not found' },
          { status: 404 }
        )
      }
      
      console.error('Revoke service permissions error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}