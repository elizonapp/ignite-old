import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const updateMACBindingSchema = z.object({
  macAddress: z.string().regex(/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/, 'Invalid MAC address format').optional(),
  isActive: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ bindingId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { bindingId } = await params;
    const macBinding = await prisma.mACBinding.findUnique({
      where: { id: bindingId },
      include: {
        ipv4Assignment: {
          include: {
            ipv4Block: true,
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

    if (!macBinding) {
      return NextResponse.json({ error: 'MAC binding not found' }, { status: 404 });
    }

    return NextResponse.json({ macBinding });
  } catch (error) {
    console.error('Error fetching MAC binding:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ bindingId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { bindingId } = await params;
    const body = await request.json();
    const validatedData = updateMACBindingSchema.parse(body);

    // Check if new MAC address is already bound (if changing MAC)
    if (validatedData.macAddress) {
      const existingBinding = await prisma.mACBinding.findFirst({
        where: { 
          macAddress: validatedData.macAddress,
          isActive: true,
          id: { not: bindingId }
        }
      });

      if (existingBinding) {
        return NextResponse.json({ error: 'MAC address already bound' }, { status: 400 });
      }
    }

    const macBinding = await prisma.mACBinding.update({
      where: { id: bindingId },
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

    return NextResponse.json({ macBinding });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error updating MAC binding:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ bindingId: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { bindingId } = await params;
    // Soft delete by setting isActive to false
    const macBinding = await prisma.mACBinding.update({
      where: { id: bindingId },
      data: { isActive: false }
    });

    return NextResponse.json({ message: 'MAC binding deactivated successfully', macBinding });
  } catch (error) {
    console.error('Error deactivating MAC binding:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
