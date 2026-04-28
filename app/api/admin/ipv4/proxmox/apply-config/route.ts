import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { IPv4ProxmoxService } from '@/lib/ipv4-proxmox';
import { z } from 'zod';

const applyConfigSchema = z.object({
  datacenterId: z.string(),
  vmid: z.number().int().min(1),
  assignmentId: z.string(),
  isVM: z.boolean().default(true)
});

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = applyConfigSchema.parse(body);

    const ipv4ProxmoxService = new IPv4ProxmoxService();

    // Validate configuration before applying
    const isValid = await ipv4ProxmoxService.validateIPv4Configuration(validatedData.assignmentId);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid IPv4 configuration' }, { status: 400 });
    }

    // Apply IPv4 configuration
    const success = await ipv4ProxmoxService.applyIPv4Configuration(
      validatedData.datacenterId,
      validatedData.vmid,
      validatedData.assignmentId,
      validatedData.isVM
    );

    if (success) {
      return NextResponse.json({ 
        message: 'IPv4 configuration applied successfully',
        datacenterId: validatedData.datacenterId,
        vmid: validatedData.vmid,
        assignmentId: validatedData.assignmentId
      });
    } else {
      return NextResponse.json({ error: 'Failed to apply IPv4 configuration' }, { status: 500 });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    console.error('Error applying IPv4 configuration:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
