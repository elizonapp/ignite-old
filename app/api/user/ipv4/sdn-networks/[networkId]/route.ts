import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const updateSDNNetworkSchema = z.object({
  name: z.string().min(1).optional(),
  networkConfig: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ networkId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { networkId } = await params;
    const sdnNetwork = await prisma.sDNNetwork.findFirst({
      where: {
        id: networkId,
        userId: session.user.id
      }
    });

    if (!sdnNetwork) {
      return NextResponse.json({ error: 'SDN network not found' }, { status: 404 });
    }

    return NextResponse.json({ sdnNetwork });
  } catch (error) {
    console.error('Error fetching user SDN network:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ networkId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { networkId } = await params;
    const body = await request.json();
    const validatedData = updateSDNNetworkSchema.parse(body);

    // Validate JSON config if provided
    if (validatedData.networkConfig) {
      try {
        JSON.parse(validatedData.networkConfig);
      } catch {
        return NextResponse.json({ error: 'Invalid JSON configuration' }, { status: 400 });
      }
    }

    const sdnNetwork = await prisma.sDNNetwork.updateMany({
      where: {
        id: networkId,
        userId: session.user.id
      },
      data: validatedData
    });

    if (sdnNetwork.count === 0) {
      return NextResponse.json({ error: 'SDN network not found' }, { status: 404 });
    }

    const updatedNetwork = await prisma.sDNNetwork.findUnique({
      where: { id: networkId }
    });

    return NextResponse.json({ sdnNetwork: updatedNetwork });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error updating user SDN network:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ networkId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { networkId } = await params;
    // Soft delete by setting isActive to false
    const sdnNetwork = await prisma.sDNNetwork.updateMany({
      where: {
        id: networkId,
        userId: session.user.id
      },
      data: { isActive: false }
    });

    if (sdnNetwork.count === 0) {
      return NextResponse.json({ error: 'SDN network not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'SDN network deactivated successfully' });
  } catch (error) {
    console.error('Error deactivating user SDN network:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
