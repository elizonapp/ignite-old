import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const createVXLANSchema = z.object({
  name: z.string().min(1),
  vni: z.number().int().min(1).max(16777215),
  ipv4AssignmentId: z.string().optional(),
  isDatacenterWide: z.boolean().default(false),
  config: z.string().min(1), // JSON configuration
});

const updateVXLANSchema = z.object({
  name: z.string().min(1).optional(),
  config: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const vxlanConfigs = await prisma.vXLANConfig.findMany({
      where: {
        userId: session.user.id,
        isActive: true
      },
      include: {
        ipv4Block: {
          select: { id: true, name: true, network: true, datacenter: true }
        },
        ipv4Assignment: {
          select: { id: true, ipAddress: true, subnetMask: true, gateway: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ vxlanConfigs });
  } catch (error) {
    console.error('Error fetching user VXLAN configs:', error);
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

    // If assignmentId is provided, verify it belongs to the user
    if (validatedData.ipv4AssignmentId) {
      const assignment = await prisma.iPv4Assignment.findFirst({
        where: {
          id: validatedData.ipv4AssignmentId,
          userId: session.user.id,
          isActive: true
        }
      });

      if (!assignment) {
        return NextResponse.json({ error: 'Invalid assignment' }, { status: 400 });
      }
    }

    const vxlanConfig = await prisma.vXLANConfig.create({
      data: {
        ...validatedData,
        userId: session.user.id
      },
      include: {
        ipv4Block: {
          select: { id: true, name: true, network: true, datacenter: true }
        },
        ipv4Assignment: {
          select: { id: true, ipAddress: true, subnetMask: true, gateway: true }
        }
      }
    });

    return NextResponse.json({ vxlanConfig }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error creating user VXLAN config:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
