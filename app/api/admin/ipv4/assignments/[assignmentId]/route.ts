import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const updateAssignmentSchema = z.object({
  serviceId: z.string().optional(),
  userId: z.string().optional(),
  macAddress: z.string().optional(),
  notes: z.string().optional(),
  isActive: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ assignmentId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { assignmentId } = await params;
    const assignment = await prisma.iPv4Assignment.findUnique({
      where: { id: assignmentId },
      include: {
        ipv4Block: true,
        service: {
          select: { id: true, name: true, type: true, status: true }
        },
        user: {
          select: { id: true, username: true, email: true }
        },
        macBindings: true,
        vxlanConfigs: {
          include: {
            user: {
              select: { id: true, username: true, email: true }
            }
          }
        }
      }
    });

    if (!assignment) {
      return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
    }

    return NextResponse.json({ assignment });
  } catch (error) {
    console.error('Error fetching IPv4 assignment:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ assignmentId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { assignmentId } = await params;
    const body = await request.json();
    const validatedData = updateAssignmentSchema.parse(body);

    const assignment = await prisma.iPv4Assignment.update({
      where: { id: assignmentId },
      data: validatedData,
      include: {
        ipv4Block: {
          select: { id: true, name: true, network: true, datacenter: true }
        },
        service: {
          select: { id: true, name: true, type: true, status: true }
        },
        user: {
          select: { id: true, username: true, email: true }
        }
      }
    });

    return NextResponse.json({ assignment });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error updating IPv4 assignment:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ assignmentId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { assignmentId } = await params;
    // Soft delete by setting isActive to false and releasedAt
    const assignment = await prisma.iPv4Assignment.update({
      where: { id: assignmentId },
      data: {
        isActive: false,
        releasedAt: new Date()
      }
    });

    return NextResponse.json({ message: 'Assignment released successfully', assignment });
  } catch (error) {
    console.error('Error releasing IPv4 assignment:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
