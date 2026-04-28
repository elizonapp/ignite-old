import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const createBlockSchema = z.object({
  name: z.string().min(1),
  network: z.string().regex(/^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/, 'Invalid CIDR format'),
  gateway: z.string().regex(/^(\d{1,3}\.){3}\d{1,3}$/, 'Invalid IP format'),
  subnetMask: z.string().regex(/^(\d{1,3}\.){3}\d{1,3}$/, 'Invalid subnet mask'),
  allocationType: z.enum(['SUBNET', 'INDIVIDUAL']),
  datacenter: z.string().min(1),
});

const updateBlockSchema = createBlockSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const datacenter = searchParams.get('datacenter');
    const isActive = searchParams.get('isActive');

    const where: any = {};
    if (datacenter) where.datacenter = datacenter;
    if (isActive !== null) where.isActive = isActive === 'true';

    const blocks = await prisma.iPv4Block.findMany({
      where,
      include: {
        assignments: {
          where: { isActive: true },
          include: {
            service: {
              select: { id: true, name: true, type: true }
            },
            user: {
              select: { id: true, username: true, email: true }
            }
          }
        },
        reservations: {
          where: { isActive: true },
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
          where: { isActive: true }
        },
        _count: {
          select: {
            assignments: { where: { isActive: true } },
            reservations: { where: { isActive: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ blocks });
  } catch (error) {
    console.error('Error fetching IPv4 blocks:', error);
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
    const validatedData = createBlockSchema.parse(body);

    // Check if network already exists
    const existingBlock = await prisma.iPv4Block.findFirst({
      where: { network: validatedData.network }
    });

    if (existingBlock) {
      return NextResponse.json({ error: 'Network already exists' }, { status: 400 });
    }

    const block = await prisma.iPv4Block.create({
      data: validatedData
    });

    return NextResponse.json({ block }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error creating IPv4 block:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
