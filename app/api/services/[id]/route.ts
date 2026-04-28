import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { checkServiceAccess } from '@/lib/servicePermissions'
import { extractIdFromUrl } from '@/lib/api-utils'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    try {
      const access = await checkServiceAccess(id, user)
      
      if (!access.canAccess) {
        return NextResponse.json(
          { error: 'Zugriff verweigert' },
          { status: 403 }
        )
      }

      const service = await prisma.service.findUnique({
        where: { id }
      })

      return NextResponse.json({ service })
    } catch (error: any) {
      if (error.message === 'Service nicht gefunden') {
        return NextResponse.json(
          { error: 'Dienst nicht gefunden' },
          { status: 404 }
        )
      }
      
      console.error('Get service error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  return withAuth(async (req: NextRequest, user: any) => {
    try {
      const access = await checkServiceAccess(id, user)
      
      // Only owners and admins can modify service settings
      if (!access.canManage) {
        return NextResponse.json(
          { error: 'Zugriff verweigert. Nur der Diensteigentümer oder Admin können Einstellungen ändern.' },
          { status: 403 }
        )
      }

      const { name, autoRenew, configuration } = await req.json()

      const service = await prisma.service.findUnique({
        where: { id }
      })

      if (!service) {
        return NextResponse.json(
          { error: 'Dienst nicht gefunden' },
          { status: 404 }
        )
      }

      const updateData: any = {}
      if (name !== undefined) updateData.name = name
      if (autoRenew !== undefined) updateData.autoRenew = autoRenew
      if (configuration !== undefined) updateData.configuration = JSON.stringify(configuration)

      const updatedService = await prisma.service.update({
        where: { id },
        data: updateData
      })

      return NextResponse.json({
        message: 'Dienst erfolgreich aktualisiert',
        service: updatedService
      })
    } catch (error: any) {
      if (error.message === 'Service nicht gefunden') {
        return NextResponse.json(
          { error: 'Dienst nicht gefunden' },
          { status: 404 }
        )
      }
      
      console.error('Update service error:', error)
      return NextResponse.json(
        { error: 'Interner Serverfehler' },
        { status: 500 }
      )
    }
  })(request)
}