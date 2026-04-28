'use client';

import { useState } from 'react';
import { seedDemoData, loginAsDemo, loginAsAdmin } from '@/lib/demo-utils';

export default function DevPanel() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSeedData = async () => {
    setLoading(true);
    setMessage('Seeding default values...');
    const success = await seedDemoData();
    setMessage(success ? 'Default values seeded successfully!' : 'Failed to seed default values');
    setLoading(false);
  };

  const handleResetUsers = async () => {
    setLoading(true);
    setMessage('Resetting test users...');
    try {
      const response = await fetch('/api/dev/reset-test-users', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setMessage(`Test users reset! Created: ${data.users.map((u: any) => u.email).join(', ')}`);
      } else {
        const error = await response.json();
        setMessage(`Failed to reset users: ${error.error}`);
      }
    } catch (error) {
      setMessage('Error resetting users');
      console.error('Error:', error);
    }
    setLoading(false);
  };

  const handleLoginDemo = async () => {
    setLoading(true);
    setMessage('Logging in as demo user...');
    const success = await loginAsDemo();
    if (success) {
      setMessage('Logged in as demo user!');
      // Wait a bit for the cookie to be set, then reload to update navbar
      setTimeout(() => {
        window.location.href = '/cp';
      }, 100);
    } else {
      setMessage('Failed to login as demo user');
      setLoading(false);
    }
  };

  const handleLoginAdmin = async () => {
    setLoading(true);
    setMessage('Logging in as admin...');
    const success = await loginAsAdmin();
    if (success) {
      setMessage('Logged in as admin!');
      // Wait a bit for the cookie to be set, then reload to update navbar
      setTimeout(() => {
        window.location.href = '/cp';
      }, 100);
    } else {
      setMessage('Failed to login as admin');
      setLoading(false);
    }
  };

  // Only show in development
  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 bg-gray-800 border border-gray-600 rounded-lg p-4 shadow-lg z-50 max-w-md">
      <h3 className="text-white font-bold mb-3 text-lg">🔧 Dev Panel</h3>
      <div className="space-y-2">
        <button
          onClick={handleResetUsers}
          disabled={loading}
          className="block w-full bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded text-sm disabled:opacity-50 transition-colors font-medium"
        >
          🔄 Reset Test Users
        </button>
        <button
          onClick={handleSeedData}
          disabled={loading}
          className="block w-full bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded text-sm disabled:opacity-50 transition-colors font-medium"
        >
          📦 Seed Default Values
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleLoginDemo}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded text-sm disabled:opacity-50 transition-colors font-medium"
          >
            👤 Demo
          </button>
          <button
            onClick={handleLoginAdmin}
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded text-sm disabled:opacity-50 transition-colors font-medium"
          >
            👑 Admin
          </button>
        </div>
      </div>
      {message && (
        <div className="mt-3 p-2 bg-gray-700 rounded text-xs text-gray-300 break-words max-h-32 overflow-y-auto">
          {message}
        </div>
      )}
      <div className="mt-3 pt-3 border-t border-gray-600">
        <p className="text-xs text-gray-400 mb-2 font-semibold">Test Accounts:</p>
        <div className="space-y-1 text-xs text-gray-300">
          <div className="bg-gray-700 p-2 rounded">
            <div className="font-medium text-purple-400">admin@test.de</div>
            <div className="text-gray-400">PW: admin123 | €10,000</div>
          </div>
          <div className="bg-gray-700 p-2 rounded">
            <div className="font-medium text-green-400">user1@test.de</div>
            <div className="text-gray-400">PW: test123 | €500</div>
          </div>
          <div className="text-gray-500 text-center py-1">
            user2-5@test.de (test123)
          </div>
        </div>
      </div>
    </div>
  );
}