import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const updateVXLANSchema = z.object({
  name: z.string().min(1).optional(),
  config: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ configId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { configId } = await params;
    const vxlanConfig = await prisma.vXLANConfig.findFirst({
      where: {
        id: configId,
        userId: session.user.id
      },
      include: {
        ipv4Block: true,
        ipv4Assignment: {
          include: {
            service: {
              select: { id: true, name: true, type: true, status: true }
            }
          }
        }
      }
    });

    if (!vxlanConfig) {
      return NextResponse.json({ error: 'VXLAN config not found' }, { status: 404 });
    }

    return NextResponse.json({ vxlanConfig });
  } catch (error) {
    console.error('Error fetching user VXLAN config:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ configId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { configId } = await params;
    const body = await request.json();
    const validatedData = updateVXLANSchema.parse(body);

    // Validate JSON config if provided
    if (validatedData.config) {
      try {
        JSON.parse(validatedData.config);
      } catch {
        return NextResponse.json({ error: 'Invalid JSON configuration' }, { status: 400 });
      }
    }

    const vxlanConfig = await prisma.vXLANConfig.updateMany({
      where: {
        id: configId,
        userId: session.user.id
      },
      data: validatedData
    });

    if (vxlanConfig.count === 0) {
      return NextResponse.json({ error: 'VXLAN config not found' }, { status: 404 });
    }

    const updatedConfig = await prisma.vXLANConfig.findUnique({
      where: { id: configId },
      include: {
        ipv4Block: {
          select: { id: true, name: true, network: true, datacenter: true }
        },
        ipv4Assignment: {
          select: { id: true, ipAddress: true, subnetMask: true, gateway: true }
        }
      }
    });

    return NextResponse.json({ vxlanConfig: updatedConfig });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error updating user VXLAN config:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ configId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { configId } = await params;
    // Soft delete by setting isActive to false
    const vxlanConfig = await prisma.vXLANConfig.updateMany({
      where: {
        id: configId,
        userId: session.user.id
      },
      data: { isActive: false }
    });

    if (vxlanConfig.count === 0) {
      return NextResponse.json({ error: 'VXLAN config not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'VXLAN config deactivated successfully' });
  } catch (error) {
    console.error('Error deactivating user VXLAN config:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
