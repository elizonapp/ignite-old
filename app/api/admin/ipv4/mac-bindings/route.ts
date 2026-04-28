import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const createMACBindingSchema = z.object({
  macAddress: z.string().regex(/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/, 'Invalid MAC address format'),
  ipv4AssignmentId: z.string(),
});

const updateMACBindingSchema = z.object({
  macAddress: z.string().regex(/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/, 'Invalid MAC address format').optional(),
  isActive: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const assignmentId = searchParams.get('assignmentId');
    const macAddress = searchParams.get('macAddress');
    const isActive = searchParams.get('isActive');

    const where: any = {};
    if (assignmentId) where.ipv4AssignmentId = assignmentId;
    if (macAddress) where.macAddress = macAddress;
    if (isActive !== null) where.isActive = isActive === 'true';

    const macBindings = await prisma.mACBinding.findMany({
      where,
      include: {
        ipv4Assignment: {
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
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ macBindings });
  } catch (error) {
    console.error('Error fetching MAC bindings:', error);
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
    const validatedData = createMACBindingSchema.parse(body);

    // Check if MAC address is already bound
    const existingBinding = await prisma.mACBinding.findFirst({
      where: { 
        macAddress: validatedData.macAddress,
        isActive: true 
      }
    });

    if (existingBinding) {
      return NextResponse.json({ error: 'MAC address already bound' }, { status: 400 });
    }

    // Verify the assignment exists and is active
    const assignment = await prisma.iPv4Assignment.findUnique({
      where: { id: validatedData.ipv4AssignmentId }
    });

    if (!assignment || !assignment.isActive) {
      return NextResponse.json({ error: 'Invalid or inactive assignment' }, { status: 400 });
    }

    const macBinding = await prisma.mACBinding.create({
      data: validatedData,
      include: {
        ipv4Assignment: {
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
        }
      }
    });

    return NextResponse.json({ macBinding }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error creating MAC binding:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
