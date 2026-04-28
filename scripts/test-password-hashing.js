/**
 * Password Hashing Test Script
 * Testet die Passwort-Hashing-Mechanismen
 * 
 * Usage: node scripts/test-password-hashing.js
 */

const bcrypt = require('bcryptjs');
const crypto = require('crypto');

// Client-side hash simulation (SHA-256)
function hashPasswordClient(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Server-side hash (BCrypt)
async function hashPasswordServer(sha256Hash) {
  return bcrypt.hash(sha256Hash, 12);
}

// Server-side verification
async function verifyPasswordServer(sha256Hash, bcryptHash) {
  return bcrypt.compare(sha256Hash, bcryptHash);
}

async function testPasswordFlow() {
  console.log('🔐 Password Hashing Test\n');
  console.log('=' .repeat(60));
  
  // Test password
  const testPassword = 'TestPasswort123!';
  console.log(`\n1️⃣  Original Passwort: "${testPassword}"`);
  console.log(`   Länge: ${testPassword.length} Zeichen`);
  
  // Step 1: Client-side hash
  console.log('\n2️⃣  CLIENT-SEITIGES HASHING (SHA-256)');
  const clientHash = hashPasswordClient(testPassword);
  console.log(`   Hash: ${clientHash}`);
  console.log(`   Länge: ${clientHash.length} Zeichen`);
  console.log(`   ✓ Sollte 64 Zeichen haben`);
  
  if (clientHash.length !== 64) {
    console.error(`   ❌ FEHLER: SHA-256 Hash sollte 64 Zeichen haben!`);
    process.exit(1);
  }
  
  // Step 2: Server-side hash
  console.log('\n3️⃣  SERVER-SEITIGES HASHING (BCrypt)');
  const serverHash = await hashPasswordServer(clientHash);
  console.log(`   Hash: ${serverHash}`);
  console.log(`   Länge: ${serverHash.length} Zeichen`);
  console.log(`   ✓ Sollte 60 Zeichen haben`);
  
  if (serverHash.length !== 60) {
    console.error(`   ❌ FEHLER: BCrypt Hash sollte 60 Zeichen haben!`);
    process.exit(1);
  }
  
  // Step 3: Verification (LOGIN)
  console.log('\n4️⃣  LOGIN-VERIFIZIERUNG');
  console.log(`   Benutzer gibt Passwort ein: "${testPassword}"`);
  
  // Client hashes again
  const loginClientHash = hashPasswordClient(testPassword);
  console.log(`   Client-Hash bei Login: ${loginClientHash}`);
  console.log(`   Übereinstimmung mit Registrierung: ${loginClientHash === clientHash ? '✅' : '❌'}`);
  
  // Server verifies
  const isValid = await verifyPasswordServer(loginClientHash, serverHash);
  console.log(`   Server-Verifizierung: ${isValid ? '✅ ERFOLGREICH' : '❌ FEHLGESCHLAGEN'}`);
  
  // Test with wrong password
  console.log('\n5️⃣  TEST MIT FALSCHEM PASSWORT');
  const wrongPassword = 'FalschesPasswort123!';
  const wrongClientHash = hashPasswordClient(wrongPassword);
  const isValidWrong = await verifyPasswordServer(wrongClientHash, serverHash);
  console.log(`   Falsches Passwort: "${wrongPassword}"`);
  console.log(`   Server-Verifizierung: ${isValidWrong ? '❌ FEHLER: Sollte fehlschlagen!' : '✅ Korrekt abgelehnt'}`);
  
  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('\n📊 ZUSAMMENFASSUNG\n');
  console.log(`   ✓ SHA-256 Hash-Länge: ${clientHash.length === 64 ? '✅ Korrekt (64)' : '❌ Falsch'}`);
  console.log(`   ✓ BCrypt Hash-Länge: ${serverHash.length === 60 ? '✅ Korrekt (60)' : '❌ Falsch'}`);
  console.log(`   ✓ Korrektes Passwort: ${isValid ? '✅ Akzeptiert' : '❌ Abgelehnt'}`);
  console.log(`   ✓ Falsches Passwort: ${!isValidWrong ? '✅ Abgelehnt' : '❌ Akzeptiert'}`);
  
  if (clientHash.length === 64 && serverHash.length === 60 && isValid && !isValidWrong) {
    console.log('\n✅ ALLE TESTS BESTANDEN!\n');
    console.log('Das Passwort-Hashing-System funktioniert korrekt.');
    console.log('\nWenn Sie sich nicht anmelden können, überprüfen Sie:');
    console.log('  1. Ist die E-Mail-Adresse verifiziert? (isActive = true)');
    console.log('  2. Verwenden Sie das richtige Passwort?');
    console.log('  3. Überprüfen Sie die Debug-Logs in Browser und Server');
  } else {
    console.log('\n❌ EINIGE TESTS FEHLGESCHLAGEN!\n');
    console.log('Bitte überprüfen Sie die Passwort-Hashing-Implementierung.');
    process.exit(1);
  }
  
  console.log('\n' + '='.repeat(60) + '\n');
}

// Run tests
testPasswordFlow().catch(error => {
  console.error('\n❌ FEHLER:', error.message);
  process.exit(1);
});

