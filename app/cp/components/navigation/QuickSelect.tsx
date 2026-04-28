'use client';

import React, { useState, useEffect, useRef } from 'react';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';

interface QuickSelectItem {
  id: string;
  name: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
  category?: string;
  description?: string;
}

interface QuickSelectProps {
  items: QuickSelectItem[];
  placeholder?: string;
  className?: string;
}

export default function QuickSelect({ 
  items, 
  placeholder = "Schnellnavigation...",
  className = '' 
}: QuickSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
        setSelectedIndex(-1);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < filteredItems.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : filteredItems.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && filteredItems[selectedIndex]) {
          window.location.href = filteredItems[selectedIndex].href;
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSearchTerm('');
        setSelectedIndex(-1);
        break;
    }
  };

  return (
    <div ref={dropdownRef} className={`relative ${className} w-full`}>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
            setSelectedIndex(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          className="block w-full pl-10 pr-3 py-2 border border-gray-600/50 rounded-lg bg-gray-800/50 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          placeholder={placeholder}
        />
      </div>

      {isOpen && filteredItems.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800/95 backdrop-blur-lg border border-gray-700/50 rounded-xl shadow-2xl z-50 max-h-96 overflow-y-auto">
          <div className="p-2">
            {filteredItems.map((item, index) => (
              <a
                key={item.id}
                href={item.href}
                className={`flex items-center gap-3 p-3 rounded-lg transition-colors duration-200 group ${
                  index === selectedIndex 
                    ? 'bg-indigo-500/20 text-indigo-300' 
                    : 'hover:bg-gray-700/50 text-gray-300 hover:text-white'
                }`}
                onClick={() => {
                  setIsOpen(false);
                  setSearchTerm('');
                  setSelectedIndex(-1);
                }}
              >
                {item.icon && (
                  <item.icon className="w-5 h-5 text-gray-400 group-hover:text-indigo-400 transition-colors flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium truncate">{item.name}</span>
                  </div>
                  {item.description && (
                    <p className="text-xs text-gray-400 mt-1 truncate">{item.description}</p>
                  )}
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {isOpen && searchTerm && filteredItems.length === 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800/95 backdrop-blur-lg border border-gray-700/50 rounded-xl shadow-2xl z-50">
          <div className="p-4 text-center text-gray-400">
            Keine Ergebnisse für &quot;{searchTerm}&quot; gefunden
          </div>
        </div>
      )}
    </div>
  );
}
