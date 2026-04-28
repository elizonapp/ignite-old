"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import CPLayout from '@/app/cp/components/layout/CPLayout';
import StatCard from '@/app/cp/components/ui/StatCard';
import Card from '@/app/cp/components/ui/Card';
import { useDashboardData } from '@/app/cp/hooks/usePageData';
import { 
  ServerIcon, 
  DocumentTextIcon, 
  ChatBubbleLeftRightIcon,
  ClockIcon,
  CheckCircleIcon,
  CurrencyEuroIcon,
  ArrowPathIcon,
  StopCircleIcon,
  PlayCircleIcon,
  TrashIcon,
  PauseCircleIcon,
  ShieldCheckIcon,
  KeyIcon,
  ShoppingCartIcon,
  ArrowTrendingUpIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation';

// Helper function to get icon and color for activity type
function getActivityIcon(activityType: string) {
  const iconMap: Record<string, { icon: any; color: string }> = {
    INVOICE_CREATED: { icon: DocumentTextIcon, color: 'yellow' },
    INVOICE_PAID: { icon: CurrencyEuroIcon, color: 'green' },
    SERVICE_CREATED: { icon: ServerIcon, color: 'blue' },
    SERVICE_PROVISIONED: { icon: CheckCircleIcon, color: 'green' },
    SERVICE_RESTARTED: { icon: ArrowPathIcon, color: 'blue' },
    SERVICE_STOPPED: { icon: StopCircleIcon, color: 'red' },
    SERVICE_STARTED: { icon: PlayCircleIcon, color: 'green' },
    SERVICE_CANCELLED: { icon: PauseCircleIcon, color: 'orange' },
    SERVICE_DELETED: { icon: TrashIcon, color: 'red' },
    SERVICE_SUSPENDED: { icon: PauseCircleIcon, color: 'orange' },
    SERVICE_REACTIVATED: { icon: CheckCircleIcon, color: 'green' },
    TICKET_CREATED: { icon: ChatBubbleLeftRightIcon, color: 'blue' },
    TICKET_REPLIED: { icon: ChatBubbleLeftRightIcon, color: 'green' },
    TICKET_CLOSED: { icon: CheckCircleIcon, color: 'gray' },
    TRANSACTION_COMPLETED: { icon: CurrencyEuroIcon, color: 'green' },
    ACCOUNT_VERIFIED: { icon: ShieldCheckIcon, color: 'green' },
    ACCOUNT_UPGRADED: { icon: ArrowTrendingUpIcon, color: 'purple' },
    PASSWORD_CHANGED: { icon: KeyIcon, color: 'blue' },
    ORDER_PLACED: { icon: ShoppingCartIcon, color: 'blue' },
    ORDER_COMPLETED: { icon: CheckCircleIcon, color: 'green' },
  };
  return iconMap[activityType] || { icon: CheckCircleIcon, color: 'gray' };
}

// Helper function to get color classes
function getColorClasses(color: string) {
  const colorMap: Record<string, { bg: string; icon: string }> = {
    green: { bg: 'bg-green-500/20', icon: 'text-green-400' },
    blue: { bg: 'bg-blue-500/20', icon: 'text-blue-400' },
    yellow: { bg: 'bg-yellow-500/20', icon: 'text-yellow-400' },
    red: { bg: 'bg-red-500/20', icon: 'text-red-400' },
    orange: { bg: 'bg-orange-500/20', icon: 'text-orange-400' },
    purple: { bg: 'bg-purple-500/20', icon: 'text-purple-400' },
    gray: { bg: 'bg-gray-500/20', icon: 'text-gray-400' },
  };
  return colorMap[color] || colorMap.gray;
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const [showVerifiedMessage, setShowVerifiedMessage] = useState(false);
  const { data, loading, errors } = useDashboardData();

  const stats = (data as any)?.stats?.statistics;
  const activities = (data as any)?.activities?.activities || [];
  const notifications = (data as any)?.notifications;

  const sidebarItems = GeneralNavigation();
  const quickActions = GeneralQuickActions();

  useEffect(() => {
    if (searchParams.get('verified') === 'true') {
      setShowVerifiedMessage(true);
      // Auto-hide after 10 seconds
      const timer = setTimeout(() => setShowVerifiedMessage(false), 10000);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  return (
    <CPLayout
      title="Dashboard"
      description="Übersicht über Ihre Services, Rechnungen und aktuelle Aktivitäten"
      sidebarItems={sidebarItems}
      quickActions={quickActions}
    >
      <div className="space-y-8">
        {/* Email Verification Success Message */}
        {showVerifiedMessage && (
          <div className="bg-green-900/20 border border-green-700/50 rounded-2xl p-6 relative">
            <button
              onClick={() => setShowVerifiedMessage(false)}
              className="absolute top-4 right-4 text-green-400 hover:text-green-300 transition-colors"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">
                <div className="h-12 w-12 rounded-full bg-green-500/20 flex items-center justify-center">
                  <CheckCircleIcon className="h-6 w-6 text-green-400" />
                </div>
              </div>
              <div>
                <h3 className="text-green-400 font-semibold text-lg mb-2">
                  🎉 Willkommen! Ihr Konto wurde erfolgreich aktiviert!
                </h3>
                <p className="text-green-300 text-sm mb-3">
                  Ihre E-Mail-Adresse wurde verifiziert und Sie wurden automatisch eingeloggt. 
                  Sie können jetzt alle Funktionen Ihres Kontos nutzen.
                </p>
                <div className="flex flex-wrap gap-3 mt-4">
                  <a
                    href="/checkout"
                    className="inline-flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    <ShoppingCartIcon className="h-4 w-4 mr-2" />
                    Ersten Service bestellen
                  </a>
                  <a
                    href="/cp/account"
                    className="inline-flex items-center px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 text-sm font-medium rounded-lg transition-colors"
                  >
                    Konto einrichten
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Error Display */}
        {errors.any && (
          <div className="bg-red-900/20 border border-red-700/50 rounded-2xl p-6">
            <h3 className="text-red-400 font-semibold mb-2">Fehler beim Laden der Daten</h3>
            {errors.messages.map((error, index) => (
              <p key={index} className="text-red-300 text-sm">{error}</p>
            ))}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <StatCard
            title="Aktive Services"
            value={loading.any ? '...' : (stats?.activeServices || 0)}
            subtitle="Ihre laufenden Services"
            icon={ServerIcon}
            color="green"
            loading={loading.any}
            error={!!errors.any}
          />
          
          <StatCard
            title="Ausstehende Rechnungen"
            value={loading.any ? '...' : (stats?.pendingInvoices || 0)}
            subtitle="Offene Zahlungen"
            icon={DocumentTextIcon}
            color="yellow"
            loading={loading.any}
            error={!!errors.any}
          />
          
          <StatCard
            title="Support-Tickets"
            value={loading.any ? '...' : (stats?.pendingTickets || 0)}
            subtitle="Offene Anfragen"
            icon={ChatBubbleLeftRightIcon}
            color="blue"
            loading={loading.any}
            error={!!errors.any}
          />
        </div>

        {/* Recent Activity */}
        <Card>
          <div className="flex items-center gap-3 mb-6">
            <ClockIcon className="w-6 h-6 text-indigo-400" />
            <h3 className="text-xl font-semibold text-gray-100">Letzte Aktivitäten</h3>
          </div>
          
          {loading.any ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center gap-4">
                  <div className="w-10 h-10 bg-gray-700 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-700 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-700 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length > 0 ? (
            <div className="space-y-4">
              {activities.map((activity: any) => {
                const { icon: Icon, color } = getActivityIcon(activity.activityType);
                const colors = getColorClasses(color);
                
                return (
                  <div key={activity.id} className="flex items-center gap-4 p-4 bg-gray-800/30 rounded-lg hover:bg-gray-800/50 transition-colors">
                    <div className={`w-10 h-10 ${colors.bg} rounded-full flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-6 h-6 ${colors.icon}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-gray-200 font-medium">{activity.title}</p>
                      {activity.description && (
                        <p className="text-sm text-gray-400 truncate">{activity.description}</p>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 whitespace-nowrap">{activity.timeAgo}</div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <ClockIcon className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400">Noch keine Aktivitäten vorhanden</p>
              <p className="text-sm text-gray-500 mt-1">Ihre letzten Aktivitäten werden hier angezeigt</p>
            </div>
          )}
        </Card>
      </div>
    </CPLayout>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <CPLayout
        title="Dashboard"
        description="Lädt..."
        sidebarItems={GeneralNavigation()}
        quickActions={GeneralQuickActions()}
      >
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin h-12 w-12 border-4 border-indigo-600 border-t-transparent rounded-full"></div>
        </div>
      </CPLayout>
    }>
      <DashboardContent />
    </Suspense>
  );
}