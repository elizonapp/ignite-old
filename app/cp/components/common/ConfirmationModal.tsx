"use client";

import { ExclamationTriangleIcon, XMarkIcon } from "@heroicons/react/24/outline";

interface ConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmText?: string;
    confirmButtonClass?: string;
    cancelText?: string;
    icon?: React.ReactNode;
    dangerous?: boolean;
}

export default function ConfirmationModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = "Confirm",
    confirmButtonClass,
    cancelText = "Cancel",
    icon,
    dangerous = false
}: ConfirmationModalProps) {
    if (!isOpen) return null;

    const defaultConfirmClass = dangerous 
        ? "bg-red-600 hover:bg-red-500"
        : "bg-blue-600 hover:bg-blue-500";

    const finalConfirmClass = confirmButtonClass || defaultConfirmClass;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md border border-gray-700 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        {icon || (dangerous && <ExclamationTriangleIcon className="h-6 w-6 text-red-400" />)}
                        <h3 className="text-xl font-semibold text-gray-100">
                            {title}
                        </h3>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-300 p-1"
                    >
                        <XMarkIcon className="h-5 w-5" />
                    </button>
                </div>
                
                <div className="text-gray-300 mb-6 leading-relaxed whitespace-pre-line">
                    {message}
                </div>
                
                <div className="flex gap-3">
                    <button
                        onClick={onConfirm}
                        className={`flex-1 px-4 py-2 rounded-lg font-semibold text-white transition-colors ${finalConfirmClass}`}
                    >
                        {confirmText}
                    </button>
                    <button
                        onClick={onClose}
                        className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
                    >
                        {cancelText}
                    </button>
                </div>
            </div>
        </div>
    );
}