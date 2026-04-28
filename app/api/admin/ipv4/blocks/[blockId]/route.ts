import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const updateBlockSchema = z.object({
  name: z.string().min(1).optional(),
  gateway: z.string().regex(/^(\d{1,3}\.){3}\d{1,3}$/, 'Invalid IP format').optional(),
  subnetMask: z.string().regex(/^(\d{1,3}\.){3}\d{1,3}$/, 'Invalid subnet mask').optional(),
  allocationType: z.enum(['SUBNET', 'INDIVIDUAL']).optional(),
  datacenter: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ blockId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { blockId } = await params;
    const block = await prisma.iPv4Block.findUnique({
      where: { id: blockId },
      include: {
        assignments: {
          include: {
            service: {
              select: { id: true, name: true, type: true, status: true }
            },
            user: {
              select: { id: true, username: true, email: true }
            },
            macBindings: true,
            vxlanConfigs: true
          }
        },
        reservations: {
          include: {
            user: {
              select: { id: true, username: true, email: true }
            },
            reservedByUser: {
              select: { id: true, username: true, email: true }
            }
          }
        },
        vxlanConfigs: {
          include: {
            user: {
              select: { id: true, username: true, email: true }
            }
          }
        }
      }
    });

    if (!block) {
      return NextResponse.json({ error: 'Block not found' }, { status: 404 });
    }

    return NextResponse.json({ block });
  } catch (error) {
    console.error('Error fetching IPv4 block:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ blockId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { blockId } = await params;
    const body = await request.json();
    const validatedData = updateBlockSchema.parse(body);

    const block = await prisma.iPv4Block.update({
      where: { id: blockId },
      data: validatedData
    });

    return NextResponse.json({ block });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error updating IPv4 block:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ blockId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { blockId } = await params;
    // Check if block has active assignments
    const activeAssignments = await prisma.iPv4Assignment.count({
      where: { 
        ipv4BlockId: blockId,
        isActive: true 
      }
    });

    if (activeAssignments > 0) {
      return NextResponse.json({ 
        error: 'Cannot delete block with active assignments' 
      }, { status: 400 });
    }

    await prisma.iPv4Block.delete({
      where: { id: blockId }
    });

    return NextResponse.json({ message: 'Block deleted successfully' });
  } catch (error) {
    console.error('Error deleting IPv4 block:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
