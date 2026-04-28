'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRightIcon, HomeIcon } from '@heroicons/react/24/outline';

interface BreadcrumbItem {
  name: string;
  href: string;
  current?: boolean;
}

export default function Breadcrumbs() {
  const pathname = usePathname();

  // Generate breadcrumbs from pathname
  const generateBreadcrumbs = (): BreadcrumbItem[] => {
    const segments = pathname.split('/').filter(Boolean);
    const breadcrumbs: BreadcrumbItem[] = [];

    // Start building path from /cp
    let currentPath = '/cp';
    
    segments.forEach((segment, index) => {
      // Skip the first segment (cp) since we start from /cp
      if (index === 0) return;
      
      currentPath += `/${segment}`;

      const name = getBreadcrumbName(segment, currentPath);
      breadcrumbs.push({
        name,
        href: currentPath,
        current: index === segments.length - 1
      });
    });

    return breadcrumbs;
  };

  const getBreadcrumbName = (segment: string, fullPath: string): string => {
    // Map segments to human-readable names
    const segmentMap: { [key: string]: string } = {
      'account': 'Konto',
      'services': 'Services',
      'support': 'Support',
      'invoices': 'Rechnungen',
      'admin': 'Administration',
      'manage': 'Verwalten',
      'create': 'Erstellen',
      'view': 'Anzeigen',
      'edit': 'Bearbeiten',
      'addfund': 'Guthaben aufladen',
      'transactions': 'Transaktionen',
      'upgrade': 'Upgrade',
      'verification': 'Verifizierung',
      'profile': 'Profil',
      'password-reset': 'Passwort zurücksetzen',
      'verify-email': 'E-Mail verifizieren',
      'login': 'Anmelden',
      'signup': 'Registrieren',
      'logout': 'Abmelden'
    };

    // Handle dynamic segments (like IDs)
    if (segment.match(/^[a-f0-9-]{36}$/i) || segment.match(/^\d+$/)) {
      return 'Details';
    }

    return segmentMap[segment] || segment.charAt(0).toUpperCase() + segment.slice(1);
  };

  const breadcrumbs = generateBreadcrumbs();

  return (
    <nav className="flex items-center space-x-2 text-sm">
      <Link 
        href="/cp" 
        className="flex items-center text-gray-400 hover:text-gray-300 transition-colors"
      >
        <HomeIcon className="w-4 h-4 mr-1" />
        Dashboard
      </Link>
      
      {breadcrumbs.map((item, index) => (
        <React.Fragment key={item.href}>
          <ChevronRightIcon className="w-4 h-4 text-gray-500" />
          {item.current ? (
            <span className="text-gray-300 font-medium">{item.name}</span>
          ) : (
            <Link 
              href={item.href}
              className="text-gray-400 hover:text-gray-300 transition-colors"
            >
              {item.name}
            </Link>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
