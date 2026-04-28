/**
 * Debug-Skript für Login-Probleme
 * Testet das Passwort-Hashing-System und prüft Benutzer in der Datenbank
 */

const crypto = require('crypto');
const bcrypt = require('bcryptjs');

// Simuliere client-seitiges Hashing (SHA-256)
function hashPasswordClient(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Simuliere server-seitiges Hashing (BCrypt)
async function hashPasswordServer(clientHash) {
  return bcrypt.hash(clientHash, 12);
}

// Teste Passwort-Verifikation
async function verifyPassword(clientHash, serverHash) {
  return bcrypt.compare(clientHash, serverHash);
}

async function testPasswordFlow() {
  console.log('🔍 Teste Passwort-Hashing-System...\n');
  
  // Teste verschiedene Passwörter
  const passwords = ['test123', 'user123', 'admin123'];
  
  for (const password of passwords) {
    console.log(`📝 Teste Passwort: "${password}"`);
    
    // 1. Client-seitiges Hashing
    const clientHash = hashPasswordClient(password);
    console.log(`   Client Hash (SHA-256): ${clientHash.substring(0, 20)}...`);
    
    // 2. Server-seitiges Hashing
    const serverHash = await hashPasswordServer(clientHash);
    console.log(`   Server Hash (BCrypt): ${serverHash.substring(0, 20)}...`);
    
    // 3. Verifikation testen
    const isValid = await verifyPassword(clientHash, serverHash);
    console.log(`   Verifikation: ${isValid ? '✅ ERFOLGREICH' : '❌ FEHLGESCHLAGEN'}`);
    
    console.log('');
  }
  
  console.log('🎯 Erwartete Hashes für Demo-Benutzer:');
  console.log('   user1@test.de: test123 → SHA-256 → BCrypt');
  console.log('   user@example.com: user123 → SHA-256 → BCrypt');
  console.log('   admin@test.de: admin123 → SHA-256 → BCrypt');
}

// Führe Tests aus
testPasswordFlow().catch(console.error);

