import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const serviceId = searchParams.get('serviceId');

    const where: any = {
      userId: session.user.id,
      isActive: true
    };

    if (serviceId) {
      where.serviceId = serviceId;
    }

    const assignments = await prisma.iPv4Assignment.findMany({
      where,
      include: {
        ipv4Block: {
          select: { id: true, name: true, network: true, datacenter: true }
        },
        service: {
          select: { id: true, name: true, type: true, status: true }
        },
        macBindings: true,
        vxlanConfigs: {
          where: { isActive: true }
        }
      },
      orderBy: { assignedAt: 'desc' }
    });

    return NextResponse.json({ assignments });
  } catch (error) {
    console.error('Error fetching user IPv4 assignments:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
