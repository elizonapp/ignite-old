"use client";

import { useState, useEffect } from "react";

export default function ProxmoxDiagnosticsPage() {
    const [diagnostics, setDiagnostics] = useState<any>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        runDiagnostics();
    }, []);

    const runDiagnostics = async () => {
        const results: any = {};

        // Test 1: Settings API
        try {
            const settingsResponse = await fetch('/api/admin/settings');
            results.settingsApi = {
                status: settingsResponse.status,
                ok: settingsResponse.ok,
                data: settingsResponse.ok ? await settingsResponse.json() : null
            };
        } catch (error) {
            results.settingsApi = {
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }

        // Test 2: Proxmox API
        try {
            const proxmoxResponse = await fetch('/api/admin/proxmox');
            results.proxmoxApi = {
                status: proxmoxResponse.status,
                ok: proxmoxResponse.ok,
                data: proxmoxResponse.ok ? await proxmoxResponse.json() : await proxmoxResponse.text()
            };
        } catch (error) {
            results.proxmoxApi = {
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }

        // Test 3: Pricing API
        try {
            const pricingResponse = await fetch('/api/admin/pricing');
            results.pricingApi = {
                status: pricingResponse.status,
                ok: pricingResponse.ok,
                data: pricingResponse.ok ? await pricingResponse.json() : await pricingResponse.text()
            };
        } catch (error) {
            results.pricingApi = {
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }

        setDiagnostics(results);
        setLoading(false);
    };

    if (loading) {
        return <div className="p-8">Diagnose wird ausgeführt...</div>;
    }

    return (
        <div className="min-h-screen bg-gray-900 text-white p-8">
            <h1 className="text-3xl font-bold mb-8">Proxmox Admin Panel Diagnose</h1>
            
            <div className="space-y-8">
                {Object.entries(diagnostics).map(([key, value]: [string, any]) => (
                    <div key={key} className="bg-gray-800 p-6 rounded-lg">
                        <h2 className="text-xl font-semibold mb-4 capitalize">{key.replace('Api', ' API')}</h2>
                        <pre className="bg-gray-900 p-4 rounded overflow-auto text-sm">
                            {JSON.stringify(value, null, 2)}
                        </pre>
                        
                        {/* Status indicator */}
                        <div className="mt-4">
                            {value.error ? (
                                <span className="px-3 py-1 bg-red-600 text-white rounded text-sm">✗ Fehler</span>
                            ) : value.ok ? (
                                <span className="px-3 py-1 bg-green-600 text-white rounded text-sm">✓ Funktioniert</span>
                            ) : (
                                <span className="px-3 py-1 bg-red-600 text-white rounded text-sm">✗ Fehler</span>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Actions */}
            <div className="mt-8 space-y-4">
                <button 
                    onClick={runDiagnostics}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded"
                >
                    Diagnose erneut ausführen
                </button>
                
                <div className="bg-yellow-900/20 border border-yellow-600/50 p-4 rounded">
                    <h3 className="text-yellow-400 font-semibold mb-2">Nächste Schritte:</h3>
                    <ul className="text-yellow-200 space-y-1">
                        <li>1. Wenn Settings API fehlschlägt: Datenbankverbindung und Settings-Tabelle prüfen</li>
                        <li>2. Wenn Proxmox API fehlschlägt: SettingsService.getProxmoxConfig() Methode prüfen</li>
                        <li>3. Wenn Pricing API fehlschlägt: Pricing-Tabelle und API-Route prüfen</li>
                        <li>4. Wenn alle APIs funktionieren: Frontend-Komponenten-Rendering und Konsolenfehler prüfen</li>
                    </ul>
                </div>
            </div>
        </div>
    );
}