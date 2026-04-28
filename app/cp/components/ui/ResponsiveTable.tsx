'use client';

import React, { useState } from 'react';
import { ChevronDownIcon, ChevronRightIcon } from '@heroicons/react/24/outline';

interface ResponsiveTableProps {
  columns: Array<{
    key: string;
    label: string;
    render?: (value: any, row: any) => React.ReactNode;
    mobileLabel?: string;
    priority?: number; // 1 = highest priority for mobile
  }>;
  data: any[];
  className?: string;
}

export default function ResponsiveTable({ columns, data, className = '' }: ResponsiveTableProps) {
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  const toggleRow = (index: number) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedRows(newExpanded);
  };

  // Sort columns by priority for mobile view
  const mobileColumns = [...columns].sort((a, b) => (a.priority || 99) - (b.priority || 99));
  const desktopColumns = columns;

  return (
    <div className={`overflow-hidden ${className}`}>
      {/* Desktop Table */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-700/50">
              {desktopColumns.map((column) => (
                <th
                  key={column.key}
                  className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700/50">
            {data.map((row, index) => (
              <tr key={index} className="hover:bg-gray-700/30 transition-colors duration-200">
                {desktopColumns.map((column) => (
                  <td key={column.key} className="px-6 py-4 whitespace-nowrap">
                    {column.render 
                      ? column.render(row[column.key], row)
                      : <span className="text-gray-300">{row[column.key]}</span>
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="lg:hidden space-y-4">
        {data.map((row, index) => {
          const isExpanded = expandedRows.has(index);
          const primaryColumns = mobileColumns.slice(0, 3); // Show first 3 columns by default
          const secondaryColumns = mobileColumns.slice(3);

          return (
            <div key={index} className="bg-gray-800/50 rounded-lg border border-gray-700/50 overflow-hidden">
              {/* Primary information */}
              <div className="p-4">
                <div className="grid grid-cols-1 gap-3">
                  {primaryColumns.map((column) => (
                    <div key={column.key} className="flex justify-between items-center">
                      <span className="text-sm text-gray-400">
                        {column.mobileLabel || column.label}:
                      </span>
                      <div className="text-sm text-gray-200">
                        {column.render 
                          ? column.render(row[column.key], row)
                          : row[column.key]
                        }
                      </div>
                    </div>
                  ))}
                </div>

                {/* Expand button if there are more columns */}
                {secondaryColumns.length > 0 && (
                  <button
                    onClick={() => toggleRow(index)}
                    className="mt-3 flex items-center gap-2 text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronDownIcon className="w-4 h-4" />
                        Weniger anzeigen
                      </>
                    ) : (
                      <>
                        <ChevronRightIcon className="w-4 h-4" />
                        Mehr anzeigen
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Secondary information (expandable) */}
              {isExpanded && secondaryColumns.length > 0 && (
                <div className="border-t border-gray-700/50 p-4 bg-gray-800/30">
                  <div className="grid grid-cols-1 gap-3">
                    {secondaryColumns.map((column) => (
                      <div key={column.key} className="flex justify-between items-center">
                        <span className="text-sm text-gray-400">
                          {column.mobileLabel || column.label}:
                        </span>
                        <div className="text-sm text-gray-200">
                          {column.render 
                            ? column.render(row[column.key], row)
                            : row[column.key]
                          }
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
