import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'
import { 
  getPendingUpgradeRequests, 
  getUpgradeRequestStatistics 
} from '@/lib/account-upgrade'

// GET /api/admin/account-upgrades - Get all upgrade requests and statistics
export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'PENDING'
    
    const [requests, statistics] = await Promise.all([
      getPendingUpgradeRequests(status),
      getUpgradeRequestStatistics()
    ])

    return NextResponse.json({
      requests,
      statistics
    })
  } catch (error) {
    console.error('Get account upgrades error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})
