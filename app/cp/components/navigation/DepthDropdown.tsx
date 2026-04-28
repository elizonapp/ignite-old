'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';

interface DepthDropdownItem {
  name: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  description?: string;
}

interface DepthDropdownProps {
  title: string;
  items: DepthDropdownItem[];
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
}

export default function DepthDropdown({ 
  title, 
  items, 
  icon: Icon,
  className = '' 
}: DepthDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-700/30 transition-all duration-200 border border-transparent hover:border-gray-600/30 w-full"
      >
        {Icon && <Icon className="w-5 h-5 text-indigo-400" />}
        <span className="text-gray-300 hover:text-gray-100 transition-colors flex-1 text-left">
          {title}
        </span>
        <ChevronDownIcon 
          className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`} 
        />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-gray-800/95 backdrop-blur-lg border border-gray-700/50 rounded-xl shadow-2xl z-50 overflow-hidden">
          <div className="p-2">
            {items.map((item, index) => (
              <a
                key={index}
                href={item.href}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-700/50 transition-colors duration-200 group"
                onClick={() => setIsOpen(false)}
              >
                {item.icon && (
                  <item.icon className="w-4 h-4 text-gray-400 group-hover:text-indigo-400 transition-colors" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-300 group-hover:text-white transition-colors font-medium">
                      {item.name}
                    </span>
                    {item.badge && (
                      <span className="px-2 py-1 text-xs bg-indigo-500/30 text-indigo-200 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  {item.description && (
                    <p className="text-xs text-gray-400 mt-1">{item.description}</p>
                  )}
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
