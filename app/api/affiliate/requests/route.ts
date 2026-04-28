import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

// GET /api/affiliate/requests - Get affiliate requests
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const status = searchParams.get('status');

    if (user.role === 'ADMIN') {
      // Admin can see all requests
      const requests = await prisma.affiliateRequest.findMany({
        where: {
          ...(userId && { userId }),
          ...(status && { status: status as any })
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true
            }
          }
        },
        orderBy: { requestedAt: 'desc' }
      })

      return NextResponse.json({
        success: true,
        requests
      })
    } else {
      // Regular users can only see their own requests
      const requests = await prisma.affiliateRequest.findMany({
        where: { 
          userId: user.id,
          ...(status && { status: status as any })
        },
        orderBy: { requestedAt: 'desc' }
      })

      return NextResponse.json({
        success: true,
        requests
      })
    }

  } catch (error) {
    console.error('Get affiliate requests error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/affiliate/requests - Create new affiliate request
export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const {
      requestType,
      requestedPercentage,
      message,
      termsAccepted
    } = await request.json()

    // Validate terms acceptance for new code requests
    if (requestType === 'NEW_CODE' && !termsAccepted) {
      return NextResponse.json(
        { error: 'Terms must be accepted for new affiliate code requests' },
        { status: 400 }
      )
    }

    // Check for existing pending/approved requests for new code
    if (requestType === 'NEW_CODE') {
      const existingRequest = await prisma.affiliateRequest.findFirst({
        where: {
          userId: user.id,
          requestType: 'NEW_CODE',
          status: { in: ['PENDING', 'APPROVED'] }
        }
      })

      if (existingRequest) {
        return NextResponse.json(
          { error: 'You already have a pending or approved affiliate request' },
          { status: 409 }
        )
      }

      // Check if user already has an active affiliate code
      const existingCode = await prisma.affiliateCode.findFirst({
        where: {
          userId: user.id,
          isActive: true
        }
      })

      if (existingCode) {
        return NextResponse.json(
          { error: 'You already have an active affiliate code' },
          { status: 409 }
        )
      }
    }

    // Check cooldown for quote adjustment requests
    if (requestType === 'QUOTE_ADJUSTMENT') {
      const lastRequest = await prisma.affiliateRequest.findFirst({
        where: {
          userId: user.id,
          requestType: 'QUOTE_ADJUSTMENT'
        },
        orderBy: { requestedAt: 'desc' }
      })

      if (lastRequest) {
        const cooldownPeriod = 14 * 24 * 60 * 60 * 1000; // 14 days in milliseconds
        const timeSinceLastRequest = Date.now() - lastRequest.requestedAt.getTime();
        
        if (timeSinceLastRequest < cooldownPeriod) {
          const remainingDays = Math.ceil((cooldownPeriod - timeSinceLastRequest) / (24 * 60 * 60 * 1000));
          return NextResponse.json(
            { error: `You must wait ${remainingDays} more days before requesting a new quote` },
            { status: 429 }
          )
        }
      }

      // Get current affiliate code for quote adjustment
      const currentCode = await prisma.affiliateCode.findFirst({
        where: {
          userId: user.id,
          isActive: true
        }
      })

      if (!currentCode) {
        return NextResponse.json(
          { error: 'No active affiliate code found for quote adjustment' },
          { status: 404 }
        )
      }
    }

    const affiliateRequest = await prisma.affiliateRequest.create({
      data: {
        userId: user.id,
        requestType: requestType || 'NEW_CODE',
        requestedPercentage,
        message,
        termsAccepted: termsAccepted || false,
        termsAcceptedAt: termsAccepted ? new Date() : null,
        status: requestType === 'NEW_CODE' ? 'APPROVED' : 'PENDING' // Auto-approve new code requests
      }
    })

    // Auto-generate affiliate code for new code requests
    if (requestType === 'NEW_CODE' || !requestType) {
      const codePrefix = 'AFF';
      let codeAttempts = 0;
      let generatedCode = '';
      
      // Generate unique code
      do {
        const randomString = Math.random().toString(36).substring(2, 10).toUpperCase();
        generatedCode = `${codePrefix}${randomString}`;
        codeAttempts++;
        
        const existingCode = await prisma.affiliateCode.findUnique({
          where: { code: generatedCode }
        })
        
        if (!existingCode) break;
      } while (codeAttempts < 10);

      if (codeAttempts >= 10) {
        return NextResponse.json(
          { error: 'Failed to generate unique affiliate code' },
          { status: 500 }
        )
      }

      // Create affiliate code with default rates
      const affiliateCode = await prisma.affiliateCode.create({
        data: {
          code: generatedCode,
          userId: user.id,
          description: 'Auto-generated affiliate code',
          singleTimePercentage: 5, // Default 5%
          recurringPercentage: 2,  // Default 2%
        }
      })

      return NextResponse.json({
        success: true,
        message: 'Affiliate request approved and code generated',
        affiliateRequest,
        affiliateCode
      })
    }

    return NextResponse.json({
      success: true,
      message: 'Affiliate request created successfully',
      affiliateRequest
    })

  } catch (error) {
    console.error('Create affiliate request error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})