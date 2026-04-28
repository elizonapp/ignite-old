"use client";
import Link from "next/link";

export default function AccountBar({ className }: { className?: string }) {
    return (
        <div
            className={`p-8 sm:p-12 lg:p-8 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-700/80 backdrop-blur-lg rounded-3xl shadow-2xl border border-gray-700/40 flex flex-col gap-4 ${className}`}
            style={{ height: "100%" }}
        >
                                <h2 className="text-xl font-bold text-gray-100 mb-4 flex items-center gap-2">
                                    <span className="inline-block w-2 h-6 bg-indigo-500 rounded-full mr-2"></span>
                                    Menü
                                </h2>
                                <Link
                                    href="/cp/account"
                                    className="text-indigo-400 hover:text-indigo-300 hover:underline font-medium transition"
                                >
                                    Kontoübersicht
                                </Link>
                                <Link
                                    href="/cp/account/edit"
                                    className="text-indigo-400 hover:text-indigo-300 hover:underline font-medium transition"
                                >
                                    Einstellungen
                                </Link>
                                <Link
                                    href="/cp/account/transactions"
                                    className="text-indigo-400 hover:text-indigo-300 hover:underline font-medium transition"
                                >
                                    Transaktionshistorie
                                </Link>
                                <Link
                                    href="/cp/account/request-gdpr"
                                    className="text-indigo-400 hover:text-indigo-300 hover:underline font-medium transition"
                                >
                                    Datenanforderung
                                </Link>
                                <Link
                                    href="/cp/account/delete"
                                    className="text-red-500 hover:text-red-400 hover:underline font-medium transition"
                                >
                                    Konto löschen
                                </Link>
        </div>
    );
}
