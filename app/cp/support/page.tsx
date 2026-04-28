"use client";
import CPLayout from "@/app/cp/components/layout/CPLayout";
import TableList from "../components/TableList";
import { LoadingState, ErrorState, EmptyState } from "../components/LoadingStates";
import { useApi } from "@/lib/hooks";
import { apiClient, Ticket } from "@/lib/api-client";
import { 
  ChatBubbleLeftRightIcon,
  PlusIcon
} from '@heroicons/react/24/outline';
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation';
import React from "react";

const headerRow = {
    fields: [
        { label: "Ticket Nummer", value: "", type: "info" },
        { label: "Betreff", value: "", type: "info" },
        { label: "Priorität", value: "", type: "info" },
        { label: "Status", value: "", type: "info" },
        { label: "Erstellt", value: "", type: "info" },
        { label: "Aktionen", value: "", type: "info" }
    ]
};

function SupportTable() {
    const { 
        data: ticketsData, 
        loading, 
        error, 
        refetch
    } = useApi<{ tickets: Ticket[] }>(
        () => apiClient.getTickets()
    );

    let tableItems = [headerRow];
    if (ticketsData?.tickets && ticketsData.tickets.length > 0) {
        tableItems = [
            headerRow,
            ...ticketsData.tickets.map((ticket) => ({
                fields: [
                    { label: "Ticket Nummer", value: `#${ticket.id.substring(0, 8)}`, type: "data" },
                    { label: "Betreff", value: ticket.title, type: "data" },
                    { 
                        label: "Priorität", 
                        value: (() => {
                            switch (ticket.priority) {
                                case 'LOW': return 'Niedrig';
                                case 'MEDIUM': return 'Mittel';
                                case 'HIGH': return 'Hoch';
                                case 'URGENT': return 'Dringend';
                                default: return ticket.priority;
                            }
                        })(),
                        type: "data"
                    },
                    { 
                        label: "Status", 
                        value: (() => {
                            switch (ticket.status) {
                                case 'OPEN': return 'Offen';
                                case 'IN_PROGRESS': return 'In Bearbeitung';
                                case 'RESOLVED': return 'Gelöst';
                                case 'CLOSED': return 'Geschlossen';
                                default: return ticket.status;
                            }
                        })(),
                        type: "data"
                    },
                    { label: "Erstellt", value: new Date(ticket.createdAt).toLocaleDateString('de-DE'), type: "data" },
                    { 
                        label: "Aktionen",
                        value: "",
                        type: "custom",
                        customContent: (
                            <a
                                href={`/cp/support/view/${ticket.id}`}
                                className="text-indigo-400 hover:underline"
                            >
                                Anzeigen
                            </a>
                        )
                    }
                ]
            }))
        ];
    }

    return (
        <>
            {loading ? (
                <LoadingState message="Ihre Support-Tickets werden geladen..." />
            ) : error ? (
                <ErrorState 
                    error={error} 
                    onRetry={refetch}
                />
            ) : !ticketsData?.tickets || ticketsData.tickets.length === 0 ? (
                <EmptyState
                    title="Keine Support-Tickets"
                    description="Sie haben noch keine Support-Tickets erstellt. Erstellen Sie eines, wenn Sie Hilfe benötigen."
                    actionText="Ticket erstellen"
                />
            ) : (
                <TableList
                    sortFunction={(a, b) => {
                        const dateA = a.fields?.[4]?.value || '';
                        const dateB = b.fields?.[4]?.value || '';
                        return new Date(dateB).getTime() - new Date(dateA).getTime();
                    }}
                    items={tableItems}
                />
            )}
        </>
    );
}

export default function SupportPage() {
    const sidebarItems = GeneralNavigation();
    const quickActions = GeneralQuickActions();

    return (
        <CPLayout
            title="Support-Tickets"
            description="Verwalten Sie hier Ihre Support-Tickets und erhalten Sie Hilfe bei Problemen"
            sidebarItems={sidebarItems}
            quickActions={quickActions}
        >
            <div className="space-y-6">
                <SupportTable />
                <button
                    type="button"
                    onClick={() => window.location.href = '/cp/support/create'}
                    className="w-full sm:w-auto hover:cursor-pointer px-6 py-3 rounded-2xl bg-blue-500 hover:bg-blue-400 text-white font-bold shadow-lg transition-all duration-200 active:scale-95"
                    aria-label="Neues Ticket erstellen"
                >
                    <span className="flex items-center gap-2 justify-center">
                        <PlusIcon className="w-5 h-5" />
                        Neues Ticket erstellen
                    </span>
                </button>
            </div>
        </CPLayout>
    );
}
