'use client';

import React, { useState } from 'react';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';

interface ResponsiveLayoutProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  mobileMenuOpen: boolean;
  onMobileMenuToggle: () => void;
}

export default function ResponsiveLayout({
  children,
  sidebar,
  mobileMenuOpen,
  onMobileMenuToggle
}: ResponsiveLayoutProps) {
  return (
    <div className="min-h-screen bg-gray-900">
      {/* Mobile sidebar overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div 
            className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm"
            onClick={onMobileMenuToggle}
          />
          <div className="fixed inset-y-0 left-0 z-50 w-64 bg-gray-800 border-r border-gray-700">
            <div className="flex items-center justify-between p-4 border-b border-gray-700">
              <h2 className="text-lg font-semibold text-white">Navigation</h2>
              <button
                onClick={onMobileMenuToggle}
                className="text-gray-400 hover:text-white"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>
            <div className="p-4">
              {sidebar}
            </div>
          </div>
        </div>
      )}

      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-4 left-4 z-30">
        <button
          onClick={onMobileMenuToggle}
          className="p-2 bg-gray-800 rounded-lg text-gray-400 hover:text-white border border-gray-700"
        >
          <Bars3Icon className="w-6 h-6" />
        </button>
      </div>

      {/* Main content */}
      <div className="lg:ml-0">
        {children}
      </div>
    </div>
  );
}
