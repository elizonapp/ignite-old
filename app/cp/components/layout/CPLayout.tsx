'use client';

import React, { ReactNode } from 'react';
import CPNavbar from '../CPNavbar';
import Footer from '../../../components/Footer';
import Breadcrumbs from './Breadcrumbs';
import Sidebar from './Sidebar';
import { SupportBox } from '../navigation';
import { usePathname } from 'next/navigation';

interface CPLayoutProps {
  children: ReactNode;
  title: string;
  description?: string;
  showSidebar?: boolean;
  sidebarItems?: Array<{
    name: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    active?: boolean;
  }>;
  quickActions?: Array<{
    name: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    color?: string;
  }>;
}

export default function CPLayout({
  children,
  title,
  description,
  showSidebar = true,
  sidebarItems = [],
  quickActions = []
}: CPLayoutProps) {
  const pathname = usePathname();

  return (
    <div className="bg-gray-900 min-h-screen">
      <CPNavbar />
      
      {/* Main Content Area */}
      <div className="pt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Breadcrumbs */}
          <div className="mb-6">
            <Breadcrumbs />
          </div>

          {/* Page Header */}
          <div className="mb-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-1 h-12 bg-gradient-to-b from-indigo-400 to-purple-500 rounded-full"></div>
              <div>
                <h1 className="text-4xl font-bold text-gray-100">{title}</h1>
                {description && (
                  <p className="text-gray-300 text-lg mt-2">{description}</p>
                )}
              </div>
            </div>
          </div>

          {/* Content Layout */}
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main Content - 2/3 width */}
            <div className="w-full lg:w-2/3 lg:pr-4">
              <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl border border-gray-700/50 shadow-2xl p-8">
                {children}
              </div>
            </div>

            {/* Sidebar - 1/3 width */}
            {showSidebar && (
              <div className="w-full lg:w-1/3">
                <div className="space-y-6">
                  {/* Navigation Sidebar */}
                  {sidebarItems.length > 0 && (
                    <Sidebar items={sidebarItems} />
                  )}

                  {/* Quick Actions */}
                  {quickActions.length > 0 && (
                    <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl border border-gray-700/50 shadow-2xl p-6">
                      <h3 className="text-xl font-bold text-gray-100 mb-6 flex items-center gap-3">
                        <div className="w-1 h-6 bg-gradient-to-b from-indigo-400 to-purple-500 rounded-full"></div>
                        Schnellaktionen
                      </h3>
                      <div className="space-y-2">
                        {quickActions.map((action, index) => (
                          <a
                            key={index}
                            href={action.href}
                            className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-700/30 transition-all duration-200 border border-transparent hover:border-gray-600/30 group"
                          >
                            <action.icon className={`w-5 h-5 transition-colors ${action.color || 'text-indigo-400'} group-hover:scale-110`} />
                            <span className="text-gray-300 hover:text-gray-100 transition-colors font-medium">
                              {action.name}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Help Section */}
                  <SupportBox />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
