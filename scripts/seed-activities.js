/**
 * Seed Script for Activity Logs
 * Creates sample activity logs for testing
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding activity logs...');

  // Find a test user (get first user from database)
  const users = await prisma.user.findMany({ take: 5 });
  
  if (users.length === 0) {
    console.log('⚠️ No users found in database. Please create users first.');
    return;
  }

  const activityTypes = [
    'INVOICE_CREATED',
    'INVOICE_PAID',
    'SERVICE_CREATED',
    'SERVICE_PROVISIONED',
    'SERVICE_RESTARTED',
    'SERVICE_STOPPED',
    'SERVICE_STARTED',
    'SERVICE_CANCELLED',
    'SERVICE_DELETED',
    'SERVICE_SUSPENDED',
    'SERVICE_REACTIVATED',
    'TICKET_CREATED',
    'TICKET_REPLIED',
    'TICKET_CLOSED',
    'TRANSACTION_COMPLETED',
    'ACCOUNT_VERIFIED',
    'ACCOUNT_UPGRADED',
    'PASSWORD_CHANGED',
    'ORDER_PLACED',
    'ORDER_COMPLETED',
  ];

  const sampleActivities = [
    {
      activityType: 'SERVICE_PROVISIONED',
      title: 'Service bereitgestellt',
      description: 'VPS "VPS-001" wurde erfolgreich bereitgestellt',
      metadata: JSON.stringify({ serviceName: 'VPS-001', serviceType: 'VPS' }),
    },
    {
      activityType: 'INVOICE_PAID',
      title: 'Rechnung bezahlt',
      description: 'Zahlung von €29.99 für Rechnung #INV-001',
      metadata: JSON.stringify({ invoiceNumber: 'INV-001', amount: 29.99 }),
    },
    {
      activityType: 'SERVICE_RESTARTED',
      title: 'Service neugestartet',
      description: 'Service "VPS-001" wurde neugestartet',
      metadata: JSON.stringify({ serviceName: 'VPS-001' }),
    },
    {
      activityType: 'TICKET_REPLIED',
      title: 'Ticket beantwortet',
      description: 'Antwort auf Ticket "Problem mit Server" erhalten',
      metadata: JSON.stringify({ ticketId: 'ticket-123', ticketTitle: 'Problem mit Server' }),
    },
    {
      activityType: 'SERVICE_CREATED',
      title: 'Service erstellt',
      description: 'VPS "VPS-002" wurde erstellt',
      metadata: JSON.stringify({ serviceName: 'VPS-002', serviceType: 'VPS' }),
    },
  ];

  let totalCreated = 0;

  for (const user of users) {
    console.log(`📝 Creating activities for user: ${user.email}`);
    
    // Create 5 sample activities for each user
    for (const activity of sampleActivities) {
      try {
        await prisma.activityLog.create({
          data: {
            userId: user.id,
            ...activity,
          },
        });
        totalCreated++;
      } catch (error) {
        console.error(`Error creating activity for user ${user.email}:`, error.message);
      }
    }
  }

  console.log(`✅ Successfully created ${totalCreated} activity logs for ${users.length} users`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding activities:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

