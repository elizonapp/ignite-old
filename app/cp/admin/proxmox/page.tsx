"use client";

import { useState, useEffect, type Dispatch, type SetStateAction } from "react";
import CPNavbar from "../../components/CPNavbar";
import Footer from "@/app/components/Footer";
import Link from "next/link";
import Image from "next/image";
import { useCSRF } from "@/lib/hooks/useCSRF";
import { 
    ServerIcon, 
    CheckIcon, 
    XMarkIcon,
    ExclamationTriangleIcon,
    PlusIcon,
    TrashIcon,
    PencilIcon,
    ArrowPathIcon
} from "@heroicons/react/24/outline";

interface ProxmoxDatacenter {
    id: string;
    url: string;
    tokenId: string;
    tokenSecret?: string; // Only for create/update operations, never fetched
    hasToken?: boolean;   // Indicates if a token is configured server-side
    userRole: string;
    location: string;
    pingIp: string;
    availableTemplates?: {
        lxc: string[];
        vm: string[];
    };
    nodeTemplates?: {
        [nodeId: string]: {
            lxc?: string[];
            vm?: string[];
        };
    };
}

interface CPUFamily {
    id: string;
    cpuFamily: string;
    name: string;
    description: string;
    vmTemplates?: string[]; // VM templates assigned to this CPU family
}

function CTTemplateList({
    type,
    datacenterId,
    nodeId,
    templates,
    selectedTemplates,
    setSelectedTemplates,
    images,
    setImages,
    displayNames,
    setDisplayNames
}: {
    type: 'ct' | 'vm';
    datacenterId: string;
    nodeId: string;
    templates: string[];
    selectedTemplates: Set<string>;
    setSelectedTemplates: Dispatch<SetStateAction<Set<string>>>;
    images: Record<string, string>;
    setImages: Dispatch<SetStateAction<Record<string, string>>>;
    displayNames: Record<string, string>;
    setDisplayNames: Dispatch<SetStateAction<Record<string, string>>>;
}) {
    // Images are controlled by parent modal; single save button in modal handles templates and images together

    if (!templates || templates.length === 0) {
        return (
            <div className="text-center py-8">
                        <p className="text-gray-400 mb-2">Keine {type.toUpperCase()}-Vorlagen gefunden</p>
                        <p className="text-sm text-gray-500">
                            {type === 'ct' ? 'Importieren Sie zuerst CT-Vorlagen zu diesem Knoten' : 'Erstellen Sie zuerst VM-Vorlagen auf diesem Knoten'}
                        </p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {templates.map((template, index) => (
                <div key={index} className="p-4 bg-gray-700/50 rounded-lg">
                    <div className="flex items-center gap-3 mb-3">
                        <input
                            type="checkbox"
                            id={`template-${index}`}
                            checked={selectedTemplates.has(template)}
                            onChange={(e) => {
                                setSelectedTemplates(prev => {
                                    const next = new Set(prev)
                                    if (e.target.checked) next.add(template)
                                    else next.delete(template)
                                    return next
                                })
                            }}
                            className="w-4 h-4 text-blue-600 bg-gray-600 border-gray-500 rounded focus:ring-blue-500"
                        />
                        <label 
                            htmlFor={`template-${index}`} 
                            className="text-gray-100 text-sm cursor-pointer flex-1"
                        >
                            <div className="font-mono text-xs text-gray-400 mb-1">{template}</div>
                        </label>
                        <div className="flex gap-2">
                            <span className={`px-2 py-1 rounded text-xs ${
                                type === 'ct' 
                                    ? 'bg-green-600/20 text-green-400' 
                                    : 'bg-blue-600/20 text-blue-400'
                            }`}>
                                {type.toUpperCase()}
                            </span>
                        </div>
                    </div>
                    
                    {type === 'ct' && (
                        <div className="space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-gray-300 mb-1">
                                    Anzeigename
                                </label>
                                <input
                                    type="text"
                                    value={displayNames[template] || ''}
                                    onChange={(e) => setDisplayNames(prev => ({ 
                                        ...prev, 
                                        [template]: e.target.value 
                                    }))}
                                    placeholder="z.B. Ubuntu 25.04 LTS"
                                    className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-gray-100 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-300 mb-1">
                                    Vorlagen-Bild
                                </label>
                                <CTImagePicker
                                    value={images[template] || ''}
                                    onChange={(url) => setImages(prev => ({ ...prev, [template]: url }))}
                                />
                            </div>
                        </div>
                    )}
                </div>
            ))}
            {/* Einzelner Speichern-Button ist in der Modal-Fußzeile */}
        </div>
    );
}

function CTImagePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
    const { secureRequest } = useCSRF();
    const [library, setLibrary] = useState<string[]>([]);
    const [inputUrl, setInputUrl] = useState<string>("");
    const [adding, setAdding] = useState(false);

    useEffect(() => {
        let active = true;
        const load = async () => {
            try {
                const resp = await fetch('/api/admin/proxmox/ct-image-library');
                if (!active) return;
                if (resp.ok) {
                    const data = await resp.json();
                    setLibrary(Array.isArray(data.images) ? data.images : []);
                }
            } catch {}
        };
        load();
        return () => { active = false; };
    }, []);

    const addImage = async () => {
        if (!inputUrl) return;
        try {
            setAdding(true);
            const resp = await secureRequest('/api/admin/proxmox/ct-image-library', {
                method: 'POST',
                body: JSON.stringify({ url: inputUrl })
            });
            if (resp.ok) {
                setLibrary(prev => prev.includes(inputUrl) ? prev : prev.concat([inputUrl]));
                onChange(inputUrl);
                setInputUrl("");
            }
        } finally {
            setAdding(false);
        }
    };

    return (
        <div className="flex items-center gap-3 flex-1">
            <select
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                className="min-w-48 bg-gray-600 border border-gray-500 rounded px-3 py-2 text-gray-100"
            >
                <option value="">Kein Bild</option>
                {library.map((url) => (
                    <option key={url} value={url}>{url}</option>
                ))}
            </select>
            {/* URL-Eingabe entfernt auf Anfrage; Bilder können global anderswo hinzugefügt werden */}
            {value && (
                <Image src={value} alt="Vorschau" width={40} height={40} className="w-10 h-10 object-cover rounded border border-gray-600" />
            )}
        </div>
    );
}
function NodeCloneTemplateSelector({ datacenterId, nodeId, templates }: { datacenterId: string; nodeId: string; templates: string[] }) {
    const { secureRequest } = useCSRF();
    const [selected, setSelected] = useState<string>("");
    const [saving, setSaving] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [savedDisplay, setSavedDisplay] = useState<string>("");

    useEffect(() => {
        let active = true;
        const load = async () => {
            try {
                const resp = await fetch(`/api/admin/proxmox/node-clone-template?datacenterId=${encodeURIComponent(datacenterId)}&nodeId=${encodeURIComponent(nodeId)}`);
                if (!active) return;
                if (resp.ok) {
                    const data = await resp.json();
                    const val = data.template || "";
                    setSelected(val);
                    setSavedDisplay(val);
                }
            } catch {}
            setLoaded(true);
        };
        load();
        return () => { active = false; };
    }, [datacenterId, nodeId]);

    const onSave = async () => {
        try {
            setSaving(true);
            const resp = await secureRequest('/api/admin/proxmox/node-clone-template', {
                method: 'PUT',
                body: JSON.stringify({ datacenterId, nodeId, template: selected })
            });
            if (!resp.ok) {
                const txt = await resp.text();
                console.error('Failed to save node clone template', txt);
            }
            setSavedDisplay(selected);
        } finally {
            setSaving(false);
        }
    };

    const options = (() => {
        if (!selected) return templates;
        return templates.includes(selected) ? templates : [selected + ' (saved, not currently found)'].concat(templates);
    })();

    return (
        <div className="flex flex-col gap-2">
            {savedDisplay && (
                <div className="text-xs text-gray-400">Gespeichert: <span className="text-gray-200">{savedDisplay}</span></div>
            )}
            <div className="flex items-center gap-4">
            <select
                value={selected}
                onChange={(e) => setSelected(e.target.value.replace(' (saved, not currently found)', ''))}
                className="bg-gray-600 border border-gray-500 rounded px-3 py-2 text-gray-100 focus:ring-indigo-500 min-w-64"
                disabled={!loaded}
            >
                <option value="">Lokale VM-Vorlage auswählen</option>
                {options.map((t) => (
                    <option key={t} value={t}>{t}</option>
                ))}
            </select>
            <button
                type="button"
                onClick={(e) => { e.preventDefault(); onSave(); }}
                disabled={saving}
                className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
            >
                {saving ? 'Speichern...' : 'Speichern'}
            </button>
            </div>
        </div>
    );
}

export default function ProxmoxConfigPage() {
    const { secureRequest } = useCSRF();
    const [datacenters, setDatacenters] = useState<ProxmoxDatacenter[]>([]);
    const [serverAssignments, setServerAssignments] = useState<Record<string, string>>({});
    const [cpuFamilies, setCpuFamilies] = useState<CPUFamily[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [editingDatacenter, setEditingDatacenter] = useState<ProxmoxDatacenter | null>(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showTemplateModal, setShowTemplateModal] = useState(false);
    const [templateModalData, setTemplateModalData] = useState<{
        datacenterId: string;
        nodeId: string;
        type: 'ct' | 'vm';
        availableTemplates: string[];
    } | null>(null);
    const [selectedTemplates, setSelectedTemplates] = useState<Set<string>>(new Set());
    const [templateModalImages, setTemplateModalImages] = useState<Record<string, string>>({});
    const [templateModalDisplayNames, setTemplateModalDisplayNames] = useState<Record<string, string>>({});
    const [templateDisplayNames, setTemplateDisplayNames] = useState<Record<string, string>>({});
    const [showDisplayNamesModal, setShowDisplayNamesModal] = useState(false);
    const [availableTemplates, setAvailableTemplates] = useState<string[]>([]);
    const [newTemplateId, setNewTemplateId] = useState('');
    const [newTemplateName, setNewTemplateName] = useState('');

    useEffect(() => {
        fetchConfiguration();
        fetchCPUFamilies();
        fetchTemplateDisplayNames();
    }, []);

    const fetchTemplateDisplayNames = async () => {
        try {
            const response = await fetch('/api/admin/proxmox/template-display-names');
            if (response.ok) {
                const data = await response.json();
                setTemplateDisplayNames(data.displayNames || {});
            }
        } catch (error) {
            console.error('Error fetching template display names:', error);
        }
    };

    const fetchAvailableTemplates = async () => {
        try {
            const allTemplates = new Set<string>();
            
            // Get templates from all datacenters
            for (const datacenter of datacenters) {
                if (datacenter.nodeTemplates) {
                    for (const nodeId in datacenter.nodeTemplates) {
                        const nodeTemplates = datacenter.nodeTemplates[nodeId];
                        if (nodeTemplates.lxc) {
                            nodeTemplates.lxc.forEach(template => {
                                if (!template.includes('(toClone)')) {
                                    allTemplates.add(template);
                                }
                            });
                        }
                    }
                }
            }
            
            setAvailableTemplates(Array.from(allTemplates).sort());
        } catch (error) {
            console.error('Error fetching available templates:', error);
        }
    };

    const addTemplateDisplayName = () => {
        if (newTemplateId && newTemplateName) {
            setTemplateDisplayNames(prev => ({
                ...prev,
                [newTemplateId]: newTemplateName
            }));
            setNewTemplateId('');
            setNewTemplateName('');
        }
    };

    const saveTemplateDisplayNames = async () => {
        try {
            setSaving(true);
            const response = await secureRequest('/api/admin/proxmox/template-display-names', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ displayNames: templateDisplayNames })
            });

            if (response.ok) {
                setSuccessMessage('Template display names saved successfully');
                setShowDisplayNamesModal(false);
            } else {
                const errorData = await response.json();
                setError(errorData.error || 'Failed to save template display names');
            }
        } catch (error) {
            console.error('Error saving template display names:', error);
            setError('Failed to save template display names');
        } finally {
            setSaving(false);
        }
    };

    const fetchConfiguration = async () => {
        try {
            setLoading(true);
            setError(null);
            console.log('🔧 Fetching Proxmox configuration...');
            
            const response = await fetch('/api/admin/proxmox');
            console.log('🔧 Proxmox API response:', response.status, response.ok);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('🔧 Proxmox API error:', errorText);
                throw new Error(`Failed to fetch Proxmox configuration (${response.status}): ${errorText}`);
            }
            const data = await response.json();
            console.log('🔧 Proxmox configuration data:', data);
            
            setDatacenters(data.datacenters || []);
            setServerAssignments(data.serverAssignments || {});
            console.log('🔧 Set datacenters:', data.datacenters?.length || 0);
            console.log('🔧 Set server assignments:', Object.keys(data.serverAssignments || {}).length);
        } catch (error) {
            console.error('🔧 Fetch configuration error:', error);
            setError(error instanceof Error ? error.message : 'Failed to fetch configuration');
        } finally {
            setLoading(false);
        }
    };

    const fetchCPUFamilies = async () => {
        try {
            console.log('🔧 Fetching CPU families...');
            const response = await fetch('/api/admin/pricing');
            console.log('🔧 Pricing API response:', response.status, response.ok);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('🔧 Pricing API error:', errorText);
                throw new Error(`Failed to fetch CPU families (${response.status}): ${errorText}`);
            }
            const data = await response.json();
            console.log('🔧 Pricing data:', data);
            
            // Get CPU family VM template assignments
            const configResponse = await fetch('/api/admin/settings?category=Proxmox Configuration');
            if (configResponse.ok) {
                const configData = await configResponse.json();
                const cpuFamilyTemplates = configData.settings?.['Proxmox Configuration']?.find(
                    (s: any) => s.key === 'proxmox.cpu_family_templates'
                )?.value;
                
                if (cpuFamilyTemplates) {
                    const parsedTemplates = JSON.parse(cpuFamilyTemplates);
                    console.log('🔧 CPU family templates:', parsedTemplates);
                    
                    // Merge CPU families with their assigned templates
                    const familiesWithTemplates = (data.pricingPlans || []).map((family: any) => ({
                        ...family,
                        vmTemplates: parsedTemplates[family.cpuFamily] ? [parsedTemplates[family.cpuFamily]] : []
                    }));
                    
                    setCpuFamilies(familiesWithTemplates);
                } else {
                    setCpuFamilies(data.pricingPlans || []);
                }
            } else {
                setCpuFamilies(data.pricingPlans || []);
            }
            
            console.log('🔧 Set CPU families:', data.pricingPlans?.length || 0);
        } catch (error) {
            console.error('🔧 Failed to fetch CPU families:', error);
            // Don't set error here, just log it - CPU families are not critical for basic functionality
        }
    };

    const testPermissions = async (datacenterId: string) => {
        try {
            setSaving(true);
            setError(null);
            console.log('🔍 Teste Proxmox-Berechtigungen für:', datacenterId);
            
            const response = await secureRequest('/api/admin/proxmox/debug-permissions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ datacenterId })
            });
            
            console.log('🔍 Berechtigungstest API-Antwort:', response.status, response.ok);
            
            if (!response.ok) {
                let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.error || errorMessage;
                } catch (jsonError) {
                    console.warn('Konnte Fehlerantwort nicht als JSON parsen:', jsonError);
                }
                throw new Error(`Berechtigungstest fehlgeschlagen (${response.status}): ${errorMessage}`);
            }
            
            const data = await response.json();
            console.log('🔍 Berechtigungstest-Daten erhalten:', data);
            
            let message = 'Berechtigungstest abgeschlossen! ';
            if (data.permissionTest.connection) {
                message += `✅ Verbindung erfolgreich. `;
                message += `Knoten: ${data.permissionTest.nodes.join(', ')}. `;
                
                let totalErrors = 0;
                const accessibleServices = [];
                
                for (const [nodeId, permissions] of Object.entries(data.permissionTest.permissions)) {
                    const nodePerms = permissions as any;
                    if (nodePerms.storage.accessible) accessibleServices.push(`${nodeId}:Storage`);
                    else totalErrors++;
                    if (nodePerms.lxc.accessible) accessibleServices.push(`${nodeId}:LXC`);
                    else totalErrors++;
                    if (nodePerms.qemu.accessible) accessibleServices.push(`${nodeId}:QEMU`);
                    else totalErrors++;
                }
                
                message += `Zugriff: ${accessibleServices.join(', ')}. `;
                if (totalErrors > 0) {
                    message += `Fehler: ${totalErrors}.`;
                }
            } else {
                message += '❌ Verbindung fehlgeschlagen.';
            }
            
            setSuccessMessage(message);
            setTimeout(() => setSuccessMessage(null), 10000);
            
        } catch (error) {
            console.error('❌ Berechtigungstest-Fehler:', error);
            setError(error instanceof Error ? error.message : 'Fehler beim Testen der Berechtigungen');
        } finally {
            setSaving(false);
        }
    };

    const testDebugEndpoint = async () => {
        try {
            console.log('🧪 Teste Debug-Endpunkt...');
            const response = await fetch('/api/admin/proxmox/debug-response');
            console.log('🧪 Debug-Endpunkt Antwort:', response.status, response.ok);
            
            if (response.ok) {
                const data = await response.json();
                console.log('🧪 Debug-Endpunkt Daten:', data);
                setSuccessMessage('Debug-Endpunkt funktioniert korrekt!');
            } else {
                setError('Debug-Endpunkt Fehler: ' + response.status);
            }
        } catch (error) {
            console.error('❌ Debug-Endpunkt-Fehler:', error);
            setError('Debug-Endpunkt Fehler: ' + (error instanceof Error ? error.message : 'Unbekannter Fehler'));
        }
    };

    const testConnection = async (datacenterId: string) => {
        try {
            setSaving(true);
            setError(null);
            console.log('🧪 Starte Verbindungstest für:', datacenterId);
            
            const response = await secureRequest('/api/admin/proxmox/test-connection', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ datacenterId })
            });
            
            console.log('🧪 Verbindungstest API-Antwort:', response.status, response.ok);
            
            if (!response.ok) {
                let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.error || errorMessage;
                } catch (jsonError) {
                    console.warn('Konnte Fehlerantwort nicht als JSON parsen:', jsonError);
                    try {
                        const errorText = await response.text();
                        if (errorText) {
                            errorMessage = errorText;
                        }
                    } catch (textError) {
                        console.warn('Konnte Fehlerantwort auch nicht als Text lesen:', textError);
                    }
                }
                console.error('🧪 Verbindungstest API-Fehler:', errorMessage);
                throw new Error(`Verbindungstest fehlgeschlagen (${response.status}): ${errorMessage}`);
            }
            
            let data;
            try {
                data = await response.json();
                console.log('🧪 Verbindungstest-Daten erhalten:', data);
            } catch (jsonError) {
                console.error('❌ Fehler beim Parsen der JSON-Antwort:', jsonError);
                throw new Error('Ungültige Antwort vom Server - JSON-Parsing fehlgeschlagen');
            }
            
            let message = 'Verbindungstest abgeschlossen! ';
            if (data.connectionTest.connection) {
                message += `✅ Verbindung erfolgreich. `;
                message += `Knoten gefunden: ${data.connectionTest.nodes.join(', ')}. `;
                
                let totalLxc = 0;
                let totalVm = 0;
                for (const [nodeId, templates] of Object.entries(data.connectionTest.templates)) {
                    totalLxc += (templates as any).lxc.length;
                    totalVm += (templates as any).vm.length;
                }
                message += `Templates gefunden: ${totalLxc} CT, ${totalVm} VM.`;
                
                if (data.connectionTest.errors.length > 0) {
                    message += ` Warnungen: ${data.connectionTest.errors.length}.`;
                }
            } else {
                message += '❌ Verbindung fehlgeschlagen.';
                if (data.connectionTest.errors.length > 0) {
                    message += ` Fehler: ${data.connectionTest.errors.join('; ')}`;
                }
            }
            
            setSuccessMessage(message);
            setTimeout(() => setSuccessMessage(null), 10000);
            
        } catch (error) {
            console.error('❌ Verbindungstest-Fehler:', error);
            setError(error instanceof Error ? error.message : 'Fehler beim Testen der Verbindung');
        } finally {
            setSaving(false);
        }
    };

    const refreshTemplates = async (datacenterId: string) => {
        try {
            setSaving(true);
            setError(null);
            console.log('🔄 Starte neue Template-Refresh-Funktion für:', datacenterId);
            
            const response = await secureRequest('/api/admin/proxmox/templates-new', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ datacenterId })
            });
            
            console.log('🔄 Template-Refresh API-Antwort:', response.status, response.ok);
            
            if (!response.ok) {
                let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.error || errorMessage;
                } catch (jsonError) {
                    console.warn('Konnte Fehlerantwort nicht als JSON parsen:', jsonError);
                    // Versuche Text zu lesen
                    try {
                        const errorText = await response.text();
                        if (errorText) {
                            errorMessage = errorText;
                        }
                    } catch (textError) {
                        console.warn('Konnte Fehlerantwort auch nicht als Text lesen:', textError);
                    }
                }
                console.error('🔄 Template-Refresh API-Fehler:', errorMessage);
                throw new Error(`Fehler beim Aktualisieren der Vorlagen (${response.status}): ${errorMessage}`);
            }
            
            let data;
            try {
                data = await response.json();
                console.log('🔄 Template-Refresh-Daten erhalten:', data);
            } catch (jsonError) {
                console.error('❌ Fehler beim Parsen der JSON-Antwort:', jsonError);
                throw new Error('Ungültige Antwort vom Server - JSON-Parsing fehlgeschlagen');
            }
            
            // Datacenter mit neuen per-Node-Templates aktualisieren
            setDatacenters(prev => prev.map(dc => 
                dc.id === datacenterId 
                    ? { ...dc, nodeTemplates: data.nodeTemplates }
                    : dc
            ));
            
            // Konfiguration aktualisieren um aktualisierte Server-Zuweisungen zu erhalten
            await fetchConfiguration();
            
            let message = data.message || 'Vorlagen erfolgreich aktualisiert!';
            if (data.totalTemplates) {
                message += ` Gefunden: ${data.totalTemplates.lxc} CT-Vorlagen und ${data.totalTemplates.vm} VM-Vorlagen.`;
            }
            if (data.newNodes > 0) {
                message += ` ${data.newNodes} neue Knoten entdeckt, die CPU-Familien-Zuweisung benötigen.`;
            }
            if (data.discoveredNodes) {
                message += ` Gesamt Knoten: ${data.discoveredNodes}.`;
            }
            
            console.log('✅ Template-Refresh erfolgreich abgeschlossen');
            setSuccessMessage(message);
            
            // Zusätzlich: Verfügbare Templates für Benutzerauswahl aktualisieren
            await fetchAvailableTemplates();
            
            setTimeout(() => setSuccessMessage(null), 8000);
        } catch (error) {
            console.error('❌ Template-Refresh-Fehler:', error);
            setError(error instanceof Error ? error.message : 'Fehler beim Aktualisieren der Vorlagen');
        } finally {
            setSaving(false);
        }
    };

    const handleSaveDatacenters = async () => {
        try {
            setSaving(true);
            setError(null);
            setSuccessMessage(null);

            const response = await secureRequest('/api/admin/proxmox', {
                method: 'PUT',
                body: JSON.stringify({ datacenters }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to save datacenters');
            }

            setSuccessMessage('Datacenters updated successfully!');
            setTimeout(() => setSuccessMessage(null), 3000);
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Failed to save datacenters');
        } finally {
            setSaving(false);
        }
    };

    const handleSaveServerAssignments = async () => {
        try {
            setSaving(true);
            setError(null);
            setSuccessMessage(null);

            const response = await secureRequest('/api/admin/proxmox/server-assignments', {
                method: 'POST',
                body: JSON.stringify({ serverAssignments }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to save server assignments');
            }

            setSuccessMessage('Server assignments updated successfully!');
            setTimeout(() => setSuccessMessage(null), 3000);
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Failed to save server assignments');
        } finally {
            setSaving(false);
        }
    };

    const addDatacenter = () => {
        const newDatacenter: ProxmoxDatacenter = {
            id: `dc_${Date.now()}`,
            url: '',
            tokenId: '',
            tokenSecret: '',
            userRole: 'PVEVMUser',
            location: '',
            pingIp: ''
        };
        setEditingDatacenter(newDatacenter);
        setShowAddModal(true);
    };

    const saveDatacenter = async () => {
        if (editingDatacenter) {
            try {
                setSaving(true);
                setError(null);
                
                // Update local state first
                const existingIndex = datacenters.findIndex(dc => dc.id === editingDatacenter.id);
                let updatedDatacenters;
                
                if (existingIndex >= 0) {
                    updatedDatacenters = [...datacenters];
                    updatedDatacenters[existingIndex] = editingDatacenter;
                } else {
                    updatedDatacenters = [...datacenters, editingDatacenter];
                }
                
                setDatacenters(updatedDatacenters);
                
                // Save to server immediately
                const response = await secureRequest('/api/admin/proxmox', {
                    method: 'PUT',
                    body: JSON.stringify({ datacenters: updatedDatacenters }),
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || 'Failed to save datacenter');
                }

                setSuccessMessage(editingDatacenter.id.startsWith('dc_') ? 'Datacenter added successfully!' : 'Datacenter updated successfully!');
                setTimeout(() => setSuccessMessage(null), 3000);
                
                setEditingDatacenter(null);
                setShowAddModal(false);
            } catch (error) {
                setError(error instanceof Error ? error.message : 'Failed to save datacenter');
                // Revert local state on error
                await fetchConfiguration();
            } finally {
                setSaving(false);
            }
        }
    };

    const removeDatacenter = async (id: string) => {
        try {
            setSaving(true);
            setError(null);
            
            const updatedDatacenters = datacenters.filter(dc => dc.id !== id);
            setDatacenters(updatedDatacenters);
            
            // Save to server immediately
            const response = await secureRequest('/api/admin/proxmox', {
                method: 'PUT',
                body: JSON.stringify({ datacenters: updatedDatacenters }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to remove datacenter');
            }

            setSuccessMessage('Datacenter removed successfully!');
            setTimeout(() => setSuccessMessage(null), 3000);
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Failed to remove datacenter');
            // Revert local state on error
            await fetchConfiguration();
        } finally {
            setSaving(false);
        }
    };

    const openTemplateModal = async (datacenterId: string, nodeId: string, type: 'ct' | 'vm') => {
        const datacenter = datacenters.find(dc => dc.id === datacenterId);
        const availableTemplates = datacenter?.nodeTemplates?.[nodeId]?.[type === 'ct' ? 'lxc' : 'vm'] || [];
        
        setTemplateModalData({
            datacenterId,
            nodeId,
            type,
            availableTemplates
        });
        // Load previously saved user templates for this node/type so UI reflects persisted state
        try {
            const resp = await fetch(`/api/admin/proxmox/user-templates?datacenterId=${encodeURIComponent(datacenterId)}&nodeId=${encodeURIComponent(nodeId)}`);
            if (resp.ok) {
                const data = await resp.json();
                const saved = type === 'ct' ? (data.templates?.lxc || []) : (data.templates?.vm || []);
                setSelectedTemplates(new Set(saved));
            } else {
                setSelectedTemplates(new Set());
            }
        } catch {
            setSelectedTemplates(new Set());
        }
        // Load existing CT template images if applicable
        try {
            if (type === 'ct') {
                const imgResp = await fetch(`/api/admin/proxmox/ct-template-images?datacenterId=${encodeURIComponent(datacenterId)}&nodeId=${encodeURIComponent(nodeId)}`);
                if (imgResp.ok) {
                    const data = await imgResp.json();
                    setTemplateModalImages(data.images || {});
                } else {
                    setTemplateModalImages({});
                }
                
                // Load existing display names
                const displayNamesResp = await fetch('/api/admin/proxmox/template-display-names');
                if (displayNamesResp.ok) {
                    const data = await displayNamesResp.json();
                    setTemplateModalDisplayNames(data.displayNames || {});
                } else {
                    setTemplateModalDisplayNames({});
                }
            } else {
                setTemplateModalImages({});
                setTemplateModalDisplayNames({});
            }
        } catch {
            setTemplateModalImages({});
            setTemplateModalDisplayNames({});
        }
        setShowTemplateModal(true);
    };

    const handleSaveCpuFamilyTemplates = async (specificCpuFamily?: string) => {
        try {
            setSaving(true);
            setError(null);
            
            console.log('🔧 Saving CPU Family VM Templates:', specificCpuFamily ? `for ${specificCpuFamily}` : 'all families');
            console.log('🔧 Current CPU families state:', cpuFamilies);
            
            // Create a clean mapping of CPU family to VM template
            const templateMapping = cpuFamilies.reduce((acc, family) => {
                if (family.vmTemplates && family.vmTemplates.length > 0) {
                    acc[family.cpuFamily] = family.vmTemplates[0];
                }
                return acc;
            }, {} as Record<string, string>);
            
            console.log('🔧 Template mapping to save:', templateMapping);
            
            // Save CPU family template assignments to settings
            const response = await secureRequest('/api/admin/proxmox/cpu-family-templates', {
                method: 'PUT',
                body: JSON.stringify({
                    mapping: templateMapping
                }),
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('🔧 Save response error:', errorText);
                throw new Error(`Failed to save CPU family templates (${response.status}): ${errorText}`);
            }
            
            const responseData = await response.json();
            console.log('🔧 Save response data:', responseData);
            
            setSuccessMessage('CPU family VM templates saved successfully!');
            
            // Refresh CPU families to get updated data from the server
            await fetchCPUFamilies();
            
            // Clear the success message after 5 seconds
            setTimeout(() => {
                setSuccessMessage(null);
            }, 5000);
            
        } catch (error) {
            console.error('🔧 Error saving CPU family templates:', error);
            setError(error instanceof Error ? error.message : 'Failed to save CPU family templates');
            
            // Clear error message after 10 seconds
            setTimeout(() => {
                setError(null);
            }, 10000);
        } finally {
            setSaving(false);
        }
    };

    const handleTemplateSelection = async (selectedTemplates: string[]) => {
        if (!templateModalData) return;
        
        try {
            setSaving(true);
            setError(null);
            
            console.log('🔧 Saving template selection:', {
                ...templateModalData,
                selectedTemplates
            });
            
            // This would call an API to save which templates are available for user selection
            const response = await secureRequest('/api/admin/proxmox/user-templates', {
                method: 'PUT',
                body: JSON.stringify({
                    datacenterId: templateModalData.datacenterId,
                    nodeId: templateModalData.nodeId,
                    type: templateModalData.type,
                    selectedTemplates
                })
            });
            
            if (!response.ok) {
                throw new Error('Failed to save template selection');
            }
            
            // If CT, also persist images and display names in the same action
            if (templateModalData.type === 'ct') {
                const imgSave = await secureRequest('/api/admin/proxmox/ct-template-images', {
                    method: 'PUT',
                    body: JSON.stringify({
                        datacenterId: templateModalData.datacenterId,
                        nodeId: templateModalData.nodeId,
                        images: templateModalImages
                    })
                });
                if (!imgSave.ok) {
                    const txt = await imgSave.text();
                    console.error('Failed to save CT template images', txt);
                }

                // Save display names for selected templates
                const displayNamesToSave = Object.fromEntries(
                    Object.entries(templateModalDisplayNames).filter(([template]) => 
                        selectedTemplates.includes(template)
                    )
                );

                if (Object.keys(displayNamesToSave).length > 0) {
                    const displayNamesResp = await secureRequest('/api/admin/proxmox/template-display-names', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            displayNames: {
                                ...templateDisplayNames,
                                ...displayNamesToSave
                            }
                        })
                    });

                    if (!displayNamesResp.ok) {
                        const errorData = await displayNamesResp.json();
                        console.error('Failed to save template display names', errorData);
                    }
                }
            }
            
            setSuccessMessage(`Template selection saved for ${templateModalData.nodeId}`);
            setTimeout(() => setSuccessMessage(null), 5000);
            setShowTemplateModal(false);
            setTemplateModalData(null);
        } catch (error) {
            console.error('🔧 Template selection error:', error);
            setError(error instanceof Error ? error.message : 'Failed to save template selection');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800">
                <CPNavbar />
                <div className="flex items-center justify-center min-h-screen">
                    <div className="text-center">
                        <div className="text-white text-xl mb-4">Proxmox-Konfiguration wird geladen...</div>
                        <div className="text-gray-400 text-sm">Falls dies zu lange dauert, überprüfen Sie die API-Endpunkte und Datenbankverbindung</div>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800">
            <CPNavbar />
            
            <div className="max-w-6xl mx-auto px-6 py-8">
                {/* Debug Panel */}
                {process.env.NODE_ENV === 'development' && (
                    <div className="bg-gray-800/50 border border-blue-500/50 rounded-lg p-4 mb-6 text-sm">
                        <h3 className="text-blue-400 font-semibold mb-2">🔧 Debug-Informationen</h3>
                        <div className="grid grid-cols-2 gap-4 text-gray-300">
                            <div>
                                <strong>Rechenzentren:</strong> {datacenters.length} geladen
                                <br />
                                <strong>Server-Zuweisungen:</strong> {Object.keys(serverAssignments).length} Server
                                <br />
                                <strong>CPU-Familien:</strong> {cpuFamilies.length} geladen
                            </div>
                            <div>
                                <strong>Laden:</strong> {loading ? 'Ja' : 'Nein'}
                                <br />
                                <strong>Speichern:</strong> {saving ? 'Ja' : 'Nein'}
                                <br />
                                <strong>Fehler:</strong> {error ? 'Ja' : 'Nein'}
                            </div>
                        </div>
                    </div>
                )}
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-100">Proxmox-Konfiguration</h1>
                        <p className="text-gray-400">Verwalten Sie Proxmox-Rechenzentren und Server-Zuweisungen</p>
                        {process.env.NODE_ENV === 'development' && (
                            <button
                                onClick={testDebugEndpoint}
                                className="mt-2 px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded"
                            >
                                🧪 Debug-Endpunkt testen
                            </button>
                        )}
                    </div>
                    <Link 
                        href="/cp/admin"
                        className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                    >
                        ← Zurück zur Verwaltung
                    </Link>
                </div>

                {/* Messages */}
                {error && (
                    <div className="bg-red-600/20 border border-red-500/50 rounded-lg p-4 mb-6">
                        <div className="flex items-center">
                            <ExclamationTriangleIcon className="w-5 h-5 text-red-400 mr-2" />
                            <div>
                                <span className="text-red-100 font-medium">Fehler: </span>
                                <span className="text-red-200">{error}</span>
                                <div className="text-red-300 text-sm mt-1">
                                    Überprüfen Sie die Browser-Konsole für weitere Details oder besuchen Sie die <a href="/cp/admin/proxmox-diagnostics" className="underline">Diagnose-Seite</a>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {successMessage && (
                    <div className="bg-green-600/20 border border-green-500/50 rounded-lg p-4 mb-6">
                        <div className="flex items-center">
                            <CheckIcon className="w-5 h-5 text-green-400 mr-2" />
                            <span className="text-green-100">{successMessage}</span>
                        </div>
                    </div>
                )}

                {/* Datacenters Section */}
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 mb-8">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl font-semibold text-gray-100">Rechenzentren</h2>
                        <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); addDatacenter(); }}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                        >
                            <PlusIcon className="w-4 h-4" />
                            Rechenzentrum hinzufügen
                        </button>
                    </div>

                    <div className="space-y-4">
                        {datacenters.map((datacenter) => (
                            <div key={datacenter.id} className="bg-gray-700/50 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                        <h3 className="text-lg font-medium text-gray-100">{datacenter.id}</h3>
                                        <p className="text-gray-400">{datacenter.location} - {datacenter.url}</p>
                                        <div className="mt-2 space-y-1">
                                            {datacenter.nodeTemplates && Object.keys(datacenter.nodeTemplates).length > 0 ? (
                                                Object.entries(datacenter.nodeTemplates).map(([nodeId, templates]: [string, any]) => (
                                                    <div key={nodeId} className="text-sm text-gray-500 pl-4 border-l-2 border-gray-600 mb-2">
                                                        <div className="font-medium text-gray-400">{nodeId}:</div>
                                                        <div className="text-xs text-gray-500 ml-2">
                                                            LXC-Vorlagen: {templates.lxc?.length || 0} | VM-Vorlagen: {templates.vm?.length || 0}
                                                        </div>
                                                        {templates.lxc?.length > 0 && (
                                                            <div className="text-xs text-green-400 ml-2">✓ {templates.lxc.length} CT-Vorlagen verfügbar</div>
                                                        )}
                                                    </div>
                                                ))
                                            ) : (
                                                <p className="text-sm text-yellow-500">Keine Knoten-Vorlagen geladen - klicken Sie auf Aktualisieren zum Importieren</p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={(e) => { e.preventDefault(); testPermissions(datacenter.id) }}
                                            disabled={saving}
                                            className="p-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 rounded-lg"
                                            title="API-Berechtigungen testen"
                                        >
                                            <ExclamationTriangleIcon className="w-4 h-4 text-white" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={(e) => { e.preventDefault(); testConnection(datacenter.id) }}
                                            disabled={saving}
                                            className="p-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 rounded-lg"
                                            title="Verbindung und verfügbare Templates testen"
                                        >
                                            <CheckIcon className="w-4 h-4 text-white" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={(e) => { e.preventDefault(); refreshTemplates(datacenter.id) }}
                                            disabled={saving}
                                            className="p-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 rounded-lg"
                                            title="Vorlagen importieren/aktualisieren"
                                        >
                                            <ArrowPathIcon className={`w-4 h-4 text-white ${saving ? 'animate-spin' : ''}`} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                setEditingDatacenter(datacenter);
                                                setShowAddModal(true);
                                            }}
                                            className="p-2 bg-gray-600 hover:bg-gray-500 rounded-lg"
                                        >
                                            <PencilIcon className="w-4 h-4 text-gray-300" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={(e) => { e.preventDefault(); removeDatacenter(datacenter.id) }}
                                            className="p-2 bg-red-600 hover:bg-red-700 rounded-lg"
                                        >
                                            <TrashIcon className="w-4 h-4 text-white" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-end mt-6">
                        <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); handleSaveDatacenters(); }}
                            disabled={saving}
                            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
                        >
                            {saving ? 'Speichern...' : 'Rechenzentren speichern'}
                        </button>
                    </div>
                </div>

                {/* Template Display Names Management */}
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 mb-8">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-2xl font-semibold text-gray-100">Vorlagen-Anzeigenamen</h2>
                            <p className="text-gray-400 text-sm mt-1">
                                Passen Sie an, wie Vorlagennamen Benutzern im VPS-Konfigurator angezeigt werden
                            </p>
                        </div>
                        <button
                            onClick={() => setShowDisplayNamesModal(true)}
                            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center gap-2"
                        >
                            <PencilIcon className="w-5 h-5" />
                            Namen verwalten
                        </button>
                    </div>
                    
                    <div className="text-sm text-gray-400">
                        {Object.keys(templateDisplayNames).length} benutzerdefinierte Anzeigenamen konfiguriert
                    </div>
                </div>

                {/* Server Assignments Section */}
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 mb-8">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-2xl font-semibold text-gray-100">Server CPU-Familien-Zuweisungen</h2>
                            {Object.values(serverAssignments).filter(assignment => assignment === '').length > 0 && (
                                <p className="text-yellow-400 text-sm mt-1">
                                    {Object.values(serverAssignments).filter(assignment => assignment === '').length} Knoten benötigen CPU-Familien-Zuweisung
                                </p>
                            )}
                        </div>
                    </div>
                    
                    <div className="grid gap-4">
                        {Object.entries(serverAssignments).map(([serverId, cpuFamily]) => (
                            <div key={serverId} className={`rounded-lg p-4 flex items-center justify-between ${
                                cpuFamily === '' ? 'bg-yellow-600/20 border border-yellow-500/50' : 'bg-gray-700/50'
                            }`}>
                                <div className="flex items-center gap-3">
                                    <span className="text-gray-100 font-medium">{serverId}</span>
                                    {cpuFamily === '' && (
                                        <span className="px-2 py-1 bg-yellow-600/30 text-yellow-300 rounded text-xs">
                                            NEUER KNOTEN - BENÖTIGT ZUWEISUNG
                                        </span>
                                    )}
                                </div>
                                <select
                                    value={cpuFamily}
                                    onChange={(e) => setServerAssignments({ 
                                        ...serverAssignments, 
                                        [serverId]: e.target.value 
                                    })}
                                    className={`border rounded px-3 py-2 text-gray-100 min-w-48 ${
                                        cpuFamily === '' 
                                            ? 'bg-yellow-600/20 border-yellow-500/50 focus:ring-yellow-400' 
                                            : 'bg-gray-600 border-gray-500 focus:ring-indigo-500'
                                    }`}
                                >
                                    <option value="">CPU-Familie auswählen</option>
                                    {cpuFamilies.map((family) => (
                                        <option key={family.cpuFamily} value={family.cpuFamily}>
                                            {family.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-end mt-6">
                        <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); handleSaveServerAssignments(); }}
                            disabled={saving}
                            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
                        >
                            {saving ? 'Speichern...' : 'Zuweisungen speichern'}
                        </button>
                    </div>
                </div>

                {/* Node Template Management */}
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 mb-8">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-2xl font-semibold text-gray-100">Knoten-Vorlagen-Verwaltung</h2>
                            <p className="text-gray-400 text-sm mt-1">Importieren und wählen Sie CT-Vorlagen aus, die Benutzern pro Knoten zur Verfügung stehen</p>
                        </div>
                    </div>

                    {datacenters.map((datacenter) => (
                        datacenter.nodeTemplates && Object.keys(datacenter.nodeTemplates).length > 0 && (
                            <div key={`templates-${datacenter.id}`} className="mb-8">
                                <h3 className="text-lg font-medium text-gray-100 mb-4">{datacenter.id} - {datacenter.location}</h3>
                                <div className="grid gap-4">
                                    {Object.entries(datacenter.nodeTemplates).map(([nodeId, templates]: [string, any]) => (
                                        <div key={nodeId} className="bg-gray-700/50 rounded-lg p-4">
                                            <div className="flex items-center justify-between mb-4">
                                                <div>
                                                    <h4 className="text-md font-medium text-gray-100">{nodeId}</h4>
                                                    <div className="text-sm text-gray-400 mt-1">
                                                        CPU-Familie: {serverAssignments[nodeId] || 
                                                            <span className="text-yellow-400">Nicht zugewiesen</span>
                                                        }
                                                    </div>
                                                </div>
                                                <div className="text-sm text-gray-400">
                                                    {templates.lxc?.length || 0} CT
                                                </div>
                                            </div>
                                            
                                            <div className="grid grid-cols-1 gap-4">
                                                {/* CT Templates */}
                                                <div className="bg-gray-800/50 rounded-lg p-3">
                                                    <h5 className="text-sm font-medium text-gray-200 mb-2">
                                                        CT-Vorlagen ({templates.lxc?.length || 0})
                                                    </h5>
                                                    {templates.lxc?.length > 0 ? (
                                                        <div className="space-y-1 max-h-32 overflow-y-auto">
                                                            {templates.lxc.map((template: string, idx: number) => (
                                                                <div key={idx} className="text-xs text-green-400 bg-green-900/20 px-2 py-1 rounded">
                                                                    {template}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <div className="text-xs text-gray-500 italic">Keine CT-Vorlagen gefunden</div>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={(e) => { e.preventDefault(); openTemplateModal(datacenter.id, nodeId, 'ct') }}
                                                        className="mt-2 text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded"
                                                    >
                                                        CT-Vorlagen für Benutzer auswählen
                                                    </button>
                                                </div>

                                                {/* Per-node VM clone template selection (local template only) */}
                                                <div className="bg-gray-800/50 rounded-lg p-3">
                                                    <h5 className="text-sm font-medium text-gray-200 mb-2">
                                                        VM-Vorlage zum Klonen (lokal auf diesem Knoten)
                                                    </h5>
                                                    <NodeCloneTemplateSelector
                                                        datacenterId={datacenter.id}
                                                        nodeId={nodeId}
                                                        templates={(templates.vm || []).map((t: string) => t)}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )
                    ))}
                    
                    {datacenters.every(dc => !dc.nodeTemplates || Object.keys(dc.nodeTemplates).length === 0) && (
                        <div className="text-center py-8">
                            <p className="text-gray-400 mb-4">Keine Knoten-Vorlagen geladen</p>
                            <p className="text-sm text-gray-500">Aktualisieren Sie Rechenzentrum-Vorlagen, um knotenspezifische Vorlagen-Informationen zu laden</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Add/Edit Modal */}
            {showAddModal && editingDatacenter && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <h3 className="text-xl font-semibold text-gray-100 mb-4">
                            {datacenters.some(dc => dc.id === editingDatacenter.id) ? 'Bearbeiten' : 'Hinzufügen'} Rechenzentrum
                        </h3>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">ID</label>
                                <input
                                    type="text"
                                    value={editingDatacenter.id}
                                    onChange={(e) => setEditingDatacenter({ ...editingDatacenter, id: e.target.value })}
                                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">URL</label>
                                <input
                                    type="url"
                                    value={editingDatacenter.url}
                                    onChange={(e) => setEditingDatacenter({ ...editingDatacenter, url: e.target.value })}
                                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100"
                                    placeholder="https://ihr-proxmox-server:8006"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Token-ID</label>
                                    <input
                                        type="text"
                                        value={editingDatacenter.tokenId}
                                        onChange={(e) => setEditingDatacenter({ ...editingDatacenter, tokenId: e.target.value })}
                                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100"
                                        placeholder="user@pam!tokenname"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Token-Geheimnis</label>
                                    <input
                                        type="password"
                                        value={editingDatacenter.tokenSecret}
                                        onChange={(e) => setEditingDatacenter({ ...editingDatacenter, tokenSecret: e.target.value })}
                                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100"
                                        placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                                    />
                                </div>
                            </div>
                            <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Benutzerrolle</label>
                                <input
                                    type="text"
                                    value={editingDatacenter.userRole}
                                    onChange={(e) => setEditingDatacenter({ ...editingDatacenter, userRole: e.target.value })}
                                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100"
                                    placeholder="PVEVMUser"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Standort</label>
                                    <input
                                        type="text"
                                        value={editingDatacenter.location}
                                        onChange={(e) => setEditingDatacenter({ ...editingDatacenter, location: e.target.value })}
                                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100"
                                        placeholder="Frankfurt, Deutschland"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Ping IP</label>
                                    <input
                                        type="text"
                                        value={editingDatacenter.pingIp}
                                        onChange={(e) => setEditingDatacenter({ ...editingDatacenter, pingIp: e.target.value })}
                                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100"
                                        placeholder="192.168.1.1"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setEditingDatacenter(null);
                                    setShowAddModal(false);
                                }}
                                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
                            >
                                Abbrechen
                            </button>
                            <button
                                type="button"
                                onClick={(e) => { e.preventDefault(); saveDatacenter(); }}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
                            >
                                Speichern
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Template Selection Modal */}
            {showTemplateModal && templateModalData && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <h3 className="text-xl font-semibold text-gray-100 mb-4">
                            {templateModalData.type.toUpperCase()}-Vorlagen für Benutzer auswählen
                        </h3>
                        
                        <div className="mb-4">
                            <p className="text-gray-400 text-sm">
                                Knoten: <span className="text-gray-200">{templateModalData.nodeId}</span>
                            </p>
                            <p className="text-gray-400 text-sm">
                                Wählen Sie aus, welche {templateModalData.type === 'ct' ? 'Container-' : 'VM-'}Vorlagen für Benutzer zur Auswahl verfügbar sein sollen, wenn sie Dienste bestellen.
                            </p>
                        </div>

                        <CTTemplateList
                            type={templateModalData.type}
                            datacenterId={templateModalData.datacenterId}
                            nodeId={templateModalData.nodeId}
                            templates={templateModalData.availableTemplates}
                            selectedTemplates={selectedTemplates}
                            setSelectedTemplates={setSelectedTemplates}
                            images={templateModalImages}
                            setImages={setTemplateModalImages}
                            displayNames={templateModalDisplayNames}
                            setDisplayNames={setTemplateModalDisplayNames}
                        />

                        <div className="flex justify-between items-center mt-6">
                            <div className="text-sm text-gray-500">
                                {templateModalData.availableTemplates.length} Vorlagen verfügbar
                            </div>
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        setShowTemplateModal(false);
                                        setTemplateModalData(null);
                                    }}
                                    className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
                                >
                                    Abbrechen
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        handleTemplateSelection(Array.from(selectedTemplates));
                                    }}
                                    disabled={saving}
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg"
                                >
                                    {saving ? 'Speichern...' : 'Auswahl speichern'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Template Display Names Modal */}
            {showDisplayNamesModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-4xl max-h-[80vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-xl font-semibold text-gray-100">Vorlagen-Anzeigenamen</h3>
                            <button
                                onClick={() => setShowDisplayNamesModal(false)}
                                className="text-gray-400 hover:text-gray-200"
                            >
                                <XMarkIcon className="w-6 h-6" />
                            </button>
                        </div>

                        {/* Add New Template Display Name */}
                        <div className="bg-gray-700/30 border border-gray-600 rounded-lg p-4 mb-6">
                            <h4 className="text-lg font-semibold text-gray-100 mb-4">Neuen Vorlagen-Anzeigenamen hinzufügen</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Vorlagen-ID
                                    </label>
                                    <select
                                        value={newTemplateId}
                                        onChange={(e) => setNewTemplateId(e.target.value)}
                                        className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-gray-100"
                                        onFocus={() => fetchAvailableTemplates()}
                                    >
                                        <option value="">Vorlage auswählen...</option>
                                        {availableTemplates.map(template => (
                                            <option key={template} value={template}>
                                                {template}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Anzeigename
                                    </label>
                                    <input
                                        type="text"
                                        value={newTemplateName}
                                        onChange={(e) => setNewTemplateName(e.target.value)}
                                        className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-gray-100"
                                        placeholder="z.B. Ubuntu 25.04 LTS"
                                    />
                                </div>
                            </div>
                            <button
                                onClick={addTemplateDisplayName}
                                disabled={!newTemplateId || !newTemplateName}
                                className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg flex items-center gap-2"
                            >
                                <PlusIcon className="w-4 h-4" />
                                Anzeigename hinzufügen
                            </button>
                        </div>

                        <div className="space-y-4 mb-6">
                            <h4 className="text-lg font-semibold text-gray-100">Aktuelle Anzeigenamen</h4>
                            {Object.entries(templateDisplayNames).map(([templateId, displayName]) => (
                                <div key={templateId} className="flex items-center gap-4 p-4 bg-gray-700/50 rounded-lg">
                                    <div className="flex-1">
                                        <div className="text-sm text-gray-400 font-mono">{templateId}</div>
                                        <input
                                            type="text"
                                            value={displayName}
                                            onChange={(e) => setTemplateDisplayNames(prev => ({
                                                ...prev,
                                                [templateId]: e.target.value
                                            }))}
                                            className="w-full mt-2 bg-gray-600 border border-gray-500 rounded px-3 py-2 text-gray-100"
                                            placeholder="Anzeigename eingeben"
                                        />
                                    </div>
                                    <button
                                        onClick={() => {
                                            const newNames = { ...templateDisplayNames };
                                            delete newNames[templateId];
                                            setTemplateDisplayNames(newNames);
                                        }}
                                        className="text-red-400 hover:text-red-300"
                                    >
                                        <TrashIcon className="w-5 h-5" />
                                    </button>
                                </div>
                            ))}
                            
                            {Object.keys(templateDisplayNames).length === 0 && (
                                <div className="text-center text-gray-400 py-8">
                                    Keine benutzerdefinierten Anzeigenamen konfiguriert. Fügen Sie einige oben hinzu.
                                </div>
                            )}
                        </div>

                        <div className="flex justify-between items-center">
                            <div className="text-sm text-gray-500">
                                {Object.keys(templateDisplayNames).length} Anzeigenamen konfiguriert
                            </div>
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowDisplayNamesModal(false)}
                                    className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
                                >
                                    Abbrechen
                                </button>
                                <button
                                    type="button"
                                    onClick={saveTemplateDisplayNames}
                                    disabled={saving}
                                    className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded-lg"
                                >
                                    {saving ? 'Speichern...' : 'Namen speichern'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <Footer />
        </div>
    );
}