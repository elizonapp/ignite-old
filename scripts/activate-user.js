/**
 * Manual User Activation Script
 * Aktiviert einen Benutzer manuell ohne E-Mail-Verifizierung (nur für Tests!)
 * 
 * Usage:
 *   node scripts/activate-user.js <email>
 *   node scripts/activate-user.js test@example.com
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function activateUser(email) {
  try {
    console.log(`Suche Benutzer mit E-Mail: ${email}`);
    
    // Find user
    const user = await prisma.user.findUnique({
      where: { email }
    });
    
    if (!user) {
      console.error(`❌ Benutzer nicht gefunden: ${email}`);
      process.exit(1);
    }
    
    console.log(`\nBenutzer gefunden:`);
    console.log(`  ID: ${user.id}`);
    console.log(`  Name: ${user.firstName} ${user.lastName}`);
    console.log(`  E-Mail: ${user.email}`);
    console.log(`  Aktiv: ${user.isActive}`);
    console.log(`  E-Mail verifiziert: ${user.isEmailVerified}`);
    
    if (user.isActive && user.isEmailVerified) {
      console.log(`\n✅ Benutzer ist bereits aktiviert!`);
      process.exit(0);
    }
    
    // Activate user
    const updatedUser = await prisma.user.update({
      where: { email },
      data: {
        isActive: true,
        isEmailVerified: true
      }
    });
    
    console.log(`\n✅ Benutzer erfolgreich aktiviert!`);
    console.log(`  Aktiv: ${updatedUser.isActive}`);
    console.log(`  E-Mail verifiziert: ${updatedUser.isEmailVerified}`);
    console.log(`\n👉 Der Benutzer kann sich jetzt bei /cp/login anmelden.`);
    
  } catch (error) {
    console.error(`❌ Fehler:`, error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Get email from command line argument
const email = process.argv[2];

if (!email) {
  console.error('❌ Fehler: E-Mail-Adresse erforderlich');
  console.log('\nUsage:');
  console.log('  node scripts/activate-user.js <email>');
  console.log('\nBeispiel:');
  console.log('  node scripts/activate-user.js test@example.com');
  process.exit(1);
}

// Validate email format
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (!emailRegex.test(email)) {
  console.error('❌ Fehler: Ungültiges E-Mail-Format');
  process.exit(1);
}

activateUser(email);

