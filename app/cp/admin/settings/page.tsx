"use client";

import { useState, useEffect, useCallback } from "react";
import CPNavbar from "../../components/CPNavbar";
import Footer from "@/app/components/Footer";
import Image from "next/image";
import { 
    CogIcon, 
    CheckIcon, 
    XMarkIcon,
    ExclamationTriangleIcon,
    InformationCircleIcon
} from "@heroicons/react/24/outline";

interface Setting {
    id: string;
    key: string;
    value: string;
    type: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON' | 'SELECT' | 'MULTISELECT';
    category: string;
    label: string;
    description?: string;
    min?: number;
    max?: number;
    options?: string;
    required: boolean;
    visible: boolean;
}

export default function AdminSettingsPage() {
    // CT Image Library state
    const [images, setImages] = useState<string[]>([]);
    const [newUrl, setNewUrl] = useState("");
    const [imagesLoading, setImagesLoading] = useState(true);
    const [imagesSaving, setImagesSaving] = useState(false);
    const [settings, setSettings] = useState<Record<string, Setting[]>>({});
    const [categories, setCategories] = useState<string[]>([]);
    const [activeCategory, setActiveCategory] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [changedSettings, setChangedSettings] = useState<Record<string, any>>({});

    const fetchSettings = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const response = await fetch('/api/admin/settings');
            if (!response.ok) {
                throw new Error(`Failed to fetch settings: ${response.statusText}`);
            }

            const data = await response.json();
            setSettings(data.settings);
            setCategories(data.categories);
            
            if (data.categories.length > 0) {
                setActiveCategory(prev => prev || data.categories[0]);
            }
        } catch (err) {
            console.error('Fetch settings error:', err);
            setError(err instanceof Error ? err.message : 'Unknown error occurred');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);

    // Load CT image library
    useEffect(() => {
        const load = async () => {
            setImagesLoading(true);
            try {
                const resp = await fetch('/api/admin/proxmox/ct-image-library');
                if (resp.ok) {
                    const data = await resp.json();
                    setImages(Array.isArray(data.images) ? data.images : []);
                }
            } finally {
                setImagesLoading(false);
            }
        };
        load();
    }, []);

    const handleSettingChange = (key: string, value: any) => {
        setChangedSettings(prev => ({
            ...prev,
            [key]: value
        }));
        setSuccessMessage(null);
    };

    const saveSettings = async () => {
        if (Object.keys(changedSettings).length === 0) {
            return;
        }

        try {
            setSaving(true);
            setError(null);

            const settingsArray = Object.entries(changedSettings).map(([key, value]) => ({
                key,
                value
            }));

            const response = await fetch('/api/admin/settings', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ settings: settingsArray }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to save settings');
            }

            const result = await response.json();
            setSuccessMessage(result.message);
            setChangedSettings({});
            
            // Refresh settings to get updated values
            await fetchSettings();
        } catch (err) {
            console.error('Save settings error:', err);
            setError(err instanceof Error ? err.message : 'Unknown error occurred');
        } finally {
            setSaving(false);
        }
    };

    // Image library actions
    const addImage = async () => {
        if (!newUrl) return;
        setImagesSaving(true);
        try {
            const resp = await fetch('/api/admin/proxmox/ct-image-library', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: newUrl })
            });
            if (resp.ok) {
                setImages(prev => prev.includes(newUrl) ? prev : prev.concat([newUrl]));
                setNewUrl("");
            }
        } finally {
            setImagesSaving(false);
        }
    };

    const removeImage = async (url: string) => {
        setImagesSaving(true);
        try {
            const resp = await fetch('/api/admin/proxmox/ct-image-library', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url })
            });
            if (resp.ok) {
                setImages(prev => prev.filter(u => u !== url));
            }
        } finally {
            setImagesSaving(false);
        }
    };

    const renderSettingInput = (setting: Setting) => {
        const currentValue = changedSettings[setting.key] !== undefined 
            ? changedSettings[setting.key] 
            : setting.value;

        switch (setting.type) {
            case 'BOOLEAN':
                return (
                    <label className="flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            checked={currentValue === 'true' || currentValue === true}
                            onChange={(e) => handleSettingChange(setting.key, e.target.checked)}
                            className="sr-only"
                        />
                        <div className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${
                            (currentValue === 'true' || currentValue === true) 
                                ? 'bg-indigo-600' 
                                : 'bg-gray-600'
                        }`}>
                            <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${
                                (currentValue === 'true' || currentValue === true) 
                                    ? 'translate-x-6' 
                                    : 'translate-x-1'
                            }`} />
                        </div>
                    </label>
                );

            case 'NUMBER':
                return (
                    <input
                        type="number"
                        value={currentValue}
                        min={setting.min}
                        max={setting.max}
                        step={setting.type === 'NUMBER' ? 'any' : undefined}
                        onChange={(e) => handleSettingChange(setting.key, e.target.value)}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder={setting.description}
                    />
                );

            case 'SELECT':
                const options = setting.options ? JSON.parse(setting.options) : [];
                return (
                    <select
                        value={currentValue}
                        onChange={(e) => handleSettingChange(setting.key, e.target.value)}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                        {options.map((option: string) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                );

            case 'JSON':
                return (
                    <textarea
                        value={currentValue}
                        onChange={(e) => handleSettingChange(setting.key, e.target.value)}
                        rows={4}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-sm"
                        placeholder={setting.description}
                    />
                );

            default:
                return (
                    <input
                        type="text"
                        value={currentValue}
                        onChange={(e) => handleSettingChange(setting.key, e.target.value)}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder={setting.description}
                        minLength={setting.min}
                        maxLength={setting.max}
                    />
                );
        }
    };

    const getSettingConstraints = (setting: Setting) => {
        const constraints = [];
        if (setting.min !== null && setting.min !== undefined) {
            constraints.push(`Min: ${setting.min}`);
        }
        if (setting.max !== null && setting.max !== undefined) {
            constraints.push(`Max: ${setting.max}`);
        }
        if (setting.required) {
            constraints.push('Required');
        }
        return constraints.length > 0 ? `(${constraints.join(', ')})` : '';
    };

    return (
        <div className="bg-gray-900 min-h-screen">
            <CPNavbar />
            <div className="pt-16 px-2 sm:px-4 lg:px-8 w-full pb-16">
                <div className="mx-auto max-w-7xl">
                    {/* Header */}
                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-gray-100 mb-4 flex items-center gap-3">
                            <CogIcon className="w-8 h-8 text-indigo-400" />
                            Systemeinstellungen
                        </h1>
                        <p className="text-gray-400">Globale Systemparameter und Grenzwerte konfigurieren</p>
                    </div>

                    {/* Error/Success Messages */}
                    {error && (
                        <div className="mb-6 bg-red-900/20 border border-red-700/50 rounded-2xl p-6">
                            <div className="flex items-start gap-4">
                                <ExclamationTriangleIcon className="w-6 h-6 text-red-400 flex-shrink-0 mt-1" />
                                <div>
                                    <h3 className="text-lg font-semibold text-red-400 mb-2">Fehler</h3>
                                    <p className="text-gray-300">{error}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {successMessage && (
                        <div className="mb-6 bg-green-900/20 border border-green-700/50 rounded-2xl p-6">
                            <div className="flex items-start gap-4">
                                <CheckIcon className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
                                <div>
                                    <h3 className="text-lg font-semibold text-green-400 mb-2">Erfolg</h3>
                                    <p className="text-gray-300">{successMessage}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* CT Image Library */}
                    <div className="mb-8 bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
                        <h2 className="text-2xl font-semibold text-gray-100 mb-4">CT-Bildbibliothek</h2>
                        <p className="text-gray-400 text-sm mb-4">Globale Liste von Bild-URLs, die beim Zuweisen von Bildern zu CT-Vorlagen verfügbar sind.</p>

                        <div className="flex gap-3 mb-6">
                            <input
                                type="url"
                                value={newUrl}
                                onChange={(e) => setNewUrl(e.target.value)}
                                placeholder="https://..."
                                className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100"
                            />
                            <button
                                type="button"
                                onClick={(e) => { e.preventDefault(); addImage(); }}
                                disabled={imagesSaving || !newUrl}
                                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold"
                            >
                                {imagesSaving ? 'Speichern...' : 'Bild hinzufügen'}
                            </button>
                        </div>

                        {imagesLoading ? (
                            <div className="text-gray-400">Bilder werden geladen...</div>
                        ) : images.length === 0 ? (
                            <div className="text-gray-400">Noch keine Bilder hinzugefügt.</div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                {images.map((url) => (
                                    <div key={url} className="bg-gray-700/50 rounded-lg p-3 flex items-center gap-3">
                                        <Image src={url} alt="Preview" width={48} height={48} className="w-12 h-12 object-cover rounded border border-gray-600" />
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs text-gray-300 truncate" title={url}>{url}</div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={(e) => { e.preventDefault(); removeImage(url); }}
                                            className="text-xs bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded"
                                        >
                                            Entfernen
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Loading State */}
                    {loading ? (
                        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-8 text-center">
                            <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                            <p className="text-gray-300">Einstellungen werden geladen...</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                            {/* Categories Sidebar */}
                            <div className="lg:col-span-1">
                                <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 sticky top-20">
                                    <h2 className="text-lg font-semibold text-gray-100 mb-4">Kategorien</h2>
                                    <nav className="space-y-2">
                                        {categories.map((category) => (
                                            <button
                                                key={category}
                                                onClick={() => setActiveCategory(category)}
                                                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                                                    activeCategory === category
                                                        ? 'bg-indigo-600 text-white'
                                                        : 'text-gray-300 hover:bg-gray-700/50'
                                                }`}
                                            >
                                                {category}
                                            </button>
                                        ))}
                                    </nav>
                                </div>
                            </div>

                            {/* Settings Content */}
                            <div className="lg:col-span-3">
                                {activeCategory && settings[activeCategory] && (
                                    <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
                                        <div className="flex items-center justify-between mb-6">
                                            <h2 className="text-xl font-semibold text-gray-100">
                                                {activeCategory}
                                            </h2>
                                            {Object.keys(changedSettings).length > 0 && (
                                                <button
                                                    onClick={saveSettings}
                                                    disabled={saving}
                                                    className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-6 py-2 rounded-lg transition-colors flex items-center gap-2"
                                                >
                                                    {saving ? (
                                                        <>
                                                            <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                                                            Speichern...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <CheckIcon className="w-4 h-4" />
                                                            Änderungen speichern
                                                        </>
                                                    )}
                                                </button>
                                            )}
                                        </div>

                                        <div className="space-y-6">
                                            {settings[activeCategory].map((setting) => (
                                                <div
                                                    key={setting.key}
                                                    className={`p-4 rounded-lg border-2 transition-colors ${
                                                        changedSettings[setting.key] !== undefined
                                                            ? 'border-indigo-500/50 bg-indigo-900/10'
                                                            : 'border-gray-700/50 bg-gray-700/20'
                                                    }`}
                                                >
                                                    <div className="flex items-start justify-between gap-4 mb-3">
                                                        <div className="flex-1">
                                                            <label className="block text-sm font-semibold text-gray-100 mb-1">
                                                                {setting.label}
                                                                {setting.required && (
                                                                    <span className="text-red-400 ml-1">*</span>
                                                                )}
                                                            </label>
                                                            {setting.description && (
                                                                <p className="text-sm text-gray-400 mb-2">
                                                                    {setting.description}
                                                                </p>
                                                            )}
                                                            <div className="flex items-center gap-2 text-xs text-gray-500">
                                                                <code className="bg-gray-800 px-2 py-1 rounded">
                                                                    {setting.key}
                                                                </code>
                                                                <span className="text-gray-600">•</span>
                                                                <span>{setting.type}</span>
                                                                {getSettingConstraints(setting) && (
                                                                    <>
                                                                        <span className="text-gray-600">•</span>
                                                                        <span>{getSettingConstraints(setting)}</span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="w-64">
                                                            {renderSettingInput(setting)}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Info Box */}
                    <div className="mt-8 bg-blue-900/20 border border-blue-700/50 rounded-2xl p-6">
                        <div className="flex items-start gap-4">
                            <InformationCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0 mt-1" />
                            <div>
                                <h3 className="text-lg font-semibold text-blue-400 mb-2">Konfigurationshinweise</h3>
                                <ul className="text-gray-300 space-y-1">
                                    <li>• Änderungen werden sofort nach dem Speichern angewendet</li>
                                    <li>• Einige Einstellungen erfordern möglicherweise das Löschen des Caches, um wirksam zu werden</li>
                                    <li>• Rate-Limiting und Sicherheitseinstellungen betreffen alle Benutzer</li>
                                    <li>• VPS-Limits gelten für alle neuen Konfigurationen</li>
                                    <li>• Seien Sie vorsichtig beim Ändern von Preisparemeter</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <Footer />
        </div>
    );
}