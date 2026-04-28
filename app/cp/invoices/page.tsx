'use client';

import React from 'react';
import CPLayout from '@/app/cp/components/layout/CPLayout';
import DataTable from '@/app/cp/components/ui/DataTable';
import StatCard from '@/app/cp/components/ui/StatCard';
import StatusIndicator from '@/app/cp/components/ui/StatusIndicator';
import Button from '@/app/cp/components/ui/Button';
import { LoadingState, ErrorState, EmptyState } from '@/app/cp/components/ui/LoadingStates';
import { useState, useEffect, useCallback } from 'react';
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation';
import { 
  DocumentTextIcon,
  CurrencyEuroIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  EyeIcon,
  ArrowDownTrayIcon,
  TicketIcon,
  CreditCardIcon
} from '@heroicons/react/24/outline';
import Link from 'next/link';

interface Invoice {
  id: string;
  invoiceNumber: string;
  amount: number;
  status: string;
  dueDate: string;
  createdAt: string;
}

export default function InvoicesPage() {
  const [invoicesData, setInvoicesData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/invoices', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch invoices');
      const data = await response.json();
      setInvoicesData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch invoices');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const refetch = useCallback(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const invoices: Invoice[] = invoicesData?.invoices || [];

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  // Calculate stats
  const totalInvoices = invoices.length;
  const pendingInvoices = invoices.filter(inv => inv.status === 'PENDING').length;
  const overdueInvoices = invoices.filter(inv => {
    if (inv.status !== 'PENDING') return false;
    const dueDate = new Date(inv.dueDate);
    return dueDate < new Date();
  }).length;
  const totalAmount = invoices.reduce((sum, inv) => sum + inv.amount, 0);

  const columns = [
    {
      key: 'invoiceNumber',
      label: 'Rechnungsnummer',
      sortable: true,
      render: (value: string, row: any) => (
        <div className="flex items-center gap-3">
          <DocumentTextIcon className="w-5 h-5 text-gray-400" />
          <span className="font-medium text-gray-200">{value}</span>
        </div>
      )
    },
    {
      key: 'amount',
      label: 'Betrag',
      sortable: true,
      render: (value: number) => (
        <span className="text-gray-200 font-semibold">{formatCurrency(value)}</span>
      )
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (value: string) => <StatusIndicator status={value} />
    },
    {
      key: 'dueDate',
      label: 'Fälligkeitsdatum',
      sortable: true,
      render: (value: string, row: any) => {
        const isOverdue = new Date(value) < new Date() && row.status === 'PENDING';
        return (
          <div className="flex items-center gap-2">
            <span className={`text-gray-300 ${isOverdue ? 'text-red-400' : ''}`}>
              {formatDate(value)}
            </span>
            {isOverdue && (
              <ExclamationTriangleIcon className="w-4 h-4 text-red-400" />
            )}
          </div>
        );
      }
    },
    {
      key: 'createdAt',
      label: 'Erstellt',
      sortable: true,
      render: (value: string) => (
        <span className="text-gray-300">{formatDate(value)}</span>
      )
    },
    {
      key: 'actions',
      label: 'Aktionen',
      render: (value: any, row: any) => (
        <div className="flex items-center gap-2">
          <Link href={`/cp/invoices/view/${row.id}`}>
            <Button variant="ghost" size="sm" icon={EyeIcon}>
              Anzeigen
            </Button>
          </Link>
          {row.status === 'PENDING' && (
            <Button variant="outline" size="sm" icon={ArrowDownTrayIcon}>
              PDF
            </Button>
          )}
        </div>
      )
    }
  ];

  const sidebarItems = GeneralNavigation();
  const quickActions = GeneralQuickActions();

  return (
    <CPLayout
      title="Rechnungen"
      description="Verwalten Sie Ihre Rechnungen und Zahlungen"
      sidebarItems={sidebarItems}
      quickActions={quickActions}
    >
      <div className="space-y-8">
        {/* Error Display */}
        {error && (
          <div className="bg-red-900/20 border border-red-700/50 rounded-2xl p-6">
            <h3 className="text-red-400 font-semibold mb-2">Fehler beim Laden der Daten</h3>
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {/* Invoice Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Gesamt Rechnungen"
            value={loading ? '...' : totalInvoices}
            subtitle="Alle Rechnungen"
            icon={DocumentTextIcon}
            color="blue"
            loading={loading}
            error={!!error}
          />
          
          <StatCard
            title="Ausstehend"
            value={loading ? '...' : pendingInvoices}
            subtitle="Offene Rechnungen"
            icon={ClockIcon}
            color="yellow"
            loading={loading}
            error={!!error}
          />
          
          <StatCard
            title="Überfällig"
            value={loading ? '...' : overdueInvoices}
            subtitle="Fällige Rechnungen"
            icon={ExclamationTriangleIcon}
            color="red"
            loading={loading}
            error={!!error}
          />
        </div>

        {/* Invoices Table */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-gray-100">Alle Rechnungen</h3>
          </div>

          {loading ? (
            <LoadingState message="Rechnungen werden geladen..." />
          ) : error ? (
            <ErrorState 
              error={error} 
              onRetry={refetch}
            />
          ) : invoices.length === 0 ? (
            <EmptyState
              title="Keine Rechnungen gefunden"
              description="Sie haben noch keine Rechnungen. Diese werden automatisch erstellt, wenn Sie Services bestellen."
              icon={
                <DocumentTextIcon className="w-12 h-12 mx-auto text-gray-400" />
              }
              action={{
                label: 'Service bestellen',
                href: '/cp/services/new'
              }}
            />
          ) : (
            <DataTable
              columns={columns}
              data={invoices}
              loading={loading}
              emptyMessage="Keine Rechnungen verfügbar"
            />
          )}
        </div>

        {/* Overdue Invoices Alert */}
        {overdueInvoices > 0 && (
          <div className="bg-red-900/20 border border-red-700/50 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <ExclamationTriangleIcon className="w-6 h-6 text-red-400" />
              <h3 className="text-red-400 font-semibold">Überfällige Rechnungen</h3>
            </div>
            <p className="text-red-300 text-sm mb-4">
              Sie haben {overdueInvoices} überfällige Rechnung{overdueInvoices > 1 ? 'en' : ''}. 
              Bitte begleichen Sie diese zeitnah, um Serviceunterbrechungen zu vermeiden.
            </p>
            <Link href="/cp/account/addfund">
              <Button variant="danger" icon={CurrencyEuroIcon}>
                Jetzt bezahlen
              </Button>
            </Link>
          </div>
        )}
      </div>
    </CPLayout>
  );
}