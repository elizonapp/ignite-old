import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const updateReservationSchema = z.object({
  reason: z.string().min(1).optional(),
  expiresAt: z.string().datetime().optional(),
  isActive: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ reservationId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { reservationId } = await params;
    const reservation = await prisma.iPv4Reservation.findUnique({
      where: { id: reservationId },
      include: {
        ipv4Block: true,
        user: {
          select: { id: true, username: true, email: true }
        },
        reservedByUser: {
          select: { id: true, username: true, email: true }
        }
      }
    });

    if (!reservation) {
      return NextResponse.json({ error: 'Reservation not found' }, { status: 404 });
    }

    return NextResponse.json({ reservation });
  } catch (error) {
    console.error('Error fetching IPv4 reservation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ reservationId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { reservationId } = await params;
    const body = await request.json();
    const validatedData = updateReservationSchema.parse(body);

    const reservation = await prisma.iPv4Reservation.update({
      where: { id: reservationId },
      data: {
        ...validatedData,
        expiresAt: validatedData.expiresAt ? new Date(validatedData.expiresAt) : undefined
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

    return NextResponse.json({ reservation });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error updating IPv4 reservation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ reservationId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { reservationId } = await params;
    // Soft delete by setting isActive to false
    const reservation = await prisma.iPv4Reservation.update({
      where: { id: reservationId },
      data: { isActive: false }
    });

    return NextResponse.json({ message: 'Reservation cancelled successfully', reservation });
  } catch (error) {
    console.error('Error cancelling IPv4 reservation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
