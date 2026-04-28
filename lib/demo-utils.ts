/**
 * Development utility to seed the database with demo data
 */

import { adminApiClient } from '@/lib/hooks/admin-api-client';
import { apiClient } from './api-client';

export async function seedDemoData() {
  try {
    // Seed database with demo data via API
    const response = await adminApiClient.seedDatabase();
    
    if (response.error) {
      console.error('Fehler beim Seeding der Datenbank:', response.error);
      return false;
    }
    
    console.log('Demo-Daten erfolgreich gesät');
    return true;
  } catch (error) {
    console.error('Fehler beim Seeding der Demo-Daten:', error);
    return false;
  }
}

export async function loginAsDemo() {
  try {
    // Use the same hashing method as reset-test-users route
    const crypto = await import('crypto');
    const hashPasswordClient = (password: string): string => {
      return crypto.createHash('sha256').update(password).digest('hex');
    };
    
    // First ensure test users exist by resetting them
    console.log('Stelle sicher, dass Test-Benutzer existieren...');
    const resetResponse = await fetch('/api/dev/reset-test-users', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!resetResponse.ok) {
      console.warn('Test-User-Reset fehlgeschlagen, versuche trotzdem Login...');
    }
    
    // Try user1@test.de first (from reset-test-users route) with test123
    const testPasswordHash = hashPasswordClient('test123');
    let response = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        email: 'user1@test.de', 
        password: testPasswordHash 
      }),
    });
    
    // Fallback to user@example.com (from admin/seed route) with user123
    if (!response.ok) {
      const userPasswordHash = hashPasswordClient('user123');
      response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email: 'user@example.com', 
          password: userPasswordHash 
        }),
      });
    }
    
    if (response.ok) {
      console.log('Erfolgreich als Demo-Benutzer angemeldet');
      return true;
    } else {
      const data = await response.json();
      console.error('Fehler beim Anmelden als Demo-Benutzer:', data.error || response.statusText);
      return false;
    }
  } catch (error) {
    console.error('Fehler beim Anmelden als Demo-Benutzer:', error);
    return false;
  }
}

export async function loginAsAdmin() {
  try {
    // Use the same hashing method as reset-test-users route
    const crypto = await import('crypto');
    const hashPasswordClient = (password: string): string => {
      return crypto.createHash('sha256').update(password).digest('hex');
    };
    
    // First ensure test users exist by resetting them
    console.log('Stelle sicher, dass Test-Benutzer existieren...');
    const resetResponse = await fetch('/api/dev/reset-test-users', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!resetResponse.ok) {
      console.warn('Test-User-Reset fehlgeschlagen, versuche trotzdem Login...');
    }
    
    // Hash password client-side before sending to server
    const passwordHash = hashPasswordClient('admin123');
    
    // Try admin@test.de first (from reset-test-users route)
    let response = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        email: 'admin@test.de', 
        password: passwordHash 
      }),
    });
    
    // Fallback to admin@elizon.com (from admin/seed route)
    if (!response.ok) {
      response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email: 'admin@elizon.com', 
          password: passwordHash 
        }),
      });
    }
    
    if (response.ok) {
      console.log('Erfolgreich als Admin-Benutzer angemeldet');
      return true;
    } else {
      const data = await response.json();
      console.error('Fehler beim Anmelden als Admin-Benutzer:', data.error || response.statusText);
      return false;
    }
  } catch (error) {
    console.error('Fehler beim Anmelden als Admin-Benutzer:', error);
    return false;
  }
}