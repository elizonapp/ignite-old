import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const createVXLANSchema = z.object({
  name: z.string().min(1),
  vni: z.number().int().min(1).max(16777215), // VXLAN VNI range
  ipv4BlockId: z.string().optional(),
  ipv4AssignmentId: z.string().optional(),
  userId: z.string().optional(),
  isDatacenterWide: z.boolean().default(false),
  isForced: z.boolean().default(false),
  config: z.string().min(1), // JSON configuration
});

const updateVXLANSchema = z.object({
  name: z.string().min(1).optional(),
  isDatacenterWide: z.boolean().optional(),
  isForced: z.boolean().optional(),
  config: z.string().min(1).optional(),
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
    const assignmentId = searchParams.get('assignmentId');
    const userId = searchParams.get('userId');
    const isActive = searchParams.get('isActive');
    const isDatacenterWide = searchParams.get('isDatacenterWide');

    const where: any = {};
    if (blockId) where.ipv4BlockId = blockId;
    if (assignmentId) where.ipv4AssignmentId = assignmentId;
    if (userId) where.userId = userId;
    if (isActive !== null) where.isActive = isActive === 'true';
    if (isDatacenterWide !== null) where.isDatacenterWide = isDatacenterWide === 'true';

    const vxlanConfigs = await prisma.vXLANConfig.findMany({
      where,
      include: {
        ipv4Block: {
          select: { id: true, name: true, network: true, datacenter: true }
        },
        ipv4Assignment: {
          select: { id: true, ipAddress: true, subnetMask: true, gateway: true }
        },
        user: {
          select: { id: true, username: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ vxlanConfigs });
  } catch (error) {
    console.error('Error fetching VXLAN configs:', error);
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
    const validatedData = createVXLANSchema.parse(body);

    // Check if VNI is already in use
    const existingVXLAN = await prisma.vXLANConfig.findFirst({
      where: { 
        vni: validatedData.vni,
        isActive: true 
      }
    });

    if (existingVXLAN) {
      return NextResponse.json({ error: 'VNI already in use' }, { status: 400 });
    }

    // Validate JSON config
    try {
      JSON.parse(validatedData.config);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON configuration' }, { status: 400 });
    }

    const vxlanConfig = await prisma.vXLANConfig.create({
      data: validatedData,
      include: {
        ipv4Block: {
          select: { id: true, name: true, network: true, datacenter: true }
        },
        ipv4Assignment: {
          select: { id: true, ipAddress: true, subnetMask: true, gateway: true }
        },
        user: {
          select: { id: true, username: true, email: true }
        }
      }
    });

    return NextResponse.json({ vxlanConfig }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error creating VXLAN config:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
