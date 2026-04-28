"use client"

import React, { useEffect, useState } from "react";
import CPLayout from '@/app/cp/components/layout/CPLayout';
import Card from '@/app/cp/components/ui/Card';
import { useUser } from "@/lib/hooks";
import { LoadingState } from "../../components/LoadingStates";
import AddressSelector from "@/app/components/AddressSelector";
import { 
  MapPinIcon
} from '@heroicons/react/24/outline';
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation';
import Link from 'next/link';

interface Address {
  id?: string
  firstName: string
  lastName: string
  company?: string
  address: string
  city: string
  postalCode: string
  country: string
  vatNumber?: string
  isDefault?: boolean
}

export default function AddressesPage() {
    const { user, loading } = useUser();
    const [isLoading, setIsLoading] = useState(true);
    const [addresses, setAddresses] = useState<Address[]>([]);

    useEffect(() => {
        const fetchAddresses = async () => {
            try {
                const response = await fetch('/api/addresses', {
                    credentials: 'include'
                });
                
                if (response.ok) {
                    const data = await response.json();
                    if (data.success) {
                        setAddresses(data.addresses);
                    }
                }
            } catch (error) {
                console.error('Fehler beim Laden der Adressen:', error);
            } finally {
                setIsLoading(false);
            }
        };

        if (!loading) {
            fetchAddresses();
        }
    }, [loading]);

    const handleAddressChange = () => {
        // Adressen werden jetzt direkt über onAddressesChange aktualisiert
        // Diese Funktion wird nur noch für Kompatibilität aufgerufen
    };

    const handleAddressesChange = async () => {
        // Lade Adressen neu nach einer Änderung
        try {
            const response = await fetch('/api/addresses', {
                credentials: 'include'
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setAddresses(data.addresses);
                }
            }
        } catch (error) {
            console.error('Fehler beim Laden der Adressen:', error);
        }
    };

    const sidebarItems = GeneralNavigation();
    const quickActions = GeneralQuickActions();


    if (loading || isLoading) {
        return (
            <CPLayout
                title="Adressen verwalten"
                description="Verwalten Sie Ihre gespeicherten Adressen"
                sidebarItems={sidebarItems}
                quickActions={quickActions}
            >
                <div className="flex justify-center items-center py-12">
                    <LoadingState message="Adressen werden geladen..." />
                </div>
            </CPLayout>
        );
    }

    return (
        <CPLayout
            title="Adressen verwalten"
            description="Verwalten Sie Ihre gespeicherten Adressen für Rechnungen und Lieferungen"
            sidebarItems={sidebarItems}
            quickActions={quickActions}
        >
            <div className="space-y-8">
                <Card>
                    <div className="flex items-center gap-3 mb-6">
                        <MapPinIcon className="w-6 h-6 text-indigo-400" />
                        <h3 className="text-xl font-semibold text-gray-100">Adressen verwalten</h3>
                    </div>
                    
                    <div className="space-y-6">
                        <div>
                            <p className="text-gray-400">
                                Verwalten Sie Ihre gespeicherten Adressen. Diese werden für Rechnungen und Lieferungen verwendet.
                            </p>
                            <div className="mt-3 flex items-center gap-2 text-sm">
                                <span className="text-gray-500">Gespeicherte Adressen:</span>
                                <span className={`font-semibold ${addresses.length >= 10 ? 'text-orange-400' : 'text-indigo-400'}`}>
                                    {addresses.length} / 10
                                </span>
                            </div>
                        </div>
                        
                        <div className="bg-gray-800/30 rounded-xl p-6 border border-gray-600/30">
                            <AddressSelector
                                selectedAddress={null}
                                onAddressSelect={() => {}}
                                onAddressChange={handleAddressChange}
                                allowAddNew={true}
                                className=""
                                addresses={addresses}
                                onAddressesChange={handleAddressesChange}
                            />
                        </div>
                    </div>
                </Card>
            </div>
        </CPLayout>
    );
}
