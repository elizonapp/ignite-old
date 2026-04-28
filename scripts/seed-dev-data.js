#!/usr/bin/env node

/**
 * Development Seed Script
 * Creates comprehensive test data for all CP/Admin functionalities
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

const prisma = new PrismaClient();

/**
 * Hash password using SHA-256 (client-side simulation)
 */
function hashPasswordClient(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

/**
 * Double-hash password: SHA-256 (client) + BCrypt (server)
 */
async function hashPasswordDouble(password) {
  const clientHash = hashPasswordClient(password);
  return await bcrypt.hash(clientHash, 12);
}

async function main() {
  console.log('🌱 Seeding development data...');

  try {
    // 1. Create test users with different roles
    console.log('\n👥 Creating test users...');
    
    // Hash passwords once for reuse (double-hashed: SHA-256 + BCrypt)
    const adminPasswordHash = await hashPasswordDouble('admin123');
    const supportPasswordHash = await hashPasswordDouble('support123');
    const testPasswordHash = await hashPasswordDouble('test123');

    const adminUser = await prisma.user.upsert({
      where: { email: 'admin@test.de' },
      update: {
        passwordHash: adminPasswordHash,
        isActive: true,
        isEmailVerified: true,
        role: 'ADMIN',
      },
      create: {
        email: 'admin@test.de',
        username: 'admin',
        passwordHash: adminPasswordHash,
        firstName: 'Admin',
        lastName: 'User',
        role: 'ADMIN',
        balance: 1000.00,
        isActive: true,
        isEmailVerified: true,
        accountType: 'BUSINESS',
        verificationStatus: 'VERIFIED',
        verificationLimit: 10000.00,
      },
    });

    const supportUser = await prisma.user.upsert({
      where: { email: 'support@test.de' },
      update: {
        passwordHash: supportPasswordHash,
        isActive: true,
        isEmailVerified: true,
        role: 'SUPPORT',
      },
      create: {
        email: 'support@test.de',
        username: 'support',
        passwordHash: supportPasswordHash,
        firstName: 'Support',
        lastName: 'Agent',
        role: 'SUPPORT',
        balance: 500.00,
        isActive: true,
        isEmailVerified: true,
        accountType: 'PERSONAL',
        verificationStatus: 'VERIFIED',
        verificationLimit: 1000.00,
      },
    });

    const testUsers = [];
    for (let i = 1; i <= 5; i++) {
      const user = await prisma.user.upsert({
        where: { email: `user${i}@test.de` },
        update: {
          passwordHash: testPasswordHash,
          isActive: true,
          isEmailVerified: i % 2 === 0,
        },
        create: {
          email: `user${i}@test.de`,
          username: `testuser${i}`,
          passwordHash: testPasswordHash,
          firstName: `Test${i}`,
          lastName: `User${i}`,
          role: 'USER',
          balance: 100.00 * i,
          affiliateBalance: 50.00 * i,
          isActive: true,
          isEmailVerified: i % 2 === 0, // Jeder zweite nicht verifiziert
          accountType: i % 2 === 0 ? 'BUSINESS' : 'PERSONAL',
          verificationStatus: ['PENDING', 'VERIFIED', 'UNDER_REVIEW', 'REJECTED'][i % 4],
          verificationLimit: 250.00,
        },
      });
      testUsers.push(user);
    }

    console.log(`✅ Created ${testUsers.length + 2} test users`);

    // 2. Create products
    console.log('\n📦 Creating products...');
    
    const vpsProduct = await prisma.product.upsert({
      where: { id: 'test-vps-1' },
      update: {},
      create: {
        id: 'test-vps-1',
        name: 'VPS Basic',
        type: 'VPS',
        category: 'Virtual Private Server',
        description: 'Basic VPS Package for testing',
        status: 'ACTIVE',
        basePrice: 9.99,
        configuration: JSON.stringify({ cpu: 2, ram: 4, storage: 80 }),
        features: JSON.stringify(['SSD Storage', 'DDoS Protection', '1 Gbit/s Port']),
      },
    });

    const dedicatedProduct = await prisma.product.upsert({
      where: { id: 'test-dedicated-1' },
      update: {},
      create: {
        id: 'test-dedicated-1',
        name: 'Dedicated Server Pro',
        type: 'DEDICATED',
        category: 'Dedicated Server',
        description: 'Dedicated Server for testing',
        status: 'ACTIVE',
        basePrice: 99.99,
        configuration: JSON.stringify({ cpu: 'Intel Xeon', ram: 32, storage: 2000 }),
        features: JSON.stringify(['Dedicated Resources', 'Full Root Access', '10 Gbit/s Port']),
      },
    });

    const addonProduct = await prisma.product.upsert({
      where: { id: 'test-addon-1' },
      update: {},
      create: {
        id: 'test-addon-1',
        name: 'Additional IPv4',
        type: 'ADDON',
        category: 'Network Addon',
        description: 'Additional IPv4 Address',
        status: 'ACTIVE',
        basePrice: 2.99,
        configuration: JSON.stringify({ type: 'ipv4' }),
        features: JSON.stringify(['Static IPv4', 'Instant Setup']),
      },
    });

    console.log('✅ Created 3 products');

    // 3. Create orders with different statuses
    console.log('\n📋 Creating orders...');
    
    const orderStatuses = ['PENDING', 'FULFILLED', 'CANCELLED'];
    const orders = [];
    
    for (let i = 0; i < testUsers.length; i++) {
      const status = orderStatuses[i % orderStatuses.length];
      const order = await prisma.order.create({
        data: {
          userId: testUsers[i].id,
          productId: i % 2 === 0 ? dedicatedProduct.id : vpsProduct.id,
          serviceName: `Test ${i % 2 === 0 ? 'Dedicated' : 'VPS'} ${i + 1}`,
          amount: i % 2 === 0 ? 99.99 : 9.99,
          status: status,
          orderType: i % 2 === 0 ? 'DEDICATED_SERVER' : 'VPS',
          rackNumber: i % 2 === 0 && status === 'FULFILLED' ? `R${i + 1}` : null,
          unitPosition: i % 2 === 0 && status === 'FULFILLED' ? `U${i * 2}` : null,
          unitHeight: i % 2 === 0 && status === 'FULFILLED' ? '2U' : null,
          ipAddress: status === 'FULFILLED' ? `192.168.1.${100 + i}` : null,
          serverUsername: status === 'FULFILLED' ? 'root' : null,
          serverPassword: status === 'FULFILLED' ? 'TestPass123!' : null,
          fulfilledBy: status === 'FULFILLED' ? adminUser.id : null,
          fulfilledAt: status === 'FULFILLED' ? new Date() : null,
          notes: status === 'PENDING' ? 'Wartet auf manuelle Genehmigung' : null,
        },
      });
      orders.push(order);
    }

    console.log(`✅ Created ${orders.length} orders`);

    // 4. Create services with different statuses
    console.log('\n🖥️ Creating services...');
    
    const serviceStatuses = ['PENDING', 'ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED', 'FAILED'];
    const services = [];
    
    for (let i = 0; i < testUsers.length * 2; i++) {
      const user = testUsers[i % testUsers.length];
      const status = serviceStatuses[i % serviceStatuses.length];
      const isVps = i % 3 !== 0;
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + (status === 'EXPIRED' ? -30 : 30));
      
      const service = await prisma.service.create({
        data: {
          userId: user.id,
          productId: isVps ? vpsProduct.id : dedicatedProduct.id,
          name: `${isVps ? 'VPS' : 'Dedicated'} Service ${i + 1}`,
          type: isVps ? 'VPS' : 'DEDICATED',
          status: status,
          configuration: JSON.stringify({
            cpu: isVps ? 2 : 8,
            ram: isVps ? 4 : 32,
            storage: isVps ? 80 : 2000,
            os: 'Ubuntu 22.04',
          }),
          autoRenew: i % 2 === 0,
          expiresAt: expiresAt,
          ipAddress: ['ACTIVE', 'SUSPENDED'].includes(status) ? `10.0.${Math.floor(i / 255)}.${i % 255}` : null,
          orderId: orders[i % orders.length].id,
        },
      });
      services.push(service);
    }

    console.log(`✅ Created ${services.length} services`);

    // 5. Create tickets with different statuses and priorities
    console.log('\n🎫 Creating support tickets...');
    
    const ticketStatuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
    const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
    const categories = ['Technical', 'Billing', 'General', 'Sales'];
    const tickets = [];
    
    for (let i = 0; i < 20; i++) {
      const user = testUsers[i % testUsers.length];
      const status = ticketStatuses[i % ticketStatuses.length];
      const priority = priorities[i % priorities.length];
      const category = categories[i % categories.length];
      
      const ticket = await prisma.ticket.create({
        data: {
          userId: user.id,
          assignedTo: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'].includes(status) 
            ? (i % 2 === 0 ? adminUser.id : supportUser.id)
            : null,
          title: `Test Ticket #${i + 1} - ${category}`,
          description: `Dies ist ein Test-Ticket für ${category}. Status: ${status}, Priorität: ${priority}`,
          status: status,
          priority: priority,
          category: category,
          closedAt: status === 'CLOSED' ? new Date() : null,
          comments: {
            create: [
              {
                userId: user.id,
                content: 'Initiale Nachricht vom Kunden',
                isAdmin: false,
              },
              ...(status !== 'OPEN' ? [{
                userId: i % 2 === 0 ? adminUser.id : supportUser.id,
                content: 'Antwort vom Support-Team',
                isAdmin: true,
              }] : []),
            ],
          },
        },
      });
      tickets.push(ticket);
    }

    console.log(`✅ Created ${tickets.length} tickets`);

    // 6. Create invoices with different statuses
    console.log('\n💶 Creating invoices...');
    
    const invoiceStatuses = ['UNPAID', 'PAID', 'OVERDUE', 'CANCELLED'];
    const invoices = [];
    
    for (let i = 0; i < 20; i++) {
      const user = testUsers[i % testUsers.length];
      const status = invoiceStatuses[i % invoiceStatuses.length];
      const amount = 9.99 + (i * 10);
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (status === 'OVERDUE' ? -15 : 14));
      
      const invoice = await prisma.invoice.create({
        data: {
          userId: user.id,
          number: `INV-2024-${String(1000 + i).padStart(5, '0')}`,
          amount: amount,
          status: status,
          dueDate: dueDate,
          paidAt: status === 'PAID' ? new Date() : null,
          description: `Rechnung für ${i % 2 === 0 ? 'VPS' : 'Dedicated'} Service`,
          items: JSON.stringify([
            {
              name: `${i % 2 === 0 ? 'VPS' : 'Dedicated'} Service`,
              quantity: 1,
              price: amount,
            },
          ]),
        },
      });
      invoices.push(invoice);
    }

    console.log(`✅ Created ${invoices.length} invoices`);

    // 7. Create deletion requests
    console.log('\n🗑️ Creating deletion requests...');
    
    const deletionStatuses = ['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'];
    const deletionRequests = [];
    
    for (let i = 0; i < 12; i++) {
      const user = testUsers[i % testUsers.length];
      const service = services[i % services.length];
      const status = deletionStatuses[i % deletionStatuses.length];
      
      const deletionRequest = await prisma.deletionRequest.create({
        data: {
          userId: user.id,
          serviceId: service.id,
          reason: `Testgrund für Löschung: ${['Nicht mehr benötigt', 'Zu teuer', 'Umzug zu anderem Anbieter', 'Nur zum Testen'][i % 4]}`,
          status: status,
          processedBy: status !== 'PENDING' ? adminUser.id : null,
          processedAt: status !== 'PENDING' ? new Date() : null,
          notes: status === 'REJECTED' ? 'Ablehnung: Offene Rechnung vorhanden' : null,
        },
      });
      deletionRequests.push(deletionRequest);
    }

    console.log(`✅ Created ${deletionRequests.length} deletion requests`);

    // 8. Create account upgrade requests
    console.log('\n⬆️ Creating account upgrade requests...');
    
    const upgradeStatuses = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];
    const upgradeRequests = [];
    
    for (let i = 0; i < 4; i++) {
      const user = testUsers[i];
      const status = upgradeStatuses[i];
      
      try {
        const upgradeRequest = await prisma.accountUpgradeRequest.create({
          data: {
            userId: user.id,
            status: status,
            reviewedAt: status !== 'PENDING' ? new Date() : null,
            reviewedBy: status !== 'PENDING' ? adminUser.id : null,
            rejectionReason: status === 'REJECTED' ? 'Unvollständige Dokumentation' : null,
            notes: status === 'APPROVED' ? 'Alle Dokumente geprüft und in Ordnung' : null,
          },
        });
        upgradeRequests.push(upgradeRequest);
      } catch (error) {
        // Skip if already exists (unique constraint)
        console.log(`  ⚠️ Upgrade request for user ${i + 1} already exists`);
      }
    }

    console.log(`✅ Created ${upgradeRequests.length} account upgrade requests`);

    // 9. Create verification documents
    console.log('\n📄 Creating verification documents...');
    
    const docStatuses = ['PENDING', 'VERIFIED', 'REJECTED', 'UNDER_REVIEW'];
    const docTypes = ['ID_CARD', 'PASSPORT', 'REGISTRATION_CERTIFICATE', 'GEWERBEANMELDUNG'];
    const verificationDocs = [];
    
    for (let i = 0; i < 8; i++) {
      const user = testUsers[i % testUsers.length];
      const status = docStatuses[i % docStatuses.length];
      const docType = docTypes[i % docTypes.length];
      
      const doc = await prisma.verificationDocument.create({
        data: {
          userId: user.id,
          documentType: docType,
          fileName: `test-document-${i + 1}.pdf`,
          storedName: `${uuidv4()}.pdf`,
          filePath: `/uploads/verification/${uuidv4()}.pdf`,
          fileSize: 1024 * (100 + i * 50),
          mimeType: 'application/pdf',
          status: status,
          verifiedAt: status === 'VERIFIED' ? new Date() : null,
          verifiedBy: status === 'VERIFIED' ? adminUser.id : null,
          rejectionReason: status === 'REJECTED' ? 'Dokument nicht lesbar oder abgelaufen' : null,
          verificationType: user.accountType === 'BUSINESS' ? 'BUSINESS' : 'DOCUMENT',
        },
      });
      verificationDocs.push(doc);
    }

    console.log(`✅ Created ${verificationDocs.length} verification documents`);

    // 10. Create affiliate requests
    console.log('\n🤝 Creating affiliate requests...');
    
    const affiliateStatuses = ['PENDING', 'APPROVED', 'REJECTED', 'COOLDOWN'];
    const affiliateRequests = [];
    
    for (let i = 0; i < testUsers.length; i++) {
      const user = testUsers[i];
      const status = affiliateStatuses[i % affiliateStatuses.length];
      
      const affiliateRequest = await prisma.affiliateRequest.create({
        data: {
          userId: user.id,
          requestedPercentage: 5.0 + (i * 2.5),
          currentPercentage: status === 'APPROVED' ? 5.0 : null,
          status: status,
          requestType: i % 2 === 0 ? 'NEW_CODE' : 'QUOTE_ADJUSTMENT',
          message: `Ich möchte gerne am Affiliate-Programm teilnehmen. Grund: ${['Großer Blog', 'YouTube Kanal', 'Social Media', 'Forum'][i % 4]}`,
          adminNotes: status === 'REJECTED' ? 'Nicht genügend Reichweite' : null,
          termsAccepted: true,
          termsAcceptedAt: new Date(),
          reviewedAt: status !== 'PENDING' ? new Date() : null,
          reviewedBy: status !== 'PENDING' ? adminUser.id.toString() : null,
        },
      });
      affiliateRequests.push(affiliateRequest);
    }

    console.log(`✅ Created ${affiliateRequests.length} affiliate requests`);

    // 11. Create affiliate codes for approved requests
    console.log('\n🎟️ Creating affiliate codes...');
    
    const affiliateCodes = [];
    for (let i = 0; i < testUsers.length; i++) {
      if (affiliateRequests[i].status === 'APPROVED') {
        const code = await prisma.affiliateCode.create({
          data: {
            code: `TEST${testUsers[i].username.toUpperCase()}`,
            userId: testUsers[i].id,
            description: 'Test Affiliate Code',
            singleTimePercentage: 5.0,
            recurringPercentage: 2.5,
            maxUses: 100,
            usedCount: Math.floor(Math.random() * 20),
            isActive: true,
          },
        });
        affiliateCodes.push(code);
      }
    }

    console.log(`✅ Created ${affiliateCodes.length} affiliate codes`);

    // 12. Create transactions
    console.log('\n💳 Creating transactions...');
    
    const transactionTypes = ['DEPOSIT', 'WITHDRAWAL', 'PAYMENT', 'REFUND'];
    const transactionStatuses = ['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'];
    const transactions = [];
    
    for (let i = 0; i < 20; i++) {
      const user = testUsers[i % testUsers.length];
      const type = transactionTypes[i % transactionTypes.length];
      const status = transactionStatuses[i % transactionStatuses.length];
      
      const transaction = await prisma.transaction.create({
        data: {
          userId: user.id,
          type: type,
          amount: 10.00 + (i * 5),
          description: `Test ${type} Transaction #${i + 1}`,
          status: status,
          reference: `REF-${Date.now()}-${i}`,
        },
      });
      transactions.push(transaction);
    }

    console.log(`✅ Created ${transactions.length} transactions`);

    // 13. Create notifications
    console.log('\n🔔 Creating notifications...');
    
    const notificationTypes = ['INFO', 'SUCCESS', 'WARNING', 'ERROR'];
    const notifications = [];
    
    for (let i = 0; i < 30; i++) {
      const user = testUsers[i % testUsers.length];
      const type = notificationTypes[i % notificationTypes.length];
      
      const notification = await prisma.notification.create({
        data: {
          userId: user.id,
          title: `Test Benachrichtigung ${i + 1}`,
          message: `Dies ist eine ${type} Testbenachrichtigung für den Benutzer.`,
          type: type,
          read: i % 3 === 0, // Jede dritte als gelesen markieren
        },
      });
      notifications.push(notification);
    }

    console.log(`✅ Created ${notifications.length} notifications`);

    // 14. Create invoice queue entries
    console.log('\n📊 Creating invoice queue entries...');
    
    const queueStatuses = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'];
    const queueEntries = [];
    
    for (let i = 0; i < 10; i++) {
      const user = testUsers[i % testUsers.length];
      const status = queueStatuses[i % queueStatuses.length];
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 14);
      
      const queueEntry = await prisma.invoiceQueue.create({
        data: {
          userId: user.id,
          amount: 19.99 + (i * 10),
          description: `Queue Invoice for Service #${i + 1}`,
          items: JSON.stringify([
            {
              name: `Service ${i + 1}`,
              quantity: 1,
              price: 19.99 + (i * 10),
            },
          ]),
          dueDate: dueDate,
          status: status,
          retryCount: status === 'FAILED' ? Math.floor(Math.random() * 3) : 0,
          lastError: status === 'FAILED' ? 'Test error: Connection timeout' : null,
          processedAt: ['COMPLETED', 'FAILED', 'CANCELLED'].includes(status) ? new Date() : null,
        },
      });
      queueEntries.push(queueEntry);
    }

    console.log(`✅ Created ${queueEntries.length} invoice queue entries`);

    // 15. Create business details for business accounts
    console.log('\n🏢 Creating business details...');
    
    let businessDetailsCount = 0;
    for (let i = 0; i < testUsers.length; i++) {
      if (testUsers[i].accountType === 'BUSINESS') {
        try {
          await prisma.businessDetails.create({
            data: {
              userId: testUsers[i].id,
              companyName: `Test GmbH ${i + 1}`,
              taxNumber: `12/345/6789${i}`,
              vatNumber: `DE${123456780 + i}`,
              businessType: ['INDIVIDUAL', 'VEREIN', 'GESELLSCHAFT', 'CORPORATION'][i % 4],
              isRegisteredBusiness: true,
              isAuthorizedPerson: true,
              hasHandelsregister: i % 2 === 0,
              hasGewerbeanmeldung: true,
            },
          });
          businessDetailsCount++;
        } catch (error) {
          // Skip if already exists
          console.log(`  ⚠️ Business details for user ${i + 1} already exist`);
        }
      }
    }

    console.log(`✅ Created ${businessDetailsCount} business details`);

    // 16. Create addresses for users
    console.log('\n🏠 Creating addresses...');
    
    const addresses = [];
    for (let i = 0; i < testUsers.length; i++) {
      const address = await prisma.address.create({
        data: {
          userId: testUsers[i].id,
          firstName: testUsers[i].firstName,
          lastName: testUsers[i].lastName,
          company: testUsers[i].accountType === 'BUSINESS' ? `Test GmbH ${i + 1}` : null,
          address: `Teststraße ${i + 1}`,
          city: ['Berlin', 'München', 'Hamburg', 'Köln', 'Frankfurt'][i % 5],
          postalCode: String(10000 + (i * 1000)).padStart(5, '0'),
          country: 'Germany',
          isDefault: true,
        },
      });
      addresses.push(address);
    }

    console.log(`✅ Created ${addresses.length} addresses`);

    // 17. Create IPv4 blocks and assignments
    console.log('\n🌐 Creating IPv4 blocks and assignments...');
    
    const ipv4Block = await prisma.iPv4Block.upsert({
      where: { id: 'test-ipv4-block-1' },
      update: {},
      create: {
        id: 'test-ipv4-block-1',
        name: 'Test IPv4 Block',
        network: '192.168.100.0/24',
        gateway: '192.168.100.1',
        subnetMask: '255.255.255.0',
        allocationType: 'SUBNET',
        datacenter: 'FRA-DC1',
        isActive: true,
      },
    });

    const ipAssignments = [];
    for (let i = 0; i < 10; i++) {
      const activeService = services.find(s => s.status === 'ACTIVE');
      if (activeService && i < 5) {
        const assignment = await prisma.iPv4Assignment.create({
          data: {
            ipv4BlockId: ipv4Block.id,
            serviceId: activeService.id,
            userId: activeService.userId,
            ipAddress: `192.168.100.${100 + i}`,
            subnetMask: '255.255.255.0',
            gateway: '192.168.100.1',
            isActive: true,
          },
        });
        ipAssignments.push(assignment);
      }
    }

    console.log(`✅ Created IPv4 block with ${ipAssignments.length} assignments`);

    // 18. Create discounts
    console.log('\n🎁 Creating discount codes...');
    
    const discounts = [];
    const discountCodes = [
      { code: 'WELCOME10', type: 'PERCENTAGE', value: 10, description: 'Willkommens-Rabatt 10%' },
      { code: 'SAVE20', type: 'PERCENTAGE', value: 20, description: 'Spare 20%' },
      { code: 'FIXED5', type: 'FIXED_AMOUNT', value: 5, description: '5€ Rabatt' },
      { code: 'EXPIRED', type: 'PERCENTAGE', value: 15, description: 'Abgelaufener Rabatt', expired: true },
      { code: 'INACTIVE', type: 'PERCENTAGE', value: 25, description: 'Inaktiver Rabatt', inactive: true },
    ];
    
    for (const discountData of discountCodes) {
      const validUntil = new Date();
      if (discountData.expired) {
        validUntil.setDate(validUntil.getDate() - 10);
      } else {
        validUntil.setDate(validUntil.getDate() + 30);
      }
      
      const discount = await prisma.discount.upsert({
        where: { code: discountData.code },
        update: {},
        create: {
          code: discountData.code,
          type: discountData.type,
          value: discountData.value,
          description: discountData.description,
          maxUses: 100,
          usedCount: Math.floor(Math.random() * 20),
          minAmount: discountData.type === 'FIXED_AMOUNT' ? 10 : null,
          validFrom: new Date(),
          validUntil: validUntil,
          isActive: !discountData.inactive,
        },
      });
      discounts.push(discount);
    }

    console.log(`✅ Created ${discounts.length} discount codes`);

    // Summary
    console.log('\n' + '='.repeat(50));
    console.log('✨ Development data seeding completed!');
    console.log('='.repeat(50));
    console.log('\n📊 Summary:');
    console.log(`  👥 Users: ${testUsers.length + 2} (inkl. Admin & Support)`);
    console.log(`  📦 Products: 3`);
    console.log(`  📋 Orders: ${orders.length}`);
    console.log(`  🖥️  Services: ${services.length}`);
    console.log(`  🎫 Tickets: ${tickets.length}`);
    console.log(`  💶 Invoices: ${invoices.length}`);
    console.log(`  🗑️  Deletion Requests: ${deletionRequests.length}`);
    console.log(`  ⬆️  Account Upgrade Requests: ${upgradeRequests.length}`);
    console.log(`  📄 Verification Documents: ${verificationDocs.length}`);
    console.log(`  🤝 Affiliate Requests: ${affiliateRequests.length}`);
    console.log(`  🎟️  Affiliate Codes: ${affiliateCodes.length}`);
    console.log(`  💳 Transactions: ${transactions.length}`);
    console.log(`  🔔 Notifications: ${notifications.length}`);
    console.log(`  📊 Invoice Queue: ${queueEntries.length}`);
    console.log(`  🏢 Business Details: ${businessDetailsCount}`);
    console.log(`  🏠 Addresses: ${addresses.length}`);
    console.log(`  🌐 IPv4 Assignments: ${ipAssignments.length}`);
    console.log(`  🎁 Discounts: ${discounts.length}`);
    
    console.log('\n🔐 Test Accounts:');
    console.log('  Admin: admin@test.de / admin123');
    console.log('  Support: support@test.de / support123');
    console.log('  Users: user1-5@test.de / test123');
    
    console.log('\n✅ All test data has been seeded successfully!');

  } catch (error) {
    console.error('\n❌ Error seeding development data:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });


