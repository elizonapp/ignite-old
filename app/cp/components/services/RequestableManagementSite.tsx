"use client";
import { useState } from "react";
import { Activity, Banknote, CogIcon, ListRestart, PaperclipIcon, Power, PowerCircle } from "lucide-react";
import DashboardFormat from "../main/DashboardFormat";
import ConfirmationModal from "../common/ConfirmationModal";
import ServicePermissions from "./ServicePermissions";
import { Service } from "@/lib/api-client";

// Modern color palette
const colors = {
    bg: "",
    card: "bg-gray-800 border border-gray-700 shadow-2xl",
    accent: "bg-gray-700 hover:bg-gray-600",
    button: "bg-blue-500 hover:cursor-pointer",
    buttonDanger: "bg-red-500 hover:cursor-pointer",
    buttonSecondary: "bg-gray-700 hover:bg-gray-600 hover:cursor-pointer",
    textPrimary: "text-gray-100",
    textSecondary: "text-gray-400",
    ring: "ring-4 ring-gray-500/40 hover:ring-gray-500/60",
};

const infoItems = [
    { label: "Service ID", value: (serviceId: string) => serviceId },
    { label: "Service Type", value: () => "Dedicated Server" },
    { label: "Status", value: () => "Active" },
    { label: "Next Due Date", value: () => "February 15, 2024" },
    { label: "Price", value: () => "€54.99 per month" },
];

