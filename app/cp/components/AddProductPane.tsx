"use client";

import { useState } from "react";
import { XMarkIcon, PlusIcon, GiftIcon } from "@heroicons/react/24/outline";
import CreateVPSProductModal from "./CreateVPSProductModal";
import CreateDedicatedProductModal from "./CreateDedicatedProductModal";
import CreateDiscountModal from "./CreateDiscountModal";
import { Product } from "@/lib/types/products";

interface AddProductPaneProps {
    onProductCreated: (product: Product) => void;
}

export default function AddProductPane({ onProductCreated }: AddProductPaneProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [showVPSModal, setShowVPSModal] = useState(false);
    const [showDedicatedModal, setShowDedicatedModal] = useState(false);
    const [showDiscountModal, setShowDiscountModal] = useState(false);

    return (
        <>
            {/* Add Product Button */}
            <div className="flex gap-2">
                <button
                    onClick={() => setIsOpen(true)}
                    className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                >
                    <PlusIcon className="w-5 h-5" />
                    Produkt hinzufügen
                </button>
                
                {/* Add Discount Code Button */}
                <button
                    onClick={() => setShowDiscountModal(true)}
                    className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                >
                    <GiftIcon className="w-5 h-5" />
                    Rabatt erstellen
                </button>
            </div>

            {/* Add Product Pane */}
            {isOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 rounded-2xl w-full max-w-4xl mx-4 border border-gray-700 shadow-2xl">
                        {/* Header */}
                        <div className="flex items-center justify-between p-6 border-b border-gray-700">
                            <div>
                                <h3 className="text-2xl font-semibold text-gray-100">Neues Produkt erstellen</h3>
                                <p className="text-gray-400 mt-1">Wählen Sie einen Produkttyp, um zu beginnen</p>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="text-gray-400 hover:text-gray-300 p-2 rounded-lg hover:bg-gray-700 transition-colors"
                            >
                                <XMarkIcon className="h-6 w-6" />
                            </button>
                        </div>

                        {/* Product Type Selection */}
                        <div className="p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* VPS Product Card */}
                                <div 
                                    onClick={() => {
                                        setShowVPSModal(true);
                                        setIsOpen(false);
                                    }}
                                    className="group bg-gradient-to-br from-blue-900/20 to-blue-800/20 border border-blue-700/50 rounded-xl p-6 cursor-pointer hover:from-blue-800/30 hover:to-blue-700/30 hover:border-blue-600 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/10"
                                >
                                    <div className="flex items-start gap-4">
                                        <div className="bg-blue-600 p-3 rounded-lg group-hover:bg-blue-500 transition-colors">
                                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
                                            </svg>
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="text-lg font-semibold text-gray-100 mb-2 group-hover:text-blue-300 transition-colors">
                                                VPS-Produkt
                                            </h4>
                                            <p className="text-gray-400 text-sm mb-4">
                                                Erstellen Sie ein konfigurierbares Virtual Private Server-Produkt mit anpassbaren CPU-, RAM- und Speicheroptionen.
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                <span className="px-2 py-1 bg-blue-900/30 text-blue-300 text-xs rounded-full">Konfigurierbar</span>
                                                <span className="px-2 py-1 bg-blue-900/30 text-blue-300 text-xs rounded-full">Skalierbar</span>
                                                <span className="px-2 py-1 bg-blue-900/30 text-blue-300 text-xs rounded-full">Kosteneffektiv</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex items-center text-sm text-blue-400 group-hover:text-blue-300 transition-colors">
                                        <span>Klicken zum Konfigurieren</span>
                                        <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </div>
                                </div>

                                {/* Dedicated Server Card */}
                                <div 
                                    onClick={() => {
                                        setShowDedicatedModal(true);
                                        setIsOpen(false);
                                    }}
                                    className="group bg-gradient-to-br from-purple-900/20 to-purple-800/20 border border-purple-700/50 rounded-xl p-6 cursor-pointer hover:from-purple-800/30 hover:to-purple-700/30 hover:border-purple-600 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10"
                                >
                                    <div className="flex items-start gap-4">
                                        <div className="bg-purple-600 p-3 rounded-lg group-hover:bg-purple-500 transition-colors">
                                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                            </svg>
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="text-lg font-semibold text-gray-100 mb-2 group-hover:text-purple-300 transition-colors">
                                                Dedizierter Server
                                            </h4>
                                            <p className="text-gray-400 text-sm mb-4">
                                                Erstellen Sie ein leistungsstarkes Dedicated Server-Produkt mit festen Spezifikationen und Premium-Funktionen.
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                <span className="px-2 py-1 bg-purple-900/30 text-purple-300 text-xs rounded-full">Hochleistung</span>
                                                <span className="px-2 py-1 bg-purple-900/30 text-purple-300 text-xs rounded-full">Dediziert</span>
                                                <span className="px-2 py-1 bg-purple-900/30 text-purple-300 text-xs rounded-full">Enterprise</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex items-center text-sm text-purple-400 group-hover:text-purple-300 transition-colors">
                                        <span>Klicken zum Konfigurieren</span>
                                        <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </div>
                                </div>
                            </div>

                            {/* Help Text */}
                            <div className="mt-6 bg-gray-700/30 border border-gray-600/50 rounded-lg p-4">
                                <h5 className="text-sm font-medium text-gray-300 mb-2">Hilfe bei der Auswahl?</h5>
                                <div className="text-xs text-gray-400 space-y-1">
                                    <p><strong>VPS-Produkte:</strong> Ideal für skalierbare Services, bei denen Kunden Ressourcen nach Bedarf anpassen können.</p>
                                    <p><strong>Dedizierte Server:</strong> Am besten für leistungsstarke Anwendungen mit festen, Premium-Hardware-Spezifikationen.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* VPS Product Creation Modal */}
            <CreateVPSProductModal
                isOpen={showVPSModal}
                onClose={() => setShowVPSModal(false)}
                onSuccess={(product) => {
                    onProductCreated(product);
                    setShowVPSModal(false);
                }}
            />

            {/* Dedicated Product Creation Modal */}
            <CreateDedicatedProductModal
                isOpen={showDedicatedModal}
                onClose={() => setShowDedicatedModal(false)}
                onSuccess={(product) => {
                    onProductCreated(product);
                    setShowDedicatedModal(false);
                }}
            />
            {/* Discount Code Creation Modal */}
            <CreateDiscountModal
                isOpen={showDiscountModal}
                onClose={() => setShowDiscountModal(false)}
                onSuccess={(discount) => {
                    console.log('Discount created:', discount);
                    setShowDiscountModal(false);
                    // Optionally refresh discounts list or show success notification
                }}
            />
        </>
    );
}