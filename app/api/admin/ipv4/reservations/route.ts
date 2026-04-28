import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const createReservationSchema = z.object({
  ipv4BlockId: z.string(),
  userId: z.string().optional(),
  ipAddress: z.string().regex(/^(\d{1,3}\.){3}\d{1,3}$/, 'Invalid IP format'),
  reason: z.string().min(1),
  expiresAt: z.string().datetime().optional(),
});

const updateReservationSchema = z.object({
  reason: z.string().min(1).optional(),
  expiresAt: z.string().datetime().optional(),
  isActive: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const blockId = searchParams.get('blockId');
    const userId = searchParams.get('userId');
    const isActive = searchParams.get('isActive');

    const where: any = {};
    if (blockId) where.ipv4BlockId = blockId;
    if (userId) where.userId = userId;
    if (isActive !== null) where.isActive = isActive === 'true';

    const reservations = await prisma.iPv4Reservation.findMany({
      where,
      include: {
        ipv4Block: {
          select: { id: true, name: true, network: true, datacenter: true }
        },
        user: {
          select: { id: true, username: true, email: true }
        },
        reservedByUser: {
          select: { id: true, username: true, email: true }
        }
      },
      orderBy: { reservedAt: 'desc' }
    });

    return NextResponse.json({ reservations });
  } catch (error) {
    console.error('Error fetching IPv4 reservations:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createReservationSchema.parse(body);

    // Check if IP is already reserved or assigned
    const existingReservation = await prisma.iPv4Reservation.findFirst({
      where: { 
        ipAddress: validatedData.ipAddress,
        isActive: true 
      }
    });

    const existingAssignment = await prisma.iPv4Assignment.findFirst({
      where: { 
        ipAddress: validatedData.ipAddress,
        isActive: true 
      }
    });

    if (existingReservation || existingAssignment) {
      return NextResponse.json({ error: 'IP address already reserved or assigned' }, { status: 400 });
    }

    // Verify the block exists and is active
    const block = await prisma.iPv4Block.findUnique({
      where: { id: validatedData.ipv4BlockId }
    });

    if (!block || !block.isActive) {
      return NextResponse.json({ error: 'Invalid or inactive block' }, { status: 400 });
    }

    const reservation = await prisma.iPv4Reservation.create({
      data: {
        ...validatedData,
        reservedBy: session.user.id,
        expiresAt: validatedData.expiresAt ? new Date(validatedData.expiresAt) : null
      },
      include: {
        ipv4Block: {
          select: { id: true, name: true, network: true, datacenter: true }
        },
        user: {
          select: { id: true, username: true, email: true }
        },
        reservedByUser: {
          select: { id: true, username: true, email: true }
        }
      }
    });

    return NextResponse.json({ reservation }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error creating IPv4 reservation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
