'use client';

import React, { useState, useEffect } from 'react';
import { useUser } from '@/lib/hooks';
import { 
  HomeIcon,
  ServerIcon,
  DocumentTextIcon,
  ChatBubbleLeftRightIcon,
  UserIcon,
  CogIcon,
  CreditCardIcon,
  ShieldCheckIcon,
  ChartBarIcon,
  PlusIcon,
  ArrowLeftStartOnRectangleIcon
} from '@heroicons/react/24/outline';
import QuickSelect from './navigation/QuickSelect';
import DepthDropdown from './navigation/DepthDropdown';
import Link from 'next/link';
import Image from 'next/image';

export default function EnhancedNavbar() {
  const { user } = useUser();

  const quickSelectItems = [
    // Dashboard
    {
      id: 'dashboard',
      name: 'Dashboard',
      href: '/cp',
      icon: HomeIcon,
      category: 'Übersicht',
      description: 'Übersicht über alle wichtigen Informationen'
    },
    
    // Services
    {
      id: 'services-overview',
      name: 'Services',
      href: '/cp/services',
      icon: ServerIcon,
      category: 'Services',
      description: 'Alle Services verwalten'
    },
    {
      id: 'services-new',
      name: 'Service bestellen',
      href: '/cp/services/new',
      icon: PlusIcon,
      category: 'Services',
      description: 'Neuen Service bestellen'
    },
    
    // Account
    {
      id: 'account-overview',
      name: 'Konto',
      href: '/cp/account',
      icon: UserIcon,
      category: 'Konto',
      description: 'Kontoinformationen verwalten'
    },
    {
      id: 'account-addfund',
      name: 'Guthaben aufladen',
      href: '/cp/account/addfund',
      icon: CreditCardIcon,
      category: 'Konto',
      description: 'Guthaben für Ihr Konto aufladen'
    },
    {
      id: 'account-transactions',
      name: 'Transaktionen',
      href: '/cp/account/transactions',
      icon: DocumentTextIcon,
      category: 'Konto',
      description: 'Transaktionsverlauf anzeigen'
    },
    
    // Support
    {
      id: 'support-overview',
      name: 'Support',
      href: '/cp/support',
      icon: ChatBubbleLeftRightIcon,
      category: 'Support',
      description: 'Support-Tickets verwalten'
    },
    {
      id: 'support-create',
      name: 'Ticket erstellen',
      href: '/cp/support/create',
      icon: PlusIcon,
      category: 'Support',
      description: 'Neues Support-Ticket erstellen'
    },
    
    // Invoices
    {
      id: 'invoices',
      name: 'Rechnungen',
      href: '/cp/invoices',
      icon: DocumentTextIcon,
      category: 'Rechnungen',
      description: 'Rechnungen und Zahlungen'
    },
    
  ];

  // Add admin items if user is admin
  if (user?.role === 'ADMIN') {
    quickSelectItems.push(
      {
        id: 'admin-dashboard',
        name: 'Admin Dashboard',
        href: '/cp/admin/dashboard',
        icon: ShieldCheckIcon,
        category: 'Administration',
        description: 'Administrationsbereich'
      },
    );
  }

  const depthDropdownItems = [
    {
      name: 'Services',
      icon: ServerIcon,
      items: [
        {
          name: 'Übersicht',
          href: '/cp/services',
          description: 'Alle Services anzeigen'
        },
        {
          name: 'Service bestellen',
          href: '/cp/services/new',
          description: 'Neuen Service bestellen'
        },
        {
          name: 'VPS Services',
          href: '/cp/services?type=VPS',
          description: 'VPS Services verwalten'
        },
        {
          name: 'Dedicated Server',
          href: '/cp/services?type=DEDICATED',
          description: 'Dedicated Server verwalten'
        }
      ]
    },
    {
      name: 'Konto',
      icon: UserIcon,
      items: [
        {
          name: 'Profil',
          href: '/cp/account',
          description: 'Kontoinformationen'
        },
        {
          name: 'Profil bearbeiten',
          href: '/cp/account/edit',
          description: 'Persönliche Daten ändern'
        },
        {
          name: 'Guthaben aufladen',
          href: '/cp/account/addfund',
          description: 'Guthaben hinzufügen'
        },
        {
          name: 'Transaktionen',
          href: '/cp/account/transactions',
          description: 'Zahlungshistorie'
        },
        {
          name: 'Passwort ändern',
          href: '/cp/account/password-reset',
          description: 'Sicherheitseinstellungen'
        }
      ]
    },
    {
      name: 'Support',
      icon: ChatBubbleLeftRightIcon,
      items: [
        {
          name: 'Tickets',
          href: '/cp/support',
          description: 'Alle Support-Tickets'
        },
        {
          name: 'Ticket erstellen',
          href: '/cp/support/create',
          description: 'Neues Ticket erstellen'
        },
        {
          name: 'FAQ',
          href: '/cp/support/faq',
          description: 'Häufige Fragen'
        },
        {
          name: 'Schaden melden',
          href: '/cp/support/insurance',
          description: 'Wir helfen bei Ausfällen.'
        }
      ]
    }
  ];

  return (
    <div className="bg-gray-800/50 backdrop-blur-lg border-b border-gray-700/50 sticky top-0 z-40">
      <div className="max-w-auto mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 max-w-7xl mx-auto">
          {/* Logo */}
          <div className="flex items-center gap-4 mr-6">
            <Link href="/" className="m">
              <span className="sr-only">elizon</span>
              <Image
            alt="Elizon Logo"
            height={32}
            width={32}
            src="/logo.svg"
            className="h-8 w-auto"
            priority
              />
            </Link>
          </div>

          {/* Quick Select */}
          <div className="flex items-center gap-4">
            <div className="min-w-[300px] max-w-md flex-1">
            <QuickSelect 
              items={quickSelectItems}
              placeholder="Schnellnavigation..."
            />
            </div>

          {/* Depth Dropdowns */}
            {depthDropdownItems.map((dropdown, index) => (
              <DepthDropdown
                key={index}
                title={dropdown.name}
                icon={dropdown.icon}
                items={dropdown.items}
                className="min-w-[180px] max-w-xs"
              />
            ))}
          </div>

          {/* User Menu */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-gray-300">
              <UserIcon className="w-5 h-5" />
              <span className="text-sm">{user?.firstName + ' ' + user?.lastName || 'Benutzer'}</span>
            </div>

            {/* Admin Button */}
            {user?.role === 'ADMIN' && (
              <Link 
                href="/cp/admin/dashboard" 
                className="flex items-center gap-2 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm transition-colors"
              >
                <ShieldCheckIcon className="w-5 h-5" />
                Admin
              </Link>
            )}

          {/* Logout */}
            <div className="flex items-center gap-2 text-gray-300">
              <Link href="/cp/logout" className="flex items-center gap-2 text-gray-300 text-sm hover:text-white transition-colors">
                <ArrowLeftStartOnRectangleIcon className="w-5 h-5" />
                Abmelden
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
