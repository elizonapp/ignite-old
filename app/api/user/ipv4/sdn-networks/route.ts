import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const createSDNNetworkSchema = z.object({
  name: z.string().min(1),
  datacenter: z.string().min(1),
  networkConfig: z.string().min(1), // JSON configuration
});

const updateSDNNetworkSchema = z.object({
  name: z.string().min(1).optional(),
  networkConfig: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const datacenter = searchParams.get('datacenter');
    const isActive = searchParams.get('isActive');

    const where: any = {
      userId: session.user.id
    };

    if (datacenter) where.datacenter = datacenter;
    if (isActive !== null) where.isActive = isActive === 'true';

    const sdnNetworks = await prisma.sDNNetwork.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ sdnNetworks });
  } catch (error) {
    console.error('Error fetching user SDN networks:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createSDNNetworkSchema.parse(body);

    // Validate JSON config
    try {
      JSON.parse(validatedData.networkConfig);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON configuration' }, { status: 400 });
    }

    const sdnNetwork = await prisma.sDNNetwork.create({
      data: {
        ...validatedData,
        userId: session.user.id
      }
    });

    return NextResponse.json({ sdnNetwork }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error creating user SDN network:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
