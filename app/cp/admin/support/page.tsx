"use client";

import { useState, useMemo } from "react";
import CPNavbar from "../../components/CPNavbar";
import DashboardFormat from "../../components/main/DashboardFormat";
import ConfirmationModal from "../../components/common/ConfirmationModal";
import { 
    MagnifyingGlassIcon,
    PlusIcon,
    ChatBubbleLeftRightIcon,
    ExclamationTriangleIcon,
    ClockIcon,
    CheckCircleIcon,
    XMarkIcon,
    UserIcon,
    FunnelIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Footer from "@/app/components/Footer";
import { useApiMutation, useApi } from "@/lib/hooks";
import { adminApiClient } from "@/lib/hooks/admin-api-client";
import { LoadingState, ErrorState } from "../../components/LoadingStates";

interface Ticket {
    id: string;
    title: string;
    description: string;
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    category: string;
    createdAt: string;
    updatedAt: string;
    user: {
        id: string;
        email: string;
        firstName?: string;
        lastName?: string;
    };
    assignee?: {
        id: string;
        email: string;
        firstName?: string;
        lastName?: string;
    };
    _count?: {
        comments: number;
        attachments: number;
    };
}

interface SupportStaff {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    role: 'ADMIN' | 'SUPPORT';
}

interface User {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    role: string;
}

export default function AdminSupportTickets() {
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [priorityFilter, setPriorityFilter] = useState<string>("all");
    const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
    const [selectedAssignee, setSelectedAssignee] = useState("");

    // API hooks
    const { 
        data: ticketsData, 
        loading: ticketsLoading, 
        error: ticketsError,
        refetch: refetchTickets
    } = useApi<{ tickets: Ticket[] }>(
        () => adminApiClient.getAdminTickets()
    );

    const { 
        data: staffData, 
        loading: staffLoading, 
        error: staffError 
    } = useApi<{ users: User[] }>(
        () => adminApiClient.getSupportStaff()
    );

    const assignTicketMutation = useApiMutation();
    const updateStatusMutation = useApiMutation();

    const tickets = useMemo(() => ticketsData?.tickets || [], [ticketsData]);
    const supportStaff = useMemo(() => staffData?.users || [], [staffData]);

    // Filter and search tickets
    const filteredTickets = useMemo(() => {
        return tickets.filter(ticket => {
            const matchesSearch = searchTerm === "" || 
                ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                ticket.user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                `${ticket.user.firstName} ${ticket.user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = statusFilter === "all" || ticket.status === statusFilter;
            const matchesPriority = priorityFilter === "all" || ticket.priority === priorityFilter;
            const matchesAssignee = assigneeFilter === "all" || 
                (assigneeFilter === "unassigned" && !ticket.assignee) ||
                (ticket.assignee && ticket.assignee.id === assigneeFilter);

            return matchesSearch && matchesStatus && matchesPriority && matchesAssignee;
        });
    }, [tickets, searchTerm, statusFilter, priorityFilter, assigneeFilter]);

    const handleAssignTicket = async () => {
        if (!selectedTicket || !selectedAssignee) return;

        try {
            await assignTicketMutation.mutate(
                (data: { ticketId: string; assignedTo: string }) => 
                    adminApiClient.assignTicket(data.ticketId, data.assignedTo),
                {
                    ticketId: selectedTicket.id,
                    assignedTo: selectedAssignee
                }
            );
            setShowAssignModal(false);
            setSelectedTicket(null);
            setSelectedAssignee("");
            refetchTickets();
        } catch (error) {
            console.error('Error assigning ticket:', error);
        }
    };

    const handleStatusChange = async (ticketId: string, newStatus: string) => {
        try {
            await updateStatusMutation.mutate(
                (data: { ticketId: string; status: string }) => 
                    adminApiClient.updateTicketStatus(data.ticketId, data.status as any),
                {
                    ticketId,
                    status: newStatus
                }
            );
            refetchTickets();
        } catch (error) {
            console.error('Error updating ticket status:', error);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'OPEN': return 'text-blue-400 bg-blue-900/20';
            case 'IN_PROGRESS': return 'text-yellow-400 bg-yellow-900/20';
            case 'RESOLVED': return 'text-green-400 bg-green-900/20';
            case 'CLOSED': return 'text-gray-400 bg-gray-900/20';
            default: return 'text-gray-400 bg-gray-900/20';
        }
    };

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case 'LOW': return 'text-green-400';
            case 'MEDIUM': return 'text-yellow-400';
            case 'HIGH': return 'text-orange-400';
            case 'URGENT': return 'text-red-400';
            default: return 'text-gray-400';
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('de-DE', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (ticketsLoading || staffLoading) return <LoadingState />;
    if (ticketsError || staffError) return <ErrorState error={ticketsError || staffError || 'Unknown error'} onRetry={refetchTickets} />;

    return (
        <div className="bg-gray-900 min-h-screen">
            <CPNavbar />
            <div className="pt-32 px-2 sm:px-4 lg:px-8 w-full pb-16">
                <div className="mx-auto max-w-7xl">
                    {/* Header */}
                    <div className="flex justify-between items-center mb-8">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-100 mb-4 flex items-center gap-3">
                                <span className="inline-block w-2 h-8 bg-gradient-to-b from-cyan-400 to-cyan-500 rounded-full"></span>
                                Support-Ticket-Verwaltung
                            </h1>
                            <p className="text-gray-400">Support-Tickets verwalten und Benutzern helfen</p>
                        </div>
                        <div className="flex gap-3">
                            <Link 
                                href="/cp/admin/support/create"
                                className="bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                            >
                                <PlusIcon className="w-4 h-4" />
                                Ticket für Benutzer erstellen
                            </Link>
                            <Link 
                                href="/cp/admin"
                                className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                            >
                                ← Zurück zur Verwaltung
                            </Link>
                        </div>
                    </div>

                    {/* Search and Filters */}
                    <div className="mb-6 grid grid-cols-1 md:grid-cols-5 gap-4">
                        {/* Search Bar */}
                        <div className="md:col-span-2 relative">
                            <MagnifyingGlassIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Tickets nach Titel, Benutzer-E-Mail suchen..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                            />
                        </div>

                        {/* Status Filter */}
                        <div>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                            >
                                <option value="all">Alle Status</option>
                                <option value="OPEN">Offen</option>
                                <option value="IN_PROGRESS">In Bearbeitung</option>
                                <option value="RESOLVED">Gelöst</option>
                                <option value="CLOSED">Geschlossen</option>
                            </select>
                        </div>

                        {/* Priority Filter */}
                        <div>
                            <select
                                value={priorityFilter}
                                onChange={(e) => setPriorityFilter(e.target.value)}
                                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                            >
                                <option value="all">Alle Prioritäten</option>
                                <option value="LOW">Niedrig</option>
                                <option value="MEDIUM">Mittel</option>
                                <option value="HIGH">Hoch</option>
                                <option value="URGENT">Dringend</option>
                            </select>
                        </div>

                        {/* Assignee Filter */}
                        <div>
                            <select
                                value={assigneeFilter}
                                onChange={(e) => setAssigneeFilter(e.target.value)}
                                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                            >
                                <option value="all">Alle Zugewiesenen</option>
                                <option value="unassigned">Nicht zugewiesen</option>
                                {supportStaff.map(staff => (
                                    <option key={staff.id} value={staff.id}>
                                        {staff.firstName} {staff.lastName} ({staff.role})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Tickets Table */}
                    <DashboardFormat>
                        <div className="col-span-full">
                            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-700/50">
                                            <tr>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Ticket
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Benutzer
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Status
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Priorität
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Zugewiesen an
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Erstellt
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Aktionen
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-700/50">
                                            {filteredTickets.length === 0 ? (
                                                <tr>
                                                    <td colSpan={7} className="px-6 py-8 text-center text-gray-400">
                                                        <ChatBubbleLeftRightIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                                        Keine Tickets gefunden, die Ihren Kriterien entsprechen
                                                    </td>
                                                </tr>
                                            ) : (
                                                filteredTickets.map((ticket) => (
                                                    <tr key={ticket.id} className="hover:bg-gray-800/30">
                                                        <td className="px-6 py-4">
                                                            <div className="flex flex-col">
                                                                <div className="text-sm font-medium text-gray-100">
                                                                    {ticket.title}
                                                                </div>
                                                                <div className="text-xs text-gray-400 truncate max-w-xs">
                                                                    {ticket.description}
                                                                </div>
                                                                <div className="text-xs text-gray-500 mt-1">
                                                                    ID: {ticket.id}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <div className="flex flex-col">
                                                                <div className="text-sm text-gray-100">
                                                                    {ticket.user.firstName} {ticket.user.lastName}
                                                                </div>
                                                                <div className="text-xs text-gray-400">
                                                                    {ticket.user.email}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(ticket.status)}`}>
                                                                {ticket.status === 'OPEN' ? 'Offen' : 
                                                                 ticket.status === 'IN_PROGRESS' ? 'In Bearbeitung' :
                                                                 ticket.status === 'RESOLVED' ? 'Gelöst' :
                                                                 ticket.status === 'CLOSED' ? 'Geschlossen' : ticket.status}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <span className={`text-sm font-medium ${getPriorityColor(ticket.priority)}`}>
                                                                {ticket.priority === 'LOW' ? 'Niedrig' :
                                                                 ticket.priority === 'MEDIUM' ? 'Mittel' :
                                                                 ticket.priority === 'HIGH' ? 'Hoch' :
                                                                 ticket.priority === 'URGENT' ? 'Dringend' : ticket.priority}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            {ticket.assignee ? (
                                                                <div className="text-sm text-gray-100">
                                                                    {ticket.assignee.firstName} {ticket.assignee.lastName}
                                                                </div>
                                                            ) : (
                                                                <span className="text-xs text-gray-500">Nicht zugewiesen</span>
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-4 text-sm text-gray-400">
                                                            {formatDate(ticket.createdAt)}
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <div className="flex space-x-2">
                                                                <button
                                                                    onClick={() => {
                                                                        setSelectedTicket(ticket);
                                                                        setShowAssignModal(true);
                                                                    }}
                                                                    className="text-cyan-400 hover:text-cyan-300 p-1 rounded"
                                                                    title="Ticket zuweisen"
                                                                >
                                                                    <UserIcon className="h-4 w-4" />
                                                                </button>
                                                                
                                                                <Link
                                                                    href={`/cp/support/view/${ticket.id}`}
                                                                    className="text-blue-400 hover:text-blue-300 p-1 rounded"
                                                                    title="Ticket anzeigen"
                                                                >
                                                                    <ChatBubbleLeftRightIcon className="h-4 w-4" />
                                                                </Link>

                                                                {ticket.status !== 'CLOSED' && (
                                                                    <button
                                                                        onClick={() => handleStatusChange(ticket.id, 'CLOSED')}
                                                                        className="text-gray-400 hover:text-gray-300 p-1 rounded"
                                                                        title="Ticket schließen"
                                                                    >
                                                                        <XMarkIcon className="h-4 w-4" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </DashboardFormat>

                    {/* Assign Ticket Modal */}
                    {showAssignModal && selectedTicket && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                            <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md border border-gray-700 shadow-xl">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-xl font-semibold text-gray-100">
                                        Ticket zuweisen
                                    </h3>
                                    <button
                                        onClick={() => {
                                            setShowAssignModal(false);
                                            setSelectedTicket(null);
                                            setSelectedAssignee("");
                                        }}
                                        className="text-gray-400 hover:text-gray-300 p-1"
                                    >
                                        <XMarkIcon className="h-5 w-5" />
                                    </button>
                                </div>
                                
                                <div className="mb-4">
                                    <p className="text-gray-300 mb-4">
                                        Ticket &ldquo;{selectedTicket.title}&rdquo; einem Support-Mitarbeiter zuweisen:
                                    </p>
                                    <select
                                        value={selectedAssignee}
                                        onChange={(e) => setSelectedAssignee(e.target.value)}
                                        className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                                    >
                                        <option value="">Mitarbeiter auswählen</option>
                                        {supportStaff.map(staff => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.firstName} {staff.lastName} ({staff.role})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex gap-3">
                                    <button
                                        onClick={() => {
                                            setShowAssignModal(false);
                                            setSelectedTicket(null);
                                            setSelectedAssignee("");
                                        }}
                                        className="flex-1 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                                    >
                                        Abbrechen
                                    </button>
                                    <button
                                        onClick={handleAssignTicket}
                                        disabled={!selectedAssignee}
                                        className="flex-1 bg-cyan-600 hover:bg-cyan-700 disabled:bg-cyan-800 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                                    >
                                        Zuweisen
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            <Footer />
        </div>
    );
}