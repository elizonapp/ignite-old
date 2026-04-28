"use client"

import React from "react";
import CPLayout from '@/app/cp/components/layout/CPLayout';
import Card from '@/app/cp/components/ui/Card';
import Button from '@/app/cp/components/ui/Button';
import PaymentModal from '@/app/cp/components/PaymentModal';
import { useCSRF } from "@/lib/hooks/useCSRF";
import { 
  UserIcon,
  EnvelopeIcon,
  ShieldCheckIcon,
  CurrencyEuroIcon,
  CalendarIcon,
  KeyIcon,
  CogIcon,
  CreditCardIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  MapPinIcon,
  StarIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import Link from 'next/link';

export default function AddFundPage() {
    const [amount, setAmount] = React.useState(5);
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState("");
    const [success, setSuccess] = React.useState("");
    const [agreeNonRefundable, setAgreeNonRefundable] = React.useState(false);
    const [showPaymentModal, setShowPaymentModal] = React.useState(false);
    const [processedPayments, setProcessedPayments] = React.useState<Set<string>>(new Set());
    const { secureRequest, csrfToken } = useCSRF();

    // Check for URL parameters on component mount
    React.useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        
        // Handle amount parameter
        const amountParam = urlParams.get('amount');
        if (amountParam) {
            const parsedAmount = parseFloat(amountParam);
            if (!isNaN(parsedAmount) && parsedAmount >= 5 && parsedAmount <= 250) {
                setAmount(parsedAmount);
            }
        }
        
        // Handle payment success
        if (urlParams.get('success') === 'true') {
            const paymentId = urlParams.get('paymentId');
            
            // Security check: Prevent multiple processing of the same payment
            if (paymentId && processedPayments.has(paymentId)) {
                console.log(`Payment ${paymentId} already processed in this session`);
                setSuccess("Diese Zahlung wurde bereits verarbeitet.");
                setError("");
                // Clean URL
                window.history.replaceState({}, document.title, window.location.pathname);
                return;
            }
            
            // Check if payment was actually processed by checking transaction status
            if (paymentId) {
                const checkPaymentStatus = async () => {
                    try {
                        const response = await secureRequest(`/api/payments/mollie/status?paymentId=${paymentId}`, {
                            method: 'GET'
                        });
                        const data = await response.json();
                        
                        if (data.success && (data.payment?.status === 'COMPLETED' || data.payment?.mollieStatus === 'paid')) {
                            setSuccess(`Zahlung erfolgreich! Ihr Guthaben wurde um €${data.payment.amount} aufgeladen. Referenz: ${paymentId}`);
                            setError("");
                            // Mark payment as processed
                            setProcessedPayments(prev => new Set([...prev, paymentId]));
                        } else if (data.success && data.payment?.mollieStatus === 'open') {
                            setError("Zahlung ist noch ausstehend. Bitte warten Sie, bis die Zahlung abgeschlossen ist.");
                            setSuccess("");
                        } else if (data.success && data.payment?.mollieStatus === 'failed') {
                            setError("Die Zahlung ist fehlgeschlagen. Bitte versuchen Sie es erneut.");
                            setSuccess("");
                        } else if (data.success && data.payment?.mollieStatus === 'canceled') {
                            setError("Die Zahlung wurde storniert.");
                            setSuccess("");
                        } else if (data.success && data.payment?.mollieStatus === 'expired') {
                            setError("Die Zahlung ist abgelaufen. Bitte starten Sie eine neue Zahlung.");
                            setSuccess("");
                        } else {
                            setError("Zahlung wurde noch nicht verarbeitet. Bitte warten Sie einen Moment und laden Sie die Seite neu.");
                            setSuccess("");
                        }
                    } catch (error) {
                        setError("Fehler beim Überprüfen des Zahlungsstatus. Bitte kontaktieren Sie den Support.");
                        setSuccess("");
                    }
                };
                
                checkPaymentStatus();
            } else {
                setSuccess("Zahlung erfolgreich! Ihre Guthaben-Aufladung wurde verarbeitet.");
                setError("");
            }
            
            // Clean URL
            window.history.replaceState({}, document.title, window.location.pathname);
        }
        
        // Handle payment cancellation
        if (urlParams.get('cancelled') === 'true') {
            setError("Zahlung wurde storniert.");
            setSuccess("");
            
            // Clean URL
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }, [secureRequest, processedPayments]);

    const validateAmount = (value: number): boolean => {
        if (value < 5) return false;
        if (value > 250) return false;
        
        // Check if the amount is in valid 0.10€ increments
        const cents = Math.round(value * 100);
        return cents % 10 === 0; // Only allow increments of 10 cents
    };

    const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = parseFloat(e.target.value);
        if (!isNaN(value)) {
            setAmount(value);
        }
    };

    const handleAddFunds = () => {
        if (!validateAmount(amount)) {
            setError("Betrag muss zwischen 5,00€ und 250,00€ liegen und in 0,10€-Schritten (z.B. 5,20€, 10,30€) sein");
            return;
        }

        if (!agreeNonRefundable) {
            setError("Sie müssen zustimmen, dass die hinzugefügten Gelder nicht erstattet werden können.");
            return;
        }

        setError("");
        setSuccess("");
        setShowPaymentModal(true);
    };

    const handlePaymentSuccess = (paymentData: any) => {
        setSuccess("Zahlung erfolgreich eingeleitet! Sie werden zur Zahlungsseite weitergeleitet.");
        setShowPaymentModal(false);
        // Optional: Weiterleitung oder andere Aktionen nach erfolgreicher Zahlung
    };

    const handlePaymentError = (error: string) => {
        setError(error);
        setShowPaymentModal(false);
    };

    const sidebarItems = [
        {
            name: 'Profil bearbeiten',
            href: '/cp/account/edit',
            icon: UserIcon
        },
        {
            name: 'Guthaben aufladen',
            href: '/cp/account/addfund',
            icon: CreditCardIcon
        },
        {
            name: 'Transaktionen',
            href: '/cp/account/transactions',
            icon: DocumentTextIcon
        },
        {
            name: 'Adressen',
            href: '/cp/account/addresses',
            icon: MapPinIcon
        },
        {
            name: 'Affiliate Programm',
            href: '/cp/account/affiliate',
            icon: StarIcon
        }
    ];


    return (
        <CPLayout
            title="Guthaben aufladen"
            description="Laden Sie Ihr Kontoguthaben auf, um Services zu kaufen"
            sidebarItems={sidebarItems}
        >
            <div className="space-y-8">
                <Card>
                    <div className="flex items-center gap-3 mb-6">
                        <CreditCardIcon className="w-6 h-6 text-indigo-400" />
                        <h3 className="text-xl font-semibold text-gray-100">Guthaben aufladen</h3>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label htmlFor="amount" className="block text-sm font-medium text-gray-400 mb-2">
                                Betrag
                            </label>
                            <input
                                id="amount"
                                type="number"
                                min={5}
                                max={250}
                                step={0.1}
                                value={amount}
                                placeholder="Betrag eingeben (5€ - 250€)"
                                className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                                onChange={handleAmountChange} 
                            />
                            <div className="flex flex-col sm:flex-row justify-between mt-2 text-xs text-gray-400 gap-2">
                                <span className="bg-gray-700 px-2 py-1 rounded text-center">Min: 5.00€</span>
                                <span className="bg-gray-700 px-2 py-1 rounded text-center">Max: 250.00€</span>
                                <span className="bg-gray-700 px-2 py-1 rounded text-center">Schritte: 0.10€</span>
                            </div>
                        </div>


                        {error && (
                            <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-6">
                                <div className="flex items-center gap-3 mb-3">
                                    <ExclamationTriangleIcon className="w-6 h-6 text-red-400" />
                                    <h3 className="text-lg font-semibold text-red-400">Fehler aufgetreten</h3>
                                </div>
                                <p className="text-red-300 text-sm">{error}</p>
                            </div>
                        )}

                        {success && (
                            <div className="bg-green-900/20 border border-green-700/50 rounded-lg p-6">
                                <div className="flex items-center gap-3 mb-3">
                                    <CheckCircleIcon className="w-6 h-6 text-green-400" />
                                    <h3 className="text-lg font-semibold text-green-400">Zahlung erfolgreich!</h3>
                                </div>
                                <p className="text-green-300 text-sm">{success}</p>
                                <div className="mt-4 p-3 bg-green-800/20 rounded-lg">
                                    <p className="text-green-200 text-xs">
                                        Ihr Guthaben wurde aufgeladen und steht Ihnen sofort zur Verfügung. 
                                        Sie können es für Ihre Services verwenden.
                                    </p>
                                </div>
                            </div>
                        )}
                        
                        <div>
                            <label className="flex items-center">
                                <input
                                    type="checkbox"
                                    checked={agreeNonRefundable}
                                    onChange={(e) => setAgreeNonRefundable(e.target.checked)}
                                    className="mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-600 rounded bg-gray-800"
                                    required
                                />
                                <span className="text-sm text-gray-300">
                                    Ich verstehe und stimme zu, dass hinzugefügte Gelder nicht erstattet und nicht übertragbar sind.
                                </span>
                            </label>
                        </div>
                        
                        <div className="bg-blue-900/20 border border-blue-700/50 rounded-lg p-4">
                            <p className="text-sm text-blue-300">
                                <span className="font-semibold text-blue-400">Hinweis:</span> Sie erhalten eine E-Mail-Bestätigung, wenn die Geldeinzahlung erfolgreich ist.
                            </p>
                        </div>

                        <Button 
                            onClick={handleAddFunds}
                            disabled={!agreeNonRefundable}
                            variant="primary"
                            icon={CreditCardIcon}
                            fullWidth
                        >
                            Guthaben aufladen
                        </Button>
                    </div>
                </Card>

                {/* Payment Modal */}
                <PaymentModal
                    isOpen={showPaymentModal}
                    onClose={() => setShowPaymentModal(false)}
                    amount={amount}
                    onSuccess={handlePaymentSuccess}
                    onError={handlePaymentError}
                    title="Guthaben aufladen"
                    description="Wählen Sie Ihre bevorzugte Zahlungsmethode, um Ihr Kontoguthaben aufzuladen."
                    paymentType="balance"
                />
            </div>
        </CPLayout>
    );
}