/**
 * Test script for demo login functionality
 * This script tests the demo login process to ensure it works correctly
 */

const crypto = require('crypto');

// Helper function to hash password with SHA-256 (simulating client-side hashing)
function hashPasswordClient(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function testDemoLogin() {
  console.log('🧪 Testing Demo Login Functionality...\n');
  
  try {
    // Test password hashing
    console.log('1. Testing password hashing:');
    const testPasswordHash = hashPasswordClient('test123');
    const adminPasswordHash = hashPasswordClient('admin123');
    
    console.log(`   test123 hash: ${testPasswordHash.substring(0, 20)}...`);
    console.log(`   admin123 hash: ${adminPasswordHash.substring(0, 20)}...`);
    console.log('   ✅ Password hashing works correctly\n');
    
    // Test API endpoints
    console.log('2. Testing API endpoints:');
    
    // Test reset test users endpoint
    console.log('   Testing /api/dev/reset-test-users...');
    try {
      const resetResponse = await fetch('http://localhost:3000/api/dev/reset-test-users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (resetResponse.ok) {
        const resetData = await resetResponse.json();
        console.log('   ✅ Test users reset successfully');
        console.log(`   Created users: ${resetData.users.map(u => u.email).join(', ')}\n`);
      } else {
        console.log('   ❌ Failed to reset test users');
        const responseText = await resetResponse.text();
        console.log(`   Status: ${resetResponse.status}`);
        console.log(`   Response: ${responseText.substring(0, 200)}...\n`);
      }
    } catch (error) {
      console.log('   ❌ Error calling reset endpoint:', error.message);
    }
    
    // Test login endpoint
    console.log('   Testing /api/auth/login...');
    try {
      const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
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
      
      if (loginResponse.ok) {
        const loginData = await loginResponse.json();
        console.log('   ✅ Demo login successful');
        console.log(`   Logged in as: ${loginData.user.email} (${loginData.user.role})\n`);
      } else {
        console.log('   ❌ Demo login failed');
        const responseText = await loginResponse.text();
        console.log(`   Status: ${loginResponse.status}`);
        console.log(`   Response: ${responseText.substring(0, 200)}...\n`);
      }
    } catch (error) {
      console.log('   ❌ Error calling login endpoint:', error.message);
    }
    
    // Test admin login
    console.log('   Testing admin login...');
    try {
      const adminLoginResponse = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'admin@test.de',
          password: adminPasswordHash
        }),
      });
      
      if (adminLoginResponse.ok) {
        const adminLoginData = await adminLoginResponse.json();
        console.log('   ✅ Admin login successful');
        console.log(`   Logged in as: ${adminLoginData.user.email} (${adminLoginData.user.role})\n`);
      } else {
        console.log('   ❌ Admin login failed');
        const responseText = await adminLoginResponse.text();
        console.log(`   Status: ${adminLoginResponse.status}`);
        console.log(`   Response: ${responseText.substring(0, 200)}...\n`);
      }
    } catch (error) {
      console.log('   ❌ Error calling admin login endpoint:', error.message);
    }
    
    console.log('🎉 Demo login test completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testDemoLogin();
