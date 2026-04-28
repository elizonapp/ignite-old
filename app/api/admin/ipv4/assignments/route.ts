import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const createAssignmentSchema = z.object({
  ipv4BlockId: z.string(),
  serviceId: z.string().optional(),
  userId: z.string().optional(),
  ipAddress: z.string().regex(/^(\d{1,3}\.){3}\d{1,3}$/, 'Invalid IP format'),
  subnetMask: z.string().regex(/^(\d{1,3}\.){3}\d{1,3}$/, 'Invalid subnet mask'),
  gateway: z.string().regex(/^(\d{1,3}\.){3}\d{1,3}$/, 'Invalid IP format'),
  macAddress: z.string().optional(),
  notes: z.string().optional(),
});

const updateAssignmentSchema = z.object({
  serviceId: z.string().optional(),
  userId: z.string().optional(),
  macAddress: z.string().optional(),
  notes: z.string().optional(),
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
    const serviceId = searchParams.get('serviceId');
    const userId = searchParams.get('userId');
    const isActive = searchParams.get('isActive');

    const where: any = {};
    if (blockId) where.ipv4BlockId = blockId;
    if (serviceId) where.serviceId = serviceId;
    if (userId) where.userId = userId;
    if (isActive !== null) where.isActive = isActive === 'true';

    const assignments = await prisma.iPv4Assignment.findMany({
      where,
      include: {
        ipv4Block: {
          select: { id: true, name: true, network: true, datacenter: true }
        },
        service: {
          select: { id: true, name: true, type: true, status: true }
        },
        user: {
          select: { id: true, username: true, email: true }
        },
        macBindings: true,
        vxlanConfigs: true
      },
      orderBy: { assignedAt: 'desc' }
    });

    return NextResponse.json({ assignments });
  } catch (error) {
    console.error('Error fetching IPv4 assignments:', error);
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
    const validatedData = createAssignmentSchema.parse(body);

    // Check if IP is already assigned
    const existingAssignment = await prisma.iPv4Assignment.findFirst({
      where: { 
        ipAddress: validatedData.ipAddress,
        isActive: true 
      }
    });

    if (existingAssignment) {
      return NextResponse.json({ error: 'IP address already assigned' }, { status: 400 });
    }

    // Verify the block exists and is active
    const block = await prisma.iPv4Block.findUnique({
      where: { id: validatedData.ipv4BlockId }
    });

    if (!block || !block.isActive) {
      return NextResponse.json({ error: 'Invalid or inactive block' }, { status: 400 });
    }

    const assignment = await prisma.iPv4Assignment.create({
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

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error creating IPv4 assignment:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
