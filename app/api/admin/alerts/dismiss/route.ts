import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { alertId, alertType } = await request.json()

    if (!alertId || !alertType) {
      return NextResponse.json(
        { error: 'Alert ID and type are required' },
        { status: 400 }
      )
    }

    // Create or update dismissed alert record
    await prisma.dismissedAlert.upsert({
      where: {
        alertId_alertType: {
          alertId,
          alertType
        }
      },
      update: {
        dismissedAt: new Date(),
        dismissedBy: user.id
      },
      create: {
        alertId,
        alertType,
        dismissedAt: new Date(),
        dismissedBy: user.id
      }
    })

    return NextResponse.json({ 
      success: true, 
      message: 'Alert dismissed successfully' 
    })
  } catch (error) {
    console.error('Dismiss alert error:', error)
    return NextResponse.json(
      { error: 'Failed to dismiss alert' },
      { status: 500 }
    )
  }
})

export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const dismissedAlerts = await prisma.dismissedAlert.findMany({
      select: {
        alertId: true,
        alertType: true,
        dismissedAt: true
      },
      orderBy: { dismissedAt: 'desc' }
    })

    return NextResponse.json({ dismissedAlerts })
  } catch (error) {
    console.error('Get dismissed alerts error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dismissed alerts' },
      { status: 500 }
    )
  }
})
