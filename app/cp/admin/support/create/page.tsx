"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import CPNavbar from "../../../components/CPNavbar";
import DashboardFormat from "../../../components/main/DashboardFormat";
import { 
    MagnifyingGlassIcon,
    UserIcon,
    ChatBubbleLeftRightIcon,
    ExclamationTriangleIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Footer from "@/app/components/Footer";
import { useApi, useApiMutation } from "@/lib/hooks";
import { adminApiClient } from "@/lib/hooks/admin-api-client";
import { LoadingState, ErrorState } from "../../../components/LoadingStates";

interface User {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    role: string;
    isActive: boolean;
}

interface SupportStaff {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    role: 'ADMIN' | 'SUPPORT';
}

export default function CreateTicketForUser() {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        priority: 'MEDIUM',
        category: 'General',
        assignedTo: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    // API hooks
    const { 
        data: usersData, 
        loading: usersLoading, 
        error: usersError,
        refetch: refetchUsers
    } = useApi<any>(
        () => adminApiClient.getUsers()
    );

    const { 
        data: staffData, 
        loading: staffLoading, 
        error: staffError 
    } = useApi<any>(
        () => adminApiClient.getSupportStaff()
    );

    const createTicketMutation = useApiMutation();

    const users = usersData?.users || [];
    const supportStaff = staffData?.users || [];

    // Filter users based on search
    const filteredUsers = users.filter((user: any) => 
        user.isActive && 
        user.role === 'USER' &&
        (searchTerm === "" || 
         user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
         `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!selectedUser) {
            setError('Bitte wählen Sie zuerst einen Benutzer aus');
            return;
        }

        if (!formData.title || !formData.description) {
            setError('Titel und Beschreibung sind erforderlich');
            return;
        }

        setError(null);
        setSuccess(null);
        setIsSubmitting(true);

        try {
            const ticketData = {
                userId: selectedUser.id,
                title: formData.title,
                description: formData.description,
                priority: formData.priority as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
                category: formData.category,
                assignedTo: formData.assignedTo || undefined
            };

            const response = await createTicketMutation.mutate(
                (data: any) => adminApiClient.createTicketForUser(data),
                ticketData
            );
            
            if (response.error) {
                setError(response.error);
            } else {
                setSuccess('Ticket erfolgreich für Benutzer erstellt');
                // Reset form
                setSelectedUser(null);
                setFormData({
                    title: '',
                    description: '',
                    priority: 'MEDIUM',
                    category: 'General',
                    assignedTo: ''
                });
                setSearchTerm('');
                
                // Redirect to support page after a delay
                setTimeout(() => {
                    router.push('/cp/admin/support');
                }, 2000);
            }
        } catch (error) {
            setError('Ein Fehler ist beim Erstellen des Tickets aufgetreten');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    if (usersLoading || staffLoading) return <LoadingState />;
    if (usersError || staffError) return <ErrorState error={usersError || staffError || 'Unknown error'} onRetry={refetchUsers} />;

    return (
        <div className="bg-gray-900 min-h-screen">
            <CPNavbar />
            <div className="pt-32 px-2 sm:px-4 lg:px-8 w-full pb-16">
                <div className="mx-auto max-w-4xl">
                    {/* Header */}
                    <div className="flex justify-between items-center mb-8">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-100 mb-4 flex items-center gap-3">
                                <span className="inline-block w-2 h-8 bg-gradient-to-b from-cyan-400 to-cyan-500 rounded-full"></span>
                                Support-Ticket für Benutzer erstellen
                            </h1>
                            <p className="text-gray-400">Erstellen Sie ein Support-Ticket im Namen eines Benutzers</p>
                        </div>
                        <Link 
                            href="/cp/admin/support"
                            className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                        >
← Zurück zum Support
                        </Link>
                    </div>

                    {/* Success/Error Messages */}
                    {error && (
                        <div className="mb-6 bg-red-900/20 border border-red-700/50 rounded-2xl p-4">
                            <div className="flex items-start gap-3">
                                <ExclamationTriangleIcon className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                                <p className="text-red-400">{error}</p>
                            </div>
                        </div>
                    )}

                    {success && (
                        <div className="mb-6 bg-green-900/20 border border-green-700/50 rounded-2xl p-4">
                            <div className="flex items-start gap-3">
                                <ChatBubbleLeftRightIcon className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                                <p className="text-green-400">{success}</p>
                            </div>
                        </div>
                    )}

                    <DashboardFormat>
                        <div className="col-span-full">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                {/* User Selection */}
                                <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
                                    <h2 className="text-xl font-semibold text-gray-100 mb-4 flex items-center gap-2">
                                        <UserIcon className="w-5 h-5" />
                                        Benutzer auswählen
                                    </h2>
                                    
                                    {/* Search Users */}
                                    <div className="mb-4 relative">
                                        <MagnifyingGlassIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                                        <input
                                            type="text"
                                            placeholder="Benutzer nach E-Mail oder Name suchen..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="w-full pl-10 pr-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                                        />
                                    </div>

                                    {/* Selected User */}
                                    {selectedUser && (
                                        <div className="mb-4 p-4 bg-cyan-900/20 border border-cyan-700/50 rounded-lg">
                                            <p className="text-cyan-400 font-medium">Ausgewählter Benutzer:</p>
                                            <p className="text-gray-100">
                                                {selectedUser.firstName} {selectedUser.lastName} ({selectedUser.email})
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedUser(null)}
                                                className="mt-2 text-sm text-gray-400 hover:text-gray-300"
                                            >
                                                Benutzer ändern
                                            </button>
                                        </div>
                                    )}

                                    {/* User List */}
                                    {!selectedUser && (
                                        <div className="max-h-60 overflow-y-auto space-y-2">
                                            {filteredUsers.length === 0 ? (
                                                <p className="text-gray-400 text-center py-4">
                                                    {searchTerm ? 'Keine Benutzer gefunden, die Ihrer Suche entsprechen' : 'Beginnen Sie mit der Eingabe, um nach Benutzern zu suchen'}
                                                </p>
                                            ) : (
                                                filteredUsers.slice(0, 10).map((user: any) => (
                                                    <button
                                                        key={user.id}
                                                        type="button"
                                                        onClick={() => setSelectedUser(user)}
                                                        className="w-full text-left p-3 bg-gray-700/30 hover:bg-gray-700/50 rounded-lg transition-colors"
                                                    >
                                                        <div className="flex justify-between items-center">
                                                            <div>
                                                                <p className="text-gray-100 font-medium">
                                                                    {user.firstName} {user.lastName}
                                                                </p>
                                                                <p className="text-gray-400 text-sm">{user.email}</p>
                                                            </div>
                                                            <UserIcon className="w-4 h-4 text-gray-400" />
                                                        </div>
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Ticket Form */}
                                {selectedUser && (
                                    <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
                                        <h2 className="text-xl font-semibold text-gray-100 mb-4 flex items-center gap-2">
                                            <ChatBubbleLeftRightIcon className="w-5 h-5" />
                                            Ticket-Details
                                        </h2>

                                        <div className="space-y-4">
                                            {/* Title */}
                                            <div>
                                                <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-2">
                                                    Titel *
                                                </label>
                                                <input
                                                    type="text"
                                                    id="title"
                                                    name="title"
                                                    value={formData.title}
                                                    onChange={handleInputChange}
                                                    required
                                                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                                                    placeholder="Kurze Beschreibung des Problems"
                                                />
                                            </div>

                                            {/* Priority and Category Row */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {/* Priority */}
                                                <div>
                                                    <label htmlFor="priority" className="block text-sm font-medium text-gray-300 mb-2">
                                                        Priorität
                                                    </label>
                                                    <select
                                                        id="priority"
                                                        name="priority"
                                                        value={formData.priority}
                                                        onChange={handleInputChange}
                                                        className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                                                    >
                                                        <option value="LOW">Niedrig</option>
                                                        <option value="MEDIUM">Mittel</option>
                                                        <option value="HIGH">Hoch</option>
                                                        <option value="URGENT">Dringend</option>
                                                    </select>
                                                </div>

                                                {/* Category */}
                                                <div>
                                                    <label htmlFor="category" className="block text-sm font-medium text-gray-300 mb-2">
                                                        Kategorie
                                                    </label>
                                                    <select
                                                        id="category"
                                                        name="category"
                                                        value={formData.category}
                                                        onChange={handleInputChange}
                                                        className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                                                    >
                                                        <option value="General">Allgemein</option>
                                                        <option value="Technical">Technischer Support</option>
                                                        <option value="Billing">Abrechnung</option>
                                                        <option value="Account">Konto</option>
                                                        <option value="Service">Service-Probleme</option>
                                                    </select>
                                                </div>
                                            </div>

                                            {/* Assign To */}
                                            <div>
                                                <label htmlFor="assignedTo" className="block text-sm font-medium text-gray-300 mb-2">
                                                    Zuweisen an (Optional)
                                                </label>
                                                <select
                                                    id="assignedTo"
                                                    name="assignedTo"
                                                    value={formData.assignedTo}
                                                    onChange={handleInputChange}
                                                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                                                >
                                                    <option value="">Nicht zugewiesen</option>
                                                    {supportStaff.map((staff: any) => (
                                                        <option key={staff.id} value={staff.id}>
                                                            {staff.firstName} {staff.lastName} ({staff.role})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            {/* Description */}
                                            <div>
                                                <label htmlFor="description" className="block text-sm font-medium text-gray-300 mb-2">
                                                    Beschreibung *
                                                </label>
                                                <textarea
                                                    id="description"
                                                    name="description"
                                                    value={formData.description}
                                                    onChange={handleInputChange}
                                                    required
                                                    rows={6}
                                                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                                                    placeholder="Detaillierte Beschreibung des Problems oder der Anfrage..."
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Submit Button */}
                                {selectedUser && (
                                    <div className="flex gap-4">
                                        <button
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="flex-1 bg-cyan-600 hover:bg-cyan-700 disabled:bg-cyan-800 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                    Ticket wird erstellt...
                                                </>
                                            ) : (
                                                <>
                                                    <ChatBubbleLeftRightIcon className="w-4 h-4" />
                                                    Support-Ticket erstellen
                                                </>
                                            )}
                                        </button>
                                        <Link
                                            href="/cp/admin/support"
                                            className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                                        >
                                            Abbrechen
                                        </Link>
                                    </div>
                                )}
                            </form>
                        </div>
                    </DashboardFormat>
                </div>
            </div>
            <Footer />
        </div>
    );
}