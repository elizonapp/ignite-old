"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminRedirect() {
    const router = useRouter();

    useEffect(() => {
        // Redirect to the dashboard page
        router.replace('/cp/admin/dashboard');
    }, [router]);

    return (
        <div className="bg-gray-900 min-h-screen flex items-center justify-center">
            <div className="text-gray-400">Weiterleitung zum Admin-Dashboard...</div>
        </div>
    );
}