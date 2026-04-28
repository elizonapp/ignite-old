"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import CPNavbar from "../../../components/CPNavbar";
import DashboardFormat from "../../../components/main/DashboardFormat";
import { 
    ArrowLeftIcon,
    PencilIcon,
    CurrencyDollarIcon,
    ServerIcon,
    DocumentTextIcon,
    ExclamationTriangleIcon,
    CheckCircleIcon,
    XCircleIcon,
    UserIcon
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Footer from "@/app/components/Footer";
import { ErrorState } from "../../../components/LoadingStates";
import { useApi } from "@/lib/hooks";
import { adminApiClient } from "@/lib/hooks/admin-api-client";

interface UserPageProps {
    params: Promise<{ id: string }>;
}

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
    lastLogin?: string;
    services: Array<{
        id: string;
        name: string;
        type: string;
        status: string;
        createdAt: string;
        expiresAt: string;
    }>;
    invoices: Array<{
        id: string;
        number: string;
        amount: number;
        status: string;
        createdAt: string;
        dueDate: string;
    }>;
    transactions: Array<{
        id: string;
        type: string;
        amount: number;
        status: string;
        description: string;
        createdAt: string;
    }>;
}

export default function UserDetailPage({ params }: UserPageProps) {
    const router = useRouter();
    const [userId, setUserId] = useState<string>('');
    const [showBalanceModal, setShowBalanceModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [balanceAmount, setBalanceAmount] = useState('');
    const [balanceOperation, setBalanceOperation] = useState<'add' | 'subtract'>('add');
    const [editForm, setEditForm] = useState({
        firstName: '',
        lastName: '',
        role: '',
        isActive: true
    });

    useEffect(() => {
        params.then(({ id }) => setUserId(id));
    }, [params]);

    const { 
        data: userData, 
        loading, 
        error, 
        refetch
    } = useApi<{ user: User }>(
        () => userId ? adminApiClient.getUser(userId) : Promise.resolve({ data: undefined, status: 200 }),
        [userId]
    );

    const user = userData?.user;

    const handleBalanceUpdate = async () => {
        if (!user || !balanceAmount) return;

        try {
            const amount = parseFloat(balanceAmount);
            const newBalance = balanceOperation === 'add' 
                ? user.balance + amount 
                : user.balance - amount;

            await adminApiClient.updateUserById(user.id, { balance: Math.max(0, newBalance) });
            await refetch();
            setShowBalanceModal(false);
            setBalanceAmount('');
        } catch (error) {
            console.error('Balance update error:', error);
        }
    };

    const handleUserEdit = async () => {
        if (!user) return;

        try {
            await adminApiClient.updateUserById(user.id, editForm);
            await refetch();
            setShowEditModal(false);
        } catch (error) {
            console.error('User update error:', error);
        }
    };

    const openEditModal = () => {
        if (user) {
            setEditForm({
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
                isActive: user.isActive
            });
            setShowEditModal(true);
        }
    };

    if (!userId) {
        return (
            <div className="bg-gray-900 min-h-screen">
                <CPNavbar />
                <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                    <div className="mx-auto max-w-7xl">
                        <div className="animate-pulse">
                            <div className="h-8 bg-gray-700 rounded w-1/4 mb-4"></div>
                        </div>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    if (loading) {
        return (
            <div className="bg-gray-900 min-h-screen">
                <CPNavbar />
                <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                    <div className="mx-auto max-w-7xl">
                        <div className="animate-pulse space-y-6">
                            <div className="h-8 bg-gray-700 rounded w-1/4"></div>
                            <div className="h-32 bg-gray-700 rounded"></div>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <div className="h-64 bg-gray-700 rounded"></div>
                                <div className="h-64 bg-gray-700 rounded"></div>
                            </div>
                        </div>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    if (error || !user) {
        return (
            <div className="bg-gray-900 min-h-screen">
                <CPNavbar />
                <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                    <div className="mx-auto max-w-7xl">
                        <ErrorState 
                            error={error || 'Benutzer nicht gefunden'} 
                            onRetry={refetch}
                        />
                        <div className="mt-6 text-center">
                            <Link 
                                href="/cp/admin/users"
                                className="inline-block bg-gray-600 hover:bg-gray-500 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                            >
                                Zurück zu Benutzern
                            </Link>
                        </div>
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
                        <div className="flex items-center gap-4">
                            <Link 
                                href="/cp/admin/users"
                                className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                            >
                                <ArrowLeftIcon className="w-5 h-5 text-gray-400" />
                            </Link>
                            <div>
                                <h1 className="text-3xl font-bold text-gray-100 mb-2 flex items-center gap-3">
                                    <span className="inline-block w-2 h-8 bg-gradient-to-b from-blue-400 to-blue-500 rounded-full"></span>
                                    {user.firstName} {user.lastName}
                                </h1>
                                <p className="text-gray-400">{user.email}</p>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={openEditModal}
                                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                            >
                                <PencilIcon className="w-4 h-4" />
                                Benutzer bearbeiten
                            </button>
                        </div>
                    </div>

                    {/* User Overview Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-2xl font-bold text-gray-100">{user.balance.toLocaleString()}</div>
                                    <div className="text-sm text-gray-400">NetPoints Guthaben</div>
                                </div>
                                <div className="flex gap-1">
                                    <button
                                        onClick={() => {
                                            setBalanceOperation('add');
                                            setShowBalanceModal(true);
                                        }}
                                        className="p-1 text-green-400 hover:text-green-300 hover:bg-gray-700/50 rounded"
                                        title="Guthaben hinzufügen"
                                    >
                                        <CurrencyDollarIcon className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-gray-100">{user.services.length}</div>
                            <div className="text-sm text-gray-400">Aktive Dienste</div>
                        </div>

                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="text-2xl font-bold text-gray-100">{user.invoices.length}</div>
                            <div className="text-sm text-gray-400">Letzte Rechnungen</div>
                        </div>

                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                            <div className="flex items-center gap-2">
                                {user.isActive ? (
                                    <CheckCircleIcon className="w-5 h-5 text-green-400" />
                                ) : (
                                    <XCircleIcon className="w-5 h-5 text-red-400" />
                                )}
                                <div className="text-sm text-gray-400">
                                    {user.isActive ? 'Aktiv' : 'Gesperrt'}
                                </div>
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                                Rolle: {user.role}
                            </div>
                        </div>
                    </div>

                    {/* Main Content */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Services */}
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
                            <h3 className="text-xl font-semibold text-gray-100 mb-4 flex items-center gap-2">
                                <ServerIcon className="w-5 h-5" />
                                Dienste
                            </h3>
                            <div className="space-y-3">
                                {user.services.length === 0 ? (
                                    <p className="text-gray-400 text-sm">Keine Dienste gefunden</p>
                                ) : (
                                    user.services.slice(0, 5).map((service) => (
                                        <div key={service.id} className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                                            <div>
                                                <div className="font-medium text-gray-100">{service.name}</div>
                                                <div className="text-sm text-gray-400">{service.type}</div>
                                            </div>
                                            <div className="text-right">
                                                <div className={`text-xs px-2 py-1 rounded ${
                                                    service.status === 'ACTIVE' ? 'bg-green-900/50 text-green-400' :
                                                    service.status === 'PENDING' ? 'bg-yellow-900/50 text-yellow-400' :
                                                    'bg-red-900/50 text-red-400'
                                                }`}>
                                                    {service.status}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Recent Invoices */}
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
                            <h3 className="text-xl font-semibold text-gray-100 mb-4 flex items-center gap-2">
                                <DocumentTextIcon className="w-5 h-5" />
                                Letzte Rechnungen
                            </h3>
                            <div className="space-y-3">
                                {user.invoices.length === 0 ? (
                                    <p className="text-gray-400 text-sm">Keine Rechnungen gefunden</p>
                                ) : (
                                    user.invoices.slice(0, 5).map((invoice) => (
                                        <div key={invoice.id} className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                                            <div>
                                                <div className="font-medium text-gray-100">#{invoice.number}</div>
                                                <div className="text-sm text-gray-400">
                                                    {new Date(invoice.createdAt).toLocaleDateString()}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-gray-100 font-medium">€{invoice.amount}</div>
                                                <div className={`text-xs px-2 py-1 rounded ${
                                                    invoice.status === 'PAID' ? 'bg-green-900/50 text-green-400' :
                                                    invoice.status === 'PENDING' ? 'bg-yellow-900/50 text-yellow-400' :
                                                    'bg-red-900/50 text-red-400'
                                                }`}>
                                                    {invoice.status}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Balance Modal */}
                    {showBalanceModal && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                            <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md border border-gray-700">
                                <h3 className="text-xl font-semibold text-gray-100 mb-4">
                                    {balanceOperation === "add" ? "Guthaben hinzufügen" : "Guthaben abziehen"}
                                </h3>
                                <p className="text-gray-400 mb-4">
                                    Aktuelles Guthaben: <span className="text-gray-100 font-semibold">{user.balance.toLocaleString()} NetPoints</span>
                                </p>
                                <input
                                    type="number"
                                    placeholder="Betrag eingeben"
                                    value={balanceAmount}
                                    onChange={(e) => setBalanceAmount(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-6"
                                />
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => setShowBalanceModal(false)}
                                        className="flex-1 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                                    >
                                        Abbrechen
                                    </button>
                                    <button
                                        onClick={handleBalanceUpdate}
                                        className={`flex-1 px-4 py-2 rounded-lg font-semibold transition-colors ${
                                            balanceOperation === "add" 
                                                ? "bg-green-600 hover:bg-green-500 text-white"
                                                : "bg-red-600 hover:bg-red-500 text-white"
                                        }`}
                                    >
                                        {balanceOperation === "add" ? "Hinzufügen" : "Abziehen"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Edit User Modal */}
                    {showEditModal && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                            <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md border border-gray-700">
                                <h3 className="text-xl font-semibold text-gray-100 mb-6 flex items-center gap-2">
                                    <UserIcon className="w-5 h-5" />
                                    Benutzerdetails bearbeiten
                                </h3>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">Vorname</label>
                                        <input
                                            type="text"
                                            value={editForm.firstName}
                                            onChange={(e) => setEditForm({...editForm, firstName: e.target.value})}
                                            className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">Nachname</label>
                                        <input
                                            type="text"
                                            value={editForm.lastName}
                                            onChange={(e) => setEditForm({...editForm, lastName: e.target.value})}
                                            className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-2">Rolle</label>
                                        <select
                                            value={editForm.role}
                                            onChange={(e) => setEditForm({...editForm, role: e.target.value})}
                                            className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        >
                                            <option value="USER">Benutzer</option>
                                            <option value="SUPPORT">Support</option>
                                            <option value="ADMIN">Administrator</option>
                                        </select>
                                    </div>
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="isActive"
                                            checked={editForm.isActive}
                                            onChange={(e) => setEditForm({...editForm, isActive: e.target.checked})}
                                            className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
                                        />
                                        <label htmlFor="isActive" className="ml-2 text-sm text-gray-300">
                                            Konto aktiv
                                        </label>
                                    </div>
                                </div>
                                <div className="flex gap-3 mt-6">
                                    <button
                                        onClick={() => setShowEditModal(false)}
                                        className="flex-1 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                                    >
                                        Abbrechen
                                    </button>
                                    <button
                                        onClick={handleUserEdit}
                                        className="flex-1 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                                    >
                                        Änderungen speichern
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