import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { IPv4ProxmoxService } from '@/lib/ipv4-proxmox';
import { z } from 'zod';

const sdnNetworkSchema = z.object({
  datacenterId: z.string(),
  sdnNetworkId: z.string()
});

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = sdnNetworkSchema.parse(body);

    const ipv4ProxmoxService = new IPv4ProxmoxService();

    // Create SDN network configuration
    const success = await ipv4ProxmoxService.createSDNNetworkConfiguration(
      validatedData.datacenterId,
      validatedData.sdnNetworkId
    );

    if (success) {
      return NextResponse.json({ 
        message: 'SDN network configuration created successfully',
        datacenterId: validatedData.datacenterId,
        sdnNetworkId: validatedData.sdnNetworkId
      });
    } else {
      return NextResponse.json({ error: 'Failed to create SDN network configuration' }, { status: 500 });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error creating SDN network configuration:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
