import React from 'react';
import { usePathname } from 'next/navigation';
import { 
  ServerIcon,
  DocumentTextIcon,
  ChatBubbleLeftRightIcon,
  UserIcon,
  CreditCardIcon,
  MapPinIcon,
  CogIcon,
  GlobeAltIcon
} from '@heroicons/react/24/outline';

interface NavigationItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export default function GeneralNavigation() {
  const pathname = usePathname();

  const navigationItems: NavigationItem[] = [
    {
      name: 'Services',
      href: '/cp/services',
      icon: ServerIcon
    },
    {
      name: 'Rechnungen',
      href: '/cp/invoices',
      icon: DocumentTextIcon
    },
    {
      name: 'Support',
      href: '/cp/support',
      icon: ChatBubbleLeftRightIcon
    },
    {
      name: 'IPv4 Management',
      href: '/cp/ip',
      icon: GlobeAltIcon
    },
    {
      name: 'Kontoübersicht',
      href: '/cp/account',
      icon: CogIcon
    }
  ];

  return navigationItems.map(item => ({
    ...item,
    active: pathname === item.href || pathname.startsWith(item.href + '/')
  }));
}
