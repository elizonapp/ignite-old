"use client";

import { useState, useEffect, useRef } from "react";
import { MagnifyingGlassIcon, UserIcon, ServerIcon, DocumentTextIcon } from "@heroicons/react/24/outline";
import { adminApiClient } from "@/lib/hooks/admin-api-client";

interface SearchResult {
  id: string;
  type: 'user' | 'service' | 'invoice';
  title: string;
  subtitle: string;
  description: string;
  metadata: any;
}

interface SearchBarProps {
  onSelect?: (result: SearchResult) => void;
  placeholder?: string;
  searchType?: 'all' | 'users' | 'services' | 'invoices';
  adminOnly?: boolean;
  className?: string;
  limit?: number;
}

export default function SearchBar({
  onSelect,
  placeholder = "Benutzer, Dienste, Rechnungen suchen...",
  searchType = 'all',
  adminOnly = false,
  className = "",
  limit = 10
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search
  useEffect(() => {
    const delayedSearch = setTimeout(async () => {
      if (query.length >= 2) {
        setLoading(true);
        try {
          const response = await adminApiClient.search(query, searchType, adminOnly, limit);
          if (response.data) {
            const allResults = [
              ...response.data.users,
              ...response.data.services,
              ...response.data.invoices
            ];
            setResults(allResults);
            setIsOpen(true);
            setSelectedIndex(-1);
          }
        } catch (error) {
          console.error('Search error:', error);
          setResults([]);
        } finally {
          setLoading(false);
        }
      } else {
        setResults([]);
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    }, 300);

    return () => clearTimeout(delayedSearch);
  }, [query, searchType, adminOnly, limit]);

  const handleSelect = (result: SearchResult) => {
    setQuery(result.title);
    setIsOpen(false);
    setSelectedIndex(-1);
    onSelect?.(result);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || results.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => (prev < results.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : results.length - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < results.length) {
          handleSelect(results[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'user':
        return <UserIcon className="w-4 h-4 text-blue-400" />;
      case 'service':
        return <ServerIcon className="w-4 h-4 text-green-400" />;
      case 'invoice':
        return <DocumentTextIcon className="w-4 h-4 text-yellow-400" />;
      default:
        return <MagnifyingGlassIcon className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <div ref={searchRef} className={`relative ${className}`}>
      <div className="relative">
        <MagnifyingGlassIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
        <input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (query.length >= 2 && results.length > 0) {
              setIsOpen(true);
            }
          }}
          className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        {loading && (
          <div className="absolute right-3 top-3">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
          </div>
        )}
      </div>

      {/* Dropdown Results */}
      {isOpen && results.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-xl max-h-96 overflow-y-auto">
          {results.map((result, index) => (
            <div
              key={`${result.type}-${result.id}`}
              onClick={() => handleSelect(result)}
              className={`flex items-start gap-3 p-3 cursor-pointer transition-colors ${
                index === selectedIndex
                  ? 'bg-blue-600/20 border-l-2 border-blue-500'
                  : 'hover:bg-gray-700/50'
              } ${index > 0 ? 'border-t border-gray-700/50' : ''}`}
            >
              <div className="flex-shrink-0 mt-1">
                {getTypeIcon(result.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-100 truncate">
                  {result.title}
                </div>
                <div className="text-xs text-gray-400 truncate">
                  {result.subtitle}
                </div>
                <div className="text-xs text-gray-500 truncate mt-1">
                  {result.description}
                </div>
              </div>
              <div className="flex-shrink-0">
                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                  result.type === 'user'
                    ? 'bg-blue-100 text-blue-800'
                    : result.type === 'service'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {result.type}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* No Results */}
      {isOpen && query.length >= 2 && results.length === 0 && !loading && (
        <div className="absolute z-50 w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-xl p-4">
          <div className="text-center text-gray-400">
            <MagnifyingGlassIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Keine Ergebnisse für &quot;{query}&quot;</p>
          </div>
        </div>
      )}
    </div>
  );
}