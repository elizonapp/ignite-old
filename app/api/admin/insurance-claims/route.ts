import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware';
import { prisma } from '@/lib/prisma';

// GET - Fetch all insurance claims with filters
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Check if user is admin
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Nicht autorisiert' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    // Build filter
    const where: any = {};
    if (status) {
      where.status = status;
    }

    // Fetch claims with user data
    const [claimsRaw, total] = await Promise.all([
      (prisma as any).insuranceClaim.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              accountType: true
            }
          },
          reviewer: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        skip,
        take: limit
      }),
      (prisma as any).insuranceClaim.count({ where })
    ]);

    // Map claims to add 'name' field
    const claims = claimsRaw.map((claim: any) => ({
      ...claim,
      user: {
        ...claim.user,
        name: claim.user.firstName && claim.user.lastName 
          ? `${claim.user.firstName} ${claim.user.lastName}`
          : claim.user.firstName || claim.user.lastName || claim.user.email
      },
      reviewer: claim.reviewer ? {
        ...claim.reviewer,
        name: claim.reviewer.firstName && claim.reviewer.lastName
          ? `${claim.reviewer.firstName} ${claim.reviewer.lastName}`
          : claim.reviewer.firstName || claim.reviewer.lastName || claim.reviewer.email
      } : null
    }));

    return NextResponse.json({
      claims,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching insurance claims:', error);
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    );
  }
});

// PATCH - Update claim status
export const PATCH = withAuth(async (request: NextRequest, user: any) => {
  try {
    // Check if user is admin
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Nicht autorisiert' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id, status, rejectionReason, notes } = body;

    if (!id || !status) {
      return NextResponse.json(
        { error: 'ID und Status sind erforderlich' },
        { status: 400 }
      );
    }

    // Update claim
    const updatedClaimRaw = await (prisma as any).insuranceClaim.update({
      where: { id },
      data: {
        status,
        reviewedBy: user.id,
        reviewedAt: new Date(),
        rejectionReason: status === 'REJECTED' ? rejectionReason : null,
        notes
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            accountType: true
          }
        },
        reviewer: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    // Map to add 'name' field
    const updatedClaim = {
      ...updatedClaimRaw,
      user: {
        ...updatedClaimRaw.user,
        name: updatedClaimRaw.user.firstName && updatedClaimRaw.user.lastName
          ? `${updatedClaimRaw.user.firstName} ${updatedClaimRaw.user.lastName}`
          : updatedClaimRaw.user.firstName || updatedClaimRaw.user.lastName || updatedClaimRaw.user.email
      },
      reviewer: updatedClaimRaw.reviewer ? {
        ...updatedClaimRaw.reviewer,
        name: updatedClaimRaw.reviewer.firstName && updatedClaimRaw.reviewer.lastName
          ? `${updatedClaimRaw.reviewer.firstName} ${updatedClaimRaw.reviewer.lastName}`
          : updatedClaimRaw.reviewer.firstName || updatedClaimRaw.reviewer.lastName || updatedClaimRaw.reviewer.email
      } : null
    };

    return NextResponse.json({
      message: 'Meldung erfolgreich aktualisiert',
      claim: updatedClaim
    });

  } catch (error) {
    console.error('Error updating insurance claim:', error);
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    );
  }
});
