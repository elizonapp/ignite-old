'use client';

import { useState } from 'react';
import { useCartContext } from './CartProvider';

export default function CartTestButton() {
  const { addItem, cart } = useCartContext();
  const [loading, setLoading] = useState(false);

  const addTestItem = async () => {
    setLoading(true);
    try {
      await addItem({
        productId: 'test-product',
        name: 'Test Artikel',
        type: 'VPS',
        price: 10.00,
        setupFee: 0,
        totalCost: 10.00,
        configuration: { test: true },
        quantity: 1
      });
    } catch (error) {
      console.error('Fehler beim Hinzufügen des Test-Artikels:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 bg-gray-800 rounded-lg">
      <h3 className="text-white font-semibold mb-2">Cart Test</h3>
      <p className="text-gray-300 text-sm mb-3">
        Aktuelle Artikel im Warenkorb: {cart.itemCount}
      </p>
      <button
        onClick={addTestItem}
        disabled={loading}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? 'Hinzufügen...' : 'Test Artikel hinzufügen'}
      </button>
    </div>
  );
}
