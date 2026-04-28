/**
 * Client-side Crypto Utilities
 * Hashes passwords before sending to server for enhanced privacy
 */

/**
 * Hash password client-side using SHA-256
 * This ensures the server never sees the plaintext password
 */
export async function hashPasswordClient(password: string): Promise<string> {
  // Convert password to UTF-8 bytes
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  
  // Hash with SHA-256
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  
  // Convert to hex string
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  
  return hashHex;
}

/**
 * Verify that crypto.subtle is available
 */
export function isCryptoAvailable(): boolean {
  return typeof window !== 'undefined' && 
         window.crypto && 
         window.crypto.subtle !== undefined;
}

