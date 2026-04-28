import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { 
  canRequestAccountUpgrade, 
  requestAccountUpgrade, 
  cancelAccountUpgrade 
} from '@/lib/account-upgrade'

// GET /api/account/upgrade - Check upgrade eligibility and status
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const upgradeInfo = await canRequestAccountUpgrade(user.id)
    
    return NextResponse.json(upgradeInfo)
  } catch (error) {
    console.error('Get account upgrade info error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/account/upgrade - Request account upgrade
export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    console.log('API: Starting upgrade request for user:', user.id)
    const result = await requestAccountUpgrade(user.id)
    console.log('API: Upgrade request result:', result)
    
    if (result.success) {
      return NextResponse.json({
        message: result.message,
        requestId: result.requestId
      })
    } else {
      console.log('API: Upgrade request failed:', result.message)
      return NextResponse.json(
        { error: result.message },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error('Request account upgrade error:', error)
    console.error('Error details:', {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    })
    return NextResponse.json(
      { error: 'Interner Serverfehler beim Einreichen des Upgrade-Antrags' },
      { status: 500 }
    )
  }
})

// DELETE /api/account/upgrade - Cancel upgrade request
export const DELETE = withAuth(async (request: NextRequest, user: any) => {
  try {
    const result = await cancelAccountUpgrade(user.id)
    
    if (result.success) {
      return NextResponse.json({
        message: result.message
      })
    } else {
      return NextResponse.json(
        { error: result.message },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error('Cancel account upgrade error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler beim Stornieren des Upgrade-Antrags' },
      { status: 500 }
    )
  }
})
