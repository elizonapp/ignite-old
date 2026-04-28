"use client";

import { useState, useMemo } from "react";
import CPNavbar from "../../components/CPNavbar";
import DashboardFormat from "../../components/main/DashboardFormat";
import ConfirmationModal from "../../components/common/ConfirmationModal";
import { 
    MagnifyingGlassIcon,
    PlusIcon,
    MinusIcon,
    EyeIcon,
    PencilIcon,
    TrashIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Footer from "@/app/components/Footer";
import { useApiMutation, useApi } from "@/lib/hooks";
import { adminApiClient } from "@/lib/hooks/admin-api-client";
import { LoadingState, ErrorState } from "../../components/LoadingStates";

interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    balance: number;
    isActive: boolean;
    isEmailVerified: boolean;
    createdAt: string;
    lastLogin: string | null;
}

export default function UsersManagement() {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [balanceAmount, setBalanceAmount] = useState("");
    const [showBalanceModal, setShowBalanceModal] = useState(false);
    const [balanceOperation, setBalanceOperation] = useState<"add" | "subtract">("add");
    const [confirmationModal, setConfirmationModal] = useState({
        isOpen: false,
        title: "",
        message: "",
        onConfirm: () => {}
    });

    // Fetch users from API
    const { data: usersData, loading, error, refetch } = useApi(
        () => adminApiClient.getUsers(),
        []
    );

    const users: User[] = useMemo(() => (usersData as any)?.users || [], [usersData]);

    // Balance update mutation
    const { mutate: updateBalance, loading: balanceLoading } = useApiMutation();

    const filteredUsers = useMemo(() => {
        if (!searchTerm) return users;
        return users.filter((user: User) => 
            `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [users, searchTerm]);

    const handleBalanceOperation = async () => {
        if (!selectedUser || !balanceAmount) return;
        
        try {
            const amount = parseFloat(balanceAmount);
            const newBalance = balanceOperation === 'add' 
                ? selectedUser.balance + amount 
                : selectedUser.balance - amount;

            const result = await updateBalance(
                (params: { userId: string; balance: number }) => 
                    adminApiClient.updateUser({ userId: params.userId, balance: params.balance }),
                { userId: selectedUser.id, balance: Math.max(0, newBalance) }
            );

            if (result.success) {
                await refetch(); // Refresh the users list
                setShowBalanceModal(false);
                setBalanceAmount("");
                setSelectedUser(null);
            }
        } catch (error) {
            console.error('Balance update error:', error);
        }
    };

    // Delete a user
    const deleteUser = async (userId: string) => {
        try {
            const response = await adminApiClient.deleteUser(userId);
            
            if (response.status === 200 && response.data) {
                await refetch(); // Refresh the users list
            } else {
                throw new Error(response.error || 'Failed to delete user');
            }
        } catch (error) {
            console.error('Delete user error:', error);
            // You might want to show an error notification here
        }
    };

    const handleDeleteClick = (user: User) => {
        setConfirmationModal({
            isOpen: true,
            title: "Benutzer löschen",
            message: `Sind Sie sicher, dass Sie "${getUserDisplayName(user)}" löschen möchten? Diese Aktion deaktiviert das Benutzerkonto und kann nicht rückgängig gemacht werden.`,
            onConfirm: () => {
                deleteUser(user.id);
                setConfirmationModal({
                    ...confirmationModal,
                    isOpen: false
                });
            }
        });
    };

    const getStatusInfo = (user: User) => {
        if (!user.isActive) return { status: 'gesperrt', color: 'bg-red-100 text-red-800' };
        if (!user.isEmailVerified) return { status: 'ausstehend', color: 'bg-yellow-100 text-yellow-800' };
        return { status: 'aktiv', color: 'bg-green-100 text-green-800' };
    };

    const getUserDisplayName = (user: User) => {
        return `${user.firstName} ${user.lastName}`.trim() || user.email;
    };

    const formatLastLogin = (lastLogin: string | null) => {
        if (!lastLogin) return 'Nie';
        return new Date(lastLogin).toLocaleDateString('de-DE');
    };

    // Show loading state
    if (loading) {
        return (
            <div className="bg-gray-900 min-h-screen">
                <CPNavbar />
                <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                    <div className="mx-auto max-w-7xl">
                        <LoadingState />
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    // Show error state
    if (error) {
        return (
            <div className="bg-gray-900 min-h-screen">
                <CPNavbar />
                <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                    <div className="mx-auto max-w-7xl">
                        <ErrorState error={error} onRetry={refetch} />
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    return (
        <div className="bg-gray-900 min-h-screen">
            <CPNavbar />
            <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                <div className="mx-auto max-w-7xl">
                    {/* Header */}
                    <div className="mb-8 flex justify-between items-center">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-100 mb-4 flex items-center gap-3">
                                <span className="inline-block w-2 h-8 bg-gradient-to-b from-blue-400 to-blue-500 rounded-full"></span>
                                Benutzerverwaltung
                            </h1>
                            <p className="text-gray-400">Benutzerkonten und Guthaben verwalten</p>
                        </div>
                        <Link 
                            href="/cp/admin"
                            className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                        >
                            ← Zurück zur Verwaltung
                        </Link>
                    </div>

                    {/* Search Bar */}
                    <div className="mb-6">
                        <div className="relative">
                            <MagnifyingGlassIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Benutzer nach Namen oder E-Mail suchen..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>
                    </div>

                    {/* Users Table */}
                    <DashboardFormat>
                        <div className="col-span-full">
                            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-700/50">
                                    <h2 className="text-xl font-semibold text-gray-100">
                                        Benutzer ({filteredUsers.length})
                                    </h2>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-700/30">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Benutzer
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Guthaben
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Rolle
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Status
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Letzter Login
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                                    Aktionen
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-700/50">
                                            {filteredUsers.map((user) => {
                                                const statusInfo = getStatusInfo(user);
                                                return (
                                                    <tr key={user.id} className="hover:bg-gray-700/20">
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div>
                                                                <div className="text-sm font-medium text-gray-100">
                                                                    {getUserDisplayName(user)}
                                                                </div>
                                                                <div className="text-sm text-gray-400">
                                                                    {user.email}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="text-sm text-gray-100 font-semibold">
                                                                {user.balance.toFixed(2)} €
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="text-sm text-gray-100">
                                                                {/* Note: activeServices not available in API, showing role instead */}
                                                                {user.role}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusInfo.color}`}>
                                                                {statusInfo.status}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-100">
                                                            {formatLastLogin(user.lastLogin)}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                            <div className="flex space-x-2">
                                                                <button
                                                                    onClick={() => {
                                                                        setSelectedUser(user);
                                                                        setBalanceOperation("add");
                                                                        setShowBalanceModal(true);
                                                                    }}
                                                                    className="text-green-400 hover:text-green-300 p-1 rounded"
                                                                    title="Guthaben hinzufügen"
                                                                >
                                                                    <PlusIcon className="h-4 w-4" />
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        setSelectedUser(user);
                                                                        setBalanceOperation("subtract");
                                                                        setShowBalanceModal(true);
                                                                    }}
                                                                    className="text-red-400 hover:text-red-300 p-1 rounded"
                                                                    title="Guthaben abziehen"
                                                                >
                                                                    <MinusIcon className="h-4 w-4" />
                                                                </button>
                                                                <Link 
                                                                    href={`/cp/admin/users/${user.id}`}
                                                                    className="text-blue-400 hover:text-blue-300 p-1 rounded" 
                                                                    title="Details anzeigen"
                                                                >
                                                                    <EyeIcon className="h-4 w-4" />
                                                                </Link>
                                                                <Link 
                                                                    href={`/cp/admin/users/${user.id}`}
                                                                    className="text-gray-400 hover:text-gray-300 p-1 rounded" 
                                                                    title="Benutzer bearbeiten"
                                                                >
                                                                    <PencilIcon className="h-4 w-4" />
                                                                </Link>
                                                                <button
                                                                    onClick={() => handleDeleteClick(user)}
                                                                    className="text-red-400 hover:text-red-300 p-1 rounded"
                                                                    title="Benutzer löschen"
                                                                >
                                                                    <TrashIcon className="h-4 w-4" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </DashboardFormat>

                    {/* Balance Modal */}
                    {showBalanceModal && selectedUser && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                            <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md border border-gray-700">
                                <h3 className="text-xl font-semibold text-gray-100 mb-4">
                                    {balanceOperation === "add" ? "Guthaben hinzufügen" : "Guthaben abziehen"}
                                </h3>
                                <p className="text-gray-400 mb-4">
                                    Benutzer: <span className="text-gray-100 font-semibold">{getUserDisplayName(selectedUser)}</span>
                                </p>
                                <p className="text-gray-400 mb-4">
                                    Aktuelles Guthaben: <span className="text-gray-100 font-semibold">{selectedUser.balance.toFixed(2)} €</span>
                                </p>
                                <div className="mb-6">
                                    <label className="block text-gray-200 font-medium mb-2">
                                        Betrag (Euro)
                                    </label>
                                    <input
                                        type="number"
                                        value={balanceAmount}
                                        onChange={(e) => setBalanceAmount(e.target.value)}
                                        placeholder="Betrag eingeben..."
                                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        onClick={handleBalanceOperation}
                                        disabled={balanceLoading}
                                        className={`flex-1 px-4 py-2 rounded-lg font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                                            balanceOperation === "add" 
                                                ? "bg-green-600 hover:bg-green-500" 
                                                : "bg-red-600 hover:bg-red-500"
                                        }`}
                                    >
                                        {balanceLoading ? 'Verarbeitung...' : `${balanceOperation === "add" ? "Hinzufügen" : "Abziehen"}`}
                                    </button>
                                    <button
                                        onClick={() => {
                                            setShowBalanceModal(false);
                                            setBalanceAmount("");
                                            setSelectedUser(null);
                                        }}
                                        disabled={balanceLoading}
                                        className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Abbrechen
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Confirmation Modal */}
                    <ConfirmationModal
                        isOpen={confirmationModal.isOpen}
                        onClose={() => setConfirmationModal({ ...confirmationModal, isOpen: false })}
                        onConfirm={confirmationModal.onConfirm}
                        title={confirmationModal.title}
                        message={confirmationModal.message}
                        confirmText="Benutzer löschen"
                        dangerous={true}
                    />
                </div>
            </div>

                        <Footer />
        </div>
    );
}