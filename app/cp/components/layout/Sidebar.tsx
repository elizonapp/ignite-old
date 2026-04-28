'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface SidebarItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  active?: boolean;
  badge?: string | number;
}

interface SidebarProps {
  items: SidebarItem[];
  title?: string;
}

export default function Sidebar({ items, title = "Navigation" }: SidebarProps) {
  const pathname = usePathname();

  return (
    <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl border border-gray-700/50 shadow-2xl p-6">
      <h3 className="text-xl font-bold text-gray-100 mb-6 flex items-center gap-3">
        <div className="w-1 h-6 bg-gradient-to-b from-indigo-400 to-purple-500 rounded-full"></div>
        {title}
      </h3>
      
      <nav className="space-y-1">
        {items.map((item, index) => {
          const isActive = pathname === item.href || item.active;
          
          return (
            <Link
              key={index}
              href={item.href}
              className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-200 group relative ${
                isActive
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                  : 'text-gray-300 hover:text-gray-100 hover:bg-gray-700/30 border border-transparent hover:border-gray-600/30'
              }`}
            >
              <item.icon 
                className={`w-5 h-5 transition-all duration-200 ${
                  isActive 
                    ? 'text-indigo-400' 
                    : 'text-gray-400 group-hover:text-gray-300 group-hover:scale-110'
                }`} 
              />
              <span className="flex-1 font-medium">{item.name}</span>
              
              {item.badge && (
                <span className={`px-2 py-1 text-xs rounded-full font-semibold transition-colors ${
                  isActive 
                    ? 'bg-indigo-500/30 text-indigo-200' 
                    : 'bg-gray-600/50 text-gray-300'
                }`}>
                  {item.badge}
                </span>
              )}
              
              {isActive && (
                <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-1 h-6 bg-indigo-400 rounded-r-full"></div>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
