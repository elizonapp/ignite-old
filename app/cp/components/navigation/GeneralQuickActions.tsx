import React from 'react';
import { usePathname } from 'next/navigation';
import { 
  PlusIcon,
  CurrencyEuroIcon,
  ChatBubbleLeftRightIcon,
  DocumentTextIcon,
  CreditCardIcon
} from '@heroicons/react/24/outline';

interface QuickAction {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

export default function GeneralQuickActions() {
  const pathname = usePathname();

  // Allgemeine Quick Actions, die auf allen Seiten verfügbar sind
  const commonActions: QuickAction[] = [
    {
      name: 'Service bestellen',
      href: '/cp/services/new',
      icon: PlusIcon,
      color: 'text-green-400'
    },
    {
      name: 'Guthaben aufladen',
      href: '/cp/account/addfund',
      icon: CurrencyEuroIcon,
      color: 'text-green-400'
    },
    {
      name: 'Support-Ticket erstellen',
      href: '/cp/support/create',
      icon: ChatBubbleLeftRightIcon,
      color: 'text-purple-400'
    },
    {
      name: 'Rechnungen anzeigen',
      href: '/cp/invoices',
      icon: DocumentTextIcon,
      color: 'text-blue-400'
    },
    {
      name: 'Transaktionen anzeigen',
      href: '/cp/account/transactions',
      icon: CreditCardIcon,
      color: 'text-blue-400'
    }
  ];

  // Kontextuelle Quick Actions basierend auf der aktuellen Seite
  const contextualActions: QuickAction[] = [];

  if (pathname.startsWith('/cp/services')) {
    contextualActions.push({
      name: 'Neuen Service bestellen',
      href: '/cp/services/new',
      icon: PlusIcon,
      color: 'text-green-400'
    });
  }

  if (pathname.startsWith('/cp/invoices')) {
    contextualActions.push({
      name: 'Guthaben aufladen',
      href: '/cp/account/addfund',
      icon: CurrencyEuroIcon,
      color: 'text-green-400'
    });
  }

  // Kombiniere kontextuelle und allgemeine Aktionen, entferne Duplikate
  const allActions = [...contextualActions, ...commonActions];
  const uniqueActions = allActions.filter((action, index, self) => 
    index === self.findIndex(a => a.href === action.href)
  );

  // Zeige maximal 3 Aktionen
  return uniqueActions.slice(0, 3);
}
