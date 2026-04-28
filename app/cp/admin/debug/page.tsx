"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import CPNavbar from "../../components/CPNavbar";
import Footer from "@/app/components/Footer";

export default function AdminDebugPage() {
  const [debugData, setDebugData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetch, setLastFetch] = useState<Date | null>(null);
  const [isRequesting, setIsRequesting] = useState(false);

  const fetchDebugData = useCallback(async () => {
    if (loading || isRequesting) return; // Prevent multiple simultaneous requests
    
    setIsRequesting(true);
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/debug/orders');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setDebugData(data);
      setLastFetch(new Date());
    } catch (err) {
      console.error('Failed to fetch debug data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch debug data');
    } finally {
      setLoading(false);
      setIsRequesting(false);
    }
  }, [loading, isRequesting]);

  const createMissingOrders = useCallback(async () => {
    if (loading || isRequesting) return; // Prevent multiple simultaneous requests
    
    setIsRequesting(true);
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/debug/create-missing-orders', {
        method: 'POST'
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setDebugData(data);
      setLastFetch(new Date());
    } catch (err) {
      console.error('Failed to create missing orders:', err);
      setError(err instanceof Error ? err.message : 'Failed to create missing orders');
    } finally {
      setLoading(false);
      setIsRequesting(false);
    }
  }, [loading, isRequesting]);

  // Memoize calculations to prevent unnecessary re-renders
  const summaryData = useMemo(() => {
    if (!debugData) return null;
    
    return {
      totalOrders: debugData.totalOrders || 0,
      dedicatedOrders: debugData.recentDedicatedOrders?.length || 0,
      dedicatedServices: debugData.dedicatedServices?.length || 0,
      createdOrders: debugData.createdOrders?.length || 0
    };
  }, [debugData]);

  return (
    <div className="bg-gray-900 min-h-screen">
      <CPNavbar />
      <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
        <div className="mx-auto max-w-7xl">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-100 mb-4">
              Admin Debug Panel
            </h1>
            <p className="text-gray-400">Debug dedicated server orders and services</p>
            {lastFetch && (
              <p className="text-gray-500 text-sm mt-2">
                Last updated: {lastFetch.toLocaleTimeString()}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="mb-6 flex gap-4">
            <button
              onClick={fetchDebugData}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-semibold transition-colors"
            >
              {loading ? 'Loading...' : 'Check Orders & Services'}
            </button>
            <button
              onClick={createMissingOrders}
              disabled={loading}
              className="bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-semibold transition-colors"
            >
              {loading ? 'Creating...' : 'Create Missing Orders'}
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mb-6 p-4 bg-red-900/20 border border-red-700/50 rounded-lg">
              <div className="text-red-400 font-medium mb-2">Error</div>
              <p className="text-gray-300">{error}</p>
            </div>
          )}

          {/* Loading Overlay */}
          {loading && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-gray-800 rounded-lg p-6 flex items-center gap-3">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
                <span className="text-gray-100">Loading...</span>
              </div>
            </div>
          )}

          {/* Debug Data Display */}
          {debugData && !loading && (
            <div className="space-y-6">
              {/* Summary */}
              <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-100 mb-4">Summary</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <div className="text-2xl font-bold text-gray-100">{summaryData?.totalOrders || 0}</div>
                    <div className="text-sm text-gray-400">Total Orders</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-blue-400">{summaryData?.dedicatedOrders || 0}</div>
                    <div className="text-sm text-gray-400">Dedicated Orders</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-400">{summaryData?.dedicatedServices || 0}</div>
                    <div className="text-sm text-gray-400">Dedicated Services</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-yellow-400">{summaryData?.createdOrders || 0}</div>
                    <div className="text-sm text-gray-400">Created Orders</div>
                  </div>
                </div>
              </div>

              {/* Order Stats */}
              {debugData.orderStats && debugData.orderStats.length > 0 && (
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-6">
                  <h2 className="text-xl font-semibold text-gray-100 mb-4">Order Status Stats</h2>
                  <div className="space-y-2">
                    {debugData.orderStats.map((stat: any) => (
                      <div key={stat.status} className="flex justify-between items-center">
                        <span className="text-gray-300">{stat.status}</span>
                        <span className="text-gray-100 font-semibold">{stat._count.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Order Types */}
              {debugData.orderTypes && debugData.orderTypes.length > 0 && (
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-6">
                  <h2 className="text-xl font-semibold text-gray-100 mb-4">Order Types</h2>
                  <div className="space-y-2">
                    {debugData.orderTypes.map((type: any) => (
                      <div key={type.orderType} className="flex justify-between items-center">
                        <span className="text-gray-300">{type.orderType}</span>
                        <span className="text-gray-100 font-semibold">{type._count.orderType}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Dedicated Orders */}
              {debugData.recentDedicatedOrders && debugData.recentDedicatedOrders.length > 0 && (
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-6">
                  <h2 className="text-xl font-semibold text-gray-100 mb-4">Recent Dedicated Orders</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-700">
                          <th className="text-left py-2 text-gray-300">Order ID</th>
                          <th className="text-left py-2 text-gray-300">Customer</th>
                          <th className="text-left py-2 text-gray-300">Service</th>
                          <th className="text-left py-2 text-gray-300">Status</th>
                          <th className="text-left py-2 text-gray-300">Amount</th>
                          <th className="text-left py-2 text-gray-300">Created</th>
                        </tr>
                      </thead>
                      <tbody>
                        {debugData.recentDedicatedOrders.map((order: any, index: number) => (
                          <tr key={`order-${order.id}-${index}`} className="border-b border-gray-700/50">
                            <td className="py-2 text-gray-100 font-mono text-sm">{order.id.slice(0, 8)}</td>
                            <td className="py-2 text-gray-100">{order.user?.email}</td>
                            <td className="py-2 text-gray-100">{order.serviceName}</td>
                            <td className="py-2">
                              <span className={`px-2 py-1 rounded text-xs ${
                                order.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                                order.status === 'FULFILLED' ? 'bg-green-100 text-green-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {order.status}
                              </span>
                            </td>
                            <td className="py-2 text-gray-100">€{order.amount}</td>
                            <td className="py-2 text-gray-100 text-sm">{new Date(order.createdAt).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Dedicated Services */}
              {debugData.dedicatedServices && debugData.dedicatedServices.length > 0 && (
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-6">
                  <h2 className="text-xl font-semibold text-gray-100 mb-4">Dedicated Services</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-700">
                          <th className="text-left py-2 text-gray-300">Service ID</th>
                          <th className="text-left py-2 text-gray-300">Customer</th>
                          <th className="text-left py-2 text-gray-300">Service Name</th>
                          <th className="text-left py-2 text-gray-300">Status</th>
                          <th className="text-left py-2 text-gray-300">Order ID</th>
                          <th className="text-left py-2 text-gray-300">Created</th>
                        </tr>
                      </thead>
                      <tbody>
                        {debugData.dedicatedServices.map((service: any, index: number) => (
                          <tr key={`service-${service.id}-${index}`} className="border-b border-gray-700/50">
                            <td className="py-2 text-gray-100 font-mono text-sm">{service.id.slice(0, 8)}</td>
                            <td className="py-2 text-gray-100">{service.user?.email}</td>
                            <td className="py-2 text-gray-100">{service.name}</td>
                            <td className="py-2">
                              <span className={`px-2 py-1 rounded text-xs ${
                                service.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                                service.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {service.status}
                              </span>
                            </td>
                            <td className="py-2 text-gray-100 font-mono text-sm">
                              {service.orderId ? service.orderId.slice(0, 8) : 'None'}
                            </td>
                            <td className="py-2 text-gray-100 text-sm">{new Date(service.createdAt).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Created Orders */}
              {debugData.createdOrders && debugData.createdOrders.length > 0 && (
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-6">
                  <h2 className="text-xl font-semibold text-gray-100 mb-4">Created Orders</h2>
                  <div className="space-y-2">
                    {debugData.createdOrders.map((order: any, index: number) => (
                      <div key={`created-${order.orderId}-${index}`} className="p-3 bg-gray-700/50 rounded">
                        <div className="text-sm text-gray-100">
                          <strong>Order:</strong> {order.orderId.slice(0, 8)} | 
                          <strong> Service:</strong> {order.serviceName} | 
                          <strong> Customer:</strong> {order.customerEmail}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Raw Data */}
              <details className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-6">
                <summary className="text-xl font-semibold text-gray-100 mb-4 cursor-pointer">Raw Debug Data</summary>
                <pre className="text-xs text-gray-300 overflow-auto bg-gray-900/50 p-4 rounded">
                  {JSON.stringify(debugData, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
