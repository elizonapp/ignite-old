import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { IPv4ProxmoxService } from '@/lib/ipv4-proxmox';
import { z } from 'zod';

const vxlanConfigSchema = z.object({
  datacenterId: z.string(),
  vxlanConfigId: z.string(),
  action: z.enum(['create', 'remove'])
});

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = vxlanConfigSchema.parse(body);

    const ipv4ProxmoxService = new IPv4ProxmoxService();

    let success: boolean;

    if (validatedData.action === 'create') {
      success = await ipv4ProxmoxService.createVXLANConfiguration(
        validatedData.datacenterId,
        validatedData.vxlanConfigId
      );
    } else if (validatedData.action === 'remove') {
      success = await ipv4ProxmoxService.removeVXLANConfiguration(
        validatedData.datacenterId,
        validatedData.vxlanConfigId
      );
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    if (success) {
      return NextResponse.json({ 
        message: `VXLAN configuration ${validatedData.action}d successfully`,
        datacenterId: validatedData.datacenterId,
        vxlanConfigId: validatedData.vxlanConfigId,
        action: validatedData.action
      });
    } else {
      return NextResponse.json({ error: `Failed to ${validatedData.action} VXLAN configuration` }, { status: 500 });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error managing VXLAN configuration:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