const getSections = (serviceId: string, handlers: {
    handleRequestRestart: () => void;
    handleRequestPowerToggle: () => void;
    handleRequestColdBoot: () => void;
    handleRequestKVM: () => void;
    handleDisableAutoRenew: () => void;
    handleUpdatePermissions: () => void;
    handlePayNow: () => void;
    handleUpdatePaymentMethod: () => void;
    handleRequestDeletion: () => void;
}) => [
    {
        key: "service-info",
        label: "Service Information",
        content: (serviceId: string) => (
            <div className={`${colors.card} rounded-3xl p-10 backdrop-blur-lg`}>
                <h2 className={`text-3xl font-extrabold ${colors.textPrimary} mb-8 tracking-tight drop-shadow-lg`}>Service Information</h2>
                <ul className="mb-8 space-y-3">
                    {infoItems.map((item) => (
                        <li key={item.label} className="flex justify-between items-center">
                            <span className="font-medium text-gray-300">{item.label}:</span>
                            <span className="font-mono text-blue-400">{item.value(serviceId)}</span>
                        </li>
                    ))}
                </ul>
                <button 
                    onClick={handlers.handleRequestKVM}
                    className={`${colors.button} text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:scale-105 transition-transform`}
                >
                    Request KVM Access
                </button>
            </div>
        ),
    },
    {
        key: "power-management",
        label: "Power Management",
        content: () => (
            <div className={`${colors.card} rounded-3xl p-10 backdrop-blur-lg`}>
                <h2 className={`text-3xl font-extrabold ${colors.textPrimary} mb-8 tracking-tight drop-shadow-lg`}>Power Management</h2>
                <p className={colors.textSecondary}>Manage power options for your service here.</p>
                <div className="mt-8 flex gap-4">
                    <button 
                        onClick={handlers.handleRequestRestart}
                        className={`${colors.buttonSecondary} text-white px-6 py-3 rounded-xl font-semibold shadow-lg flex items-center gap-2 hover:scale-105 transition-transform`}
                    >
                        <ListRestart className="w-5 h-5" />
                        Request Restart
                    </button>
                    <button 
                        onClick={handlers.handleRequestPowerToggle}
                        className={`${colors.button} text-white px-6 py-3 rounded-xl font-semibold shadow-lg flex items-center gap-2 hover:scale-105 transition-transform`}
                    >
                        <Power className="w-5 h-5" />
                        Request Power Toggle
                    </button>
                    <button 
                        onClick={handlers.handleRequestColdBoot}
                        className={`${colors.buttonDanger} text-white px-6 py-3 rounded-xl font-semibold shadow-lg flex items-center gap-2 hover:scale-105 transition-transform`}
                    >
                        <Power className="w-5 h-5" />
                        Request Cold Boot
                    </button>
                </div>
            </div>
        ),
    },
    {
        key: "settings",
        label: "View Settings",
        content: () => (
            <div className="grid grid-cols-1 gap-8">
                <div className={`${colors.card} rounded-3xl p-10 backdrop-blur-lg`}>
                    <h2 className={`text-3xl font-extrabold ${colors.textPrimary} mb-8 tracking-tight drop-shadow-lg`}>Settings</h2>
                    <p className={colors.textSecondary}>View and update your service settings.</p>
                    <div className="mt-6">
                        <p className="font-semibold text-blue-400"><strong>Auto-Renew:</strong> Enabled</p>
                    </div>
                    <div className="mt-8">
                        <button 
                            onClick={handlers.handleDisableAutoRenew}
                            className={`${colors.buttonDanger} text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:scale-105 transition-transform`}
                        >
                            Disable Auto-Renew
                        </button>
                    </div>
                </div>
                <ServicePermissions 
                    serviceId={serviceId}
                    isOwner={true}
                    canManagePermissions={true}
                />
                <div className={`bg-red-900/20 border border-red-700/50 rounded-3xl p-10 backdrop-blur-lg`}>
                    <h2 className={`text-2xl font-bold text-red-400 mb-6 tracking-tight drop-shadow-lg`}>Danger Zone</h2>
                    <p className="text-red-300 mb-6">These actions are irreversible. Please proceed with caution.</p>
                    <div className="space-y-4">
                        <div className={`${colors.card} rounded-2xl p-6 border border-red-700/30`}>
                            <h3 className="text-lg font-semibold text-red-300 mb-3">Request Service Deletion</h3>
                            <p className="text-gray-300 text-sm mb-4">
                                Request permanent deletion of this service and all associated data. This action requires admin approval and cannot be undone.
                            </p>
                            <button 
                                onClick={handlers.handleRequestDeletion}
                                className="bg-red-600 hover:bg-red-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:scale-105 transition-transform flex items-center gap-2"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                Request Deletion
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        ),
    },
    {
        key: "billing",
        label: "Manage Billing",
        content: () => (
            <div className={`${colors.card} rounded-3xl p-10 backdrop-blur-lg`}>
                <h2 className={`text-3xl font-extrabold ${colors.textPrimary} mb-8 tracking-tight drop-shadow-lg`}>Billing</h2>
                <p className={colors.textSecondary}>Manage your billing information and invoices.</p>
                <div className="space-y-6 mt-8">
                    <div className={`${colors.card} rounded-2xl p-6`}>
                        <h3 className="text-lg font-semibold text-gray-200 mb-4">Current Invoice</h3>
                        <p className={colors.textSecondary}>Invoice ID: #INV123456</p>
                        <p className={colors.textSecondary}>Amount Due: €4.99</p>
                        <p className={colors.textSecondary}>Due Date: February 15, 2024</p>
                        <button 
                            onClick={handlers.handlePayNow}
                            className={`${colors.button} mt-6 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:scale-105 transition-transform`}
                        >
                            Pay Now
                        </button>
                    </div>
                    <div className={`${colors.card} rounded-2xl p-6`}>
                        <h3 className="text-lg font-semibold text-gray-200 mb-4">Payment Methods</h3>
                        <p className={colors.textSecondary}>Credit Card ending in *1234</p>
                        <button 
                            onClick={handlers.handleUpdatePaymentMethod}
                            className={`${colors.buttonSecondary} mt-6 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:scale-105 transition-transform`}
                        >
                            Update Payment Method
                        </button>
                    </div>
                    <div className={`${colors.card} rounded-2xl p-6`}>
                        <h3 className="text-lg font-semibold text-gray-200 mb-4">Billing History</h3>
                        <ul className="list-disc list-inside text-gray-300">
                            <li>Invoice #INV123456 - Paid on January 15, 2024</li>
                            <li>Invoice #INV123455 - Paid on December 15, 2023</li>
                            <li>Invoice #INV123454 - Paid on November 15, 2023</li>
                        </ul>
                    </div>
                </div>
            </div>
        ),
    },
    {
        key: "activity",
        label: "Monitor Activity",
        content: () => (
            <div>
                <div className={`${colors.card} rounded-3xl p-10 backdrop-blur-lg`}>
                    <h2 className={`text-3xl font-extrabold ${colors.textPrimary} mb-8 tracking-tight drop-shadow-lg`}>Activity</h2>
                    <p className={colors.textSecondary}>Monitor recent activity and logs.</p>
                    <div className="space-y-6 mt-8">
                        <div className={`${colors.card} rounded-2xl p-6`}>
                            <h3 className="text-lg font-semibold text-gray-200 mb-4">Recent Activity</h3>
                            <ul className="list-disc list-inside text-gray-300">
                                <li>Service started on February 1, 2024</li>
                                <li>Power restarted on February 5, 2024</li>
                                <li>Settings updated on February 10, 2024</li>
                            </ul>
                        </div>
                        <div className={`${colors.card} rounded-2xl p-6`}>
                            <h3 className="text-lg font-semibold text-gray-200 mb-4">Logs</h3>
                            <p className={colors.textSecondary}>View detailed logs of service activity.</p>
                            <button className={`${colors.buttonSecondary} mt-6 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:scale-105 transition-transform`}>
                                View Logs
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        ),
    },
];

const actions = [
    { icon: <PaperclipIcon className="text-blue-400" />, label: "Information", sectionKey: "service-info" },
    { icon: <PowerCircle className="text-indigo-400" />, label: "Management", sectionKey: "power-management" },
    { icon: <CogIcon className="text-blue-400" />, label: "Settings", sectionKey: "settings" },
    { icon: <Banknote className="text-green-400" />, label: "Billing", sectionKey: "billing" },
    { icon: <Activity className="text-yellow-400" />, label: "Activity", sectionKey: "activity" },
];

interface RequestableManagementSiteProps {
    serviceId: string;
    serviceData?: Service;
}

export default function RequestableManagementSite({ serviceId, serviceData }: RequestableManagementSiteProps) {
    const [selectedSection, setSelectedSection] = useState("service-info");
    const [confirmationModal, setConfirmationModal] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        onConfirm: () => void;
        dangerous?: boolean;
        confirmText?: string;
    }>({
        isOpen: false,
        title: "",
        message: "",
        onConfirm: () => {},
    });

    const handleRequestRestart = () => {
        setConfirmationModal({
            isOpen: true,
            title: "Request Server Restart",
            message: "This will create a restart request for your dedicated server. The datacenter staff will review and process your request during business hours.",
            confirmText: "Submit Request",
            onConfirm: () => {
                // API call would go here
                console.log("Server restart request submitted");
                setConfirmationModal({ ...confirmationModal, isOpen: false });
            }
        });
    };

    const handleRequestPowerToggle = () => {
        setConfirmationModal({
            isOpen: true,
            title: "Request Power Toggle",
            message: "This will create a power toggle request for your dedicated server. The datacenter staff will review and process your request during business hours.",
            confirmText: "Submit Request",
            onConfirm: () => {
                // API call would go here
                console.log("Power toggle request submitted");
                setConfirmationModal({ ...confirmationModal, isOpen: false });
            }
        });
    };

    const handleRequestColdBoot = () => {
        setConfirmationModal({
            isOpen: true,
            title: "Request Cold Boot",
            message: "This will create a cold boot request for your dedicated server. A cold boot completely powers off and restarts the server. The datacenter staff will review and process your request during business hours.",
            dangerous: true,
            confirmText: "Submit Cold Boot Request",
            onConfirm: () => {
                // API call would go here
                console.log("Cold boot request submitted");
                setConfirmationModal({ ...confirmationModal, isOpen: false });
            }
        });
    };

    const handleRequestKVM = () => {
        setConfirmationModal({
            isOpen: true,
            title: "Request KVM Access",
            message: "This will create a KVM access request for your dedicated server. You will receive access credentials once approved by datacenter staff.",
            confirmText: "Submit KVM Request",
            onConfirm: () => {
                // API call would go here
                console.log("KVM access request submitted");
                setConfirmationModal({ ...confirmationModal, isOpen: false });
            }
        });
    };

    const handleDisableAutoRenew = () => {
        setConfirmationModal({
            isOpen: true,
            title: "Disable Auto-Renew",
            message: "Are you sure you want to disable auto-renewal? Your service will not be automatically renewed when it expires, and you'll need to manually renew it to avoid service interruption.",
            dangerous: true,
            confirmText: "Disable Auto-Renew",
            onConfirm: () => {
                // API call would go here
                console.log("Auto-renew disabled");
                setConfirmationModal({ ...confirmationModal, isOpen: false });
            }
        });
    };

    const handleUpdatePermissions = () => {
        setConfirmationModal({
            isOpen: true,
            title: "Update Permissions",
            message: "This will modify the access permissions for your service. Are you sure you want to proceed?",
            confirmText: "Update Permissions",
            onConfirm: () => {
                // API call would go here
                console.log("Permissions update requested");
                setConfirmationModal({ ...confirmationModal, isOpen: false });
            }
        });
    };

    const handlePayNow = () => {
        setConfirmationModal({
            isOpen: true,
            title: "Process Payment",
            message: "You are about to process a payment of €54.99 for your current invoice. This action cannot be undone.",
            confirmText: "Pay Now",
            onConfirm: () => {
                // API call would go here
                console.log("Payment processing requested");
                setConfirmationModal({ ...confirmationModal, isOpen: false });
            }
        });
    };

    const handleUpdatePaymentMethod = () => {
        setConfirmationModal({
            isOpen: true,
            title: "Update Payment Method",
            message: "You are about to update your payment method. This will affect future billing cycles.",
            confirmText: "Update Payment Method",
            onConfirm: () => {
                // API call would go here
                console.log("Payment method update requested");
                setConfirmationModal({ ...confirmationModal, isOpen: false });
            }
        });
    };

    const handleRequestDeletion = () => {
        setConfirmationModal({
            isOpen: true,
            title: "Request Service Deletion",
            message: "This will submit a request to permanently delete this service and ALL associated data. This action requires admin approval and cannot be undone once processed. Are you sure you want to proceed?",
            dangerous: true,
            confirmText: "Submit Deletion Request",
            onConfirm: async () => {
                try {
                    const response = await fetch('/api/deletion-requests', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            serviceId: serviceId,
                            reason: 'User requested deletion via service management interface'
                        }),
                    });

                    if (response.ok) {
                        console.log("Deletion request submitted");
                        alert("Deletion request submitted successfully. You will receive an email confirmation once an administrator reviews your request.");
                    } else {
                        const errorData = await response.json();
                        alert(`Failed to submit deletion request: ${errorData.error || 'Unknown error'}`);
                    }
                } catch (error) {
                    console.error('Error submitting deletion request:', error);
                    alert('Failed to submit deletion request. Please try again.');
                }
                setConfirmationModal({ ...confirmationModal, isOpen: false });
            }
        });
    };

    const sections = getSections(serviceId, {
        handleRequestRestart,
        handleRequestPowerToggle,
        handleRequestColdBoot,
        handleRequestKVM,
        handleDisableAutoRenew,
        handleUpdatePermissions,
        handlePayNow,
        handleUpdatePaymentMethod,
        handleRequestDeletion
    });
    
    const section = sections.find((s) => s.key === selectedSection);

    return (
        <div className={`${colors.bg}`}>
            <div className="">
                <div className="flex flex-col lg:flex-row gap-8">
                    <div className="w-full">
                        <DashboardFormat>
                                <div key="main-content" className="w-full">
                                    <div className="mb-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
                                        {actions.map((action) => (
                                            <button
                                                key={action.sectionKey}
                                                className={`flex items-center gap-3 px-5 py-4 rounded-2xl font-semibold shadow-lg transition-all
                                                    ${selectedSection === action.sectionKey
                                                        ? `${colors.accent} text-white ${colors.ring} scale-105`
                                                        : "bg-gray-800 hover:bg-gray-700 text-gray-200"
                                                    }`}
                                                type="button"
                                                onClick={() => setSelectedSection(action.sectionKey)}
                                            >
                                                {action.icon}
                                                <span>{action.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                    {section && section.content(serviceId)}
                                </div>
                            </DashboardFormat>
                    </div>
                </div>
            </div>
            
            <ConfirmationModal
                isOpen={confirmationModal.isOpen}
                onClose={() => setConfirmationModal({ ...confirmationModal, isOpen: false })}
                onConfirm={confirmationModal.onConfirm}
                title={confirmationModal.title}
                message={confirmationModal.message}
                dangerous={confirmationModal.dangerous}
                confirmText={confirmationModal.confirmText}
            />
        </div>
    );
}
