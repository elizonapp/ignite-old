'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import CPLayout from "@/app/cp/components/layout/CPLayout";
import { useAccountData, useServicesData } from '@/app/cp/hooks/usePageData';
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation';
import AddressSelector from '@/app/components/AddressSelector';

// Add custom styles for select dropdowns
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    select option {
      background-color: #111827 !important; /* bg-gray-900 */
      color: #ffffff !important;
    }
  `;
  document.head.appendChild(style);
}

interface InsuranceFormData {
  // Gemeinsam
  incidentDate?: string;
  incidentTime?: string;
  outageDuration?: string;
  outageDurationUnit?: 'MINUTES' | 'HOURS' | 'DAYS';
  affectedServices?: string[];
  damageCause?: string;
  damageCauseOther?: string;

  // Für Unternehmen
  originKnown?: boolean;
  originDescription?: string;
  revenueLoss?: boolean;
  revenueLossAmount?: string;
  economicDamage?: boolean;
  economicDamageAmount?: string;
  ownResponsibility?: 'PARTIAL' | 'FULL' | 'NOT_INVOLVED';

  // Für Privatkunden
  serviceIssue?: boolean;
  serviceIssueType?: 'SPEED' | 'PACKET_LOSS' | 'HIGH_PING' | 'MISSING_PERFORMANCE' | 'OTHER';
  serviceIssueOther?: string;
  additionalProblems?: string[];
  outageDetection?: string;
  outageDetectionOther?: string;
  ownResponsibilityPrivate?: 'PARTIAL' | 'FULL' | 'NOT_INVOLVED';
  dataLoss?: boolean;

  // Gemeinsam
  claimCompensation?: boolean;
  compensationAmount?: string;
  compensationCalculation?: string;
  requestTermination?: boolean;
  terminationReason?: string;
  requestWarning?: boolean;
  warningReason?: string;
  contactEmail?: string;
  contactPhone?: string;
  additionalNotes?: string;
  signature?: string;
  
  // Zustimmungen
  authorizedToReport?: boolean; // Nur für Unternehmen
  confirmTruthfulness?: boolean;
  confirmDataSharing?: boolean;
}

interface Address {
  id?: string;
  firstName: string;
  lastName: string;
  company?: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  vatNumber?: string;
  isDefault?: boolean;
}

export default function InsuranceClaimPage() {
  const router = useRouter();
  const { data: accountData, loading: accountLoading } = useAccountData();
  const { data: servicesData, loading: servicesLoading } = useServicesData();
  
  const [user, setUser] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [isBusiness, setIsBusiness] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  
  const [formData, setFormData] = useState<InsuranceFormData>({
    claimCompensation: false,
    contactEmail: '',
    contactPhone: '',
  });
  
  const [maxTime, setMaxTime] = useState<string>('');

  const sidebarItems = GeneralNavigation();
  const quickActions = GeneralQuickActions();
  
  // Update max time when date changes
  useEffect(() => {
    if (formData.incidentDate) {
      const selectedDate = new Date(formData.incidentDate);
      const today = new Date();
      
      // If selected date is today, set max time to current time
      if (selectedDate.toDateString() === today.toDateString()) {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        setMaxTime(`${hours}:${minutes}`);
      } else {
        // Otherwise, no max time restriction
        setMaxTime('');
      }
    } else {
      setMaxTime('');
    }
  }, [formData.incidentDate]);

  useEffect(() => {
    if (accountData?.profile) {
      const profileData = accountData.profile as any;
      const userData = profileData.user;
      if (userData) {
        setUser(userData);
        setIsBusiness(userData.accountType === 'BUSINESS');
        setFormData(prev => ({
          ...prev,
          contactEmail: userData.email || ''
        }));
      }
    }
  }, [accountData]);

  useEffect(() => {
    if (servicesData && servicesData.services) {
      const servicesArray = servicesData.services as any;
      if (Array.isArray(servicesArray)) {
        setServices(servicesArray);
      } else if (servicesArray.services && Array.isArray(servicesArray.services)) {
        setServices(servicesArray.services);
      }
    }
  }, [servicesData]);

  // Load addresses
  useEffect(() => {
    const loadAddresses = async () => {
      try {
        const response = await fetch('/api/addresses', {
          credentials: 'include'
        });
        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setAddresses(data.addresses);
            // Auto-select default address
            if (data.addresses.length > 0) {
              const defaultAddress = data.addresses.find((addr: Address) => addr.isDefault);
              const addressToSelect = defaultAddress || data.addresses[0];
              setSelectedAddress(addressToSelect);
            }
          }
        }
      } catch (error) {
        console.error('Error loading addresses:', error);
      }
    };
    loadAddresses();
  }, []);

  const handleAddressSelect = (address: Address) => {
    setSelectedAddress(address);
  };

  const handleAddressChange = (address: Address) => {
    setSelectedAddress(address);
  };

  const handleAddressesChange = async () => {
    // Refresh addresses list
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
      console.error('Error refreshing addresses:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    
    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleMultiSelect = (field: string, value: string) => {
    setFormData(prev => {
      const current = prev[field as keyof InsuranceFormData] as string[] || [];
      if (current.includes(value)) {
        return { ...prev, [field]: current.filter(v => v !== value) };
      } else {
        return { ...prev, [field]: [...current, value] };
      }
    });
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    const name = e.target.name;
    
    // Allow empty input
    if (value === '') {
      setFormData(prev => ({ ...prev, [name]: '' }));
      return;
    }
    
    // Remove any non-numeric characters except decimal point
    value = value.replace(/[^\d.]/g, '');
    
    // Don't allow decimal point at the start
    if (value.startsWith('.')) {
      value = '0' + value;
    }
    
    // Ensure only one decimal point
    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }
    
    // Limit to 2 decimal places
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }
    
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      // Validate required fields
      if (!selectedAddress) {
        setError('Bitte wählen Sie eine Adresse aus.');
        setIsSubmitting(false);
        return;
      }

      // Validate date and time are not in the future
      if (formData.incidentDate && formData.incidentTime) {
        const incidentDateTime = new Date(`${formData.incidentDate}T${formData.incidentTime}`);
        const now = new Date();
        
        if (incidentDateTime > now) {
          setError('Das Vorfallsdatum und die Uhrzeit dürfen nicht in der Zukunft liegen.');
          setIsSubmitting(false);
          return;
        }
      }

      // Validate at least one service is selected
      if (!formData.affectedServices || formData.affectedServices.length === 0) {
        setError('Bitte wählen Sie mindestens einen betroffenen Dienst aus.');
        setIsSubmitting(false);
        return;
      }

      // Validate termination reason if termination is requested
      if (formData.requestTermination && !formData.terminationReason) {
        setError('Bitte geben Sie eine Begründung für die Sonderkündigung an.');
        setIsSubmitting(false);
        return;
      }

      // Validate warning reason if warning is requested
      if (formData.requestWarning && !formData.warningReason) {
        setError('Bitte geben Sie eine Begründung für die Abmahnung an.');
        setIsSubmitting(false);
        return;
      }

      // Validate and format Euro amounts to 2 decimal places
      const formatEuroAmount = (amount: string | undefined): string | undefined => {
        if (!amount) return undefined;
        const num = parseFloat(amount);
        if (isNaN(num)) return undefined;
        return num.toFixed(2);
      };

      // Prepare data for API
      const claimData = {
        ...formData,
        revenueLossAmount: formatEuroAmount(formData.revenueLossAmount),
        economicDamageAmount: formatEuroAmount(formData.economicDamageAmount),
        compensationAmount: formatEuroAmount(formData.compensationAmount),
        affectedServices: formData.affectedServices,
        additionalProblems: formData.additionalProblems,
        selectedAddress: selectedAddress
      };

      // Send to API
      const response = await fetch('/api/insurance/claims', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(claimData)
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.');
        return;
      }

      setSuccess('Ihre Schadenmeldung wurde erfolgreich eingereicht. Sie erhalten in Kürze eine Bestätigung per E-Mail.');
      
      // Reset form
      setFormData({
        claimCompensation: false,
        contactEmail: formData.contactEmail,
        contactPhone: '',
      });
      setSelectedAddress(null);
      
      setTimeout(() => {
        router.push('/cp/support');
      }, 3000);
    } catch (error) {
      console.error('Submit error:', error);
      setError('Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (accountLoading.any || servicesLoading.any) {
    return (
      <CPLayout
        title="Schaden melden"
        description="Melden Sie einen Schaden an uns um eine Prüfung zu beantragen"
        sidebarItems={sidebarItems}
        quickActions={quickActions}
      >
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
        </div>
      </CPLayout>
    );
  }

  return (
    <CPLayout
      title="Schaden melden"
      description="Melden Sie einen Schaden an uns um eine Prüfung zu beantragen"
      sidebarItems={sidebarItems}
      quickActions={quickActions}
    >
      <div className="space-y-6">
        {/* Info Banner */}
        <div className={`${isBusiness ? 'bg-blue-500/10' : 'bg-orange-500/10'} border ${isBusiness ? 'border-blue-500/30' : 'border-orange-500/30'} rounded-lg p-4`}>
          <p className={`${isBusiness ? 'text-blue-300' : 'text-orange-300'}`}>
            {isBusiness 
              ? 'Sie haben möglicherweise Anspruch auf Schadensersatz.'
              : 'Als Privatkunde bestehen möglicherweise eingeschränkte Ansprüche auf Schadensersatz.'
            }
          </p>
        </div>

        {/* Form */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-gray-700/50">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Error/Success Messages */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                <p className="text-red-400">{error}</p>
              </div>
            )}
            {success && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                <p className="text-green-400">{success}</p>
              </div>
            )}

            {/* GEMEINSAM - Datum und Uhrzeit */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="incidentDate" className="block text-sm font-medium text-gray-300 mb-2">
                  Datum des Ausfalles <span className="text-red-400">*</span>
                </label>
                <input
                  type="date"
                  id="incidentDate"
                  name="incidentDate"
                  value={formData.incidentDate || ''}
                  onChange={handleInputChange}
                  required
                  max={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="incidentTime" className="block text-sm font-medium text-gray-300 mb-2">
                  Uhrzeit des Ausfalles <span className="text-red-400">*</span>
                </label>
                <input
                  type="time"
                  id="incidentTime"
                  name="incidentTime"
                  value={formData.incidentTime || ''}
                  onChange={handleInputChange}
                  required
                  max={maxTime || undefined}
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Dauer des Ausfalls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="outageDuration" className="block text-sm font-medium text-gray-300 mb-2">
                  Dauer des Ausfalls <span className="text-red-400">*</span>
                </label>
                <input
                  type="number"
                  id="outageDuration"
                  name="outageDuration"
                  value={formData.outageDuration || ''}
                  onChange={handleInputChange}
                  required
                  min="1"
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="z.B. 2"
                />
              </div>

              <div>
                <label htmlFor="outageDurationUnit" className="block text-sm font-medium text-gray-300 mb-2">
                  Einheit <span className="text-red-400">*</span>
                </label>
                <select
                  id="outageDurationUnit"
                  name="outageDurationUnit"
                  value={formData.outageDurationUnit || ''}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent [&>option]:bg-gray-900 [&>option]:text-white"
                >
                  <option value="">Bitte wählen</option>
                  <option value="MINUTES">Minuten</option>
                  <option value="HOURS">Stunden</option>
                  <option value="DAYS">Tage</option>
                </select>
              </div>
            </div>

            {/* Wie ist der Schaden entstanden */}
            <div>
              <label htmlFor="damageCause" className="block text-sm font-medium text-gray-300 mb-2">
                Wie ist der Schaden entstanden? <span className="text-red-400">*</span>
              </label>
              <select
                id="damageCause"
                name="damageCause"
                value={formData.damageCause || ''}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="">Bitte wählen</option>
                <option value="PROVIDER_FAILURE">Providerausfall</option>
                <option value="NETWORK_ISSUE">Netzwerkprobleme</option>
                <option value="HARDWARE_FAILURE">Hardwareausfall</option>
                <option value="DATA_CENTER_ISSUE">Datacenter-Probleme</option>
                <option value="OTHER">Sonstige</option>
              </select>
            </div>

            {formData.damageCause === 'OTHER' && (
              <div>
                <label htmlFor="damageCauseOther" className="block text-sm font-medium text-gray-300 mb-2">
                  Bitte beschreiben Sie die Ursache <span className="text-red-400">*</span>
                </label>
                <textarea
                  id="damageCauseOther"
                  name="damageCauseOther"
                  value={formData.damageCauseOther || ''}
                  onChange={handleInputChange}
                  required
                  rows={4}
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
                  placeholder="Beschreiben Sie kurz, wie der Schaden entstanden ist"
                />
              </div>
            )}

            {/* UNTERNEHMEN-spezifisch */}
            {isBusiness && (
              <>
                {/* Betroffene Systeme */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Betroffene Systeme oder Dienste <span className="text-red-400">*</span>
                  </label>
                  <div className="space-y-2 max-h-48 overflow-y-auto bg-gray-700/30 border border-gray-600 rounded-lg p-4">
                    {services.length > 0 ? (
                      services.map((service) => (
                        <label key={service.id} className="flex items-center space-x-3 hover:bg-gray-600/50 rounded p-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.affectedServices?.includes(service.id) || false}
                            onChange={() => handleMultiSelect('affectedServices', service.id)}
                            className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                          />
                          <span className="text-gray-300">{service.name} ({service.type})</span>
                        </label>
                      ))
                    ) : (
                      <p className="text-gray-400 text-sm">Keine Dienste verfügbar</p>
                    )}
                  </div>
                </div>

                {/* Ist der Ursprung bekannt */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      name="originKnown"
                      checked={formData.originKnown || false}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                    />
                    <span className="text-gray-300">Ist der Ursprung des Schadens bekannt?</span>
                  </label>
                </div>

                {formData.originKnown && (
                  <div>
                    <label htmlFor="originDescription" className="block text-sm font-medium text-gray-300 mb-2">
                      Beschreibung des Ursprungs <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      id="originDescription"
                      name="originDescription"
                      value={formData.originDescription || ''}
                      onChange={handleInputChange}
                      required
                      rows={4}
                      className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
                      placeholder="Beschreiben Sie den Ursprung des Schadens"
                    />
                  </div>
                )}

                {/* Umsatzverlust */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      name="revenueLoss"
                      checked={formData.revenueLoss || false}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                    />
                    <span className="text-gray-300">Ist ein Umsatzverlust entstanden?</span>
                  </label>
                </div>

                {formData.revenueLoss && (
                  <>
                    <div>
                      <label htmlFor="revenueLossAmount" className="block text-sm font-medium text-gray-300 mb-2">
                        Umsatzverlust in € <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        id="revenueLossAmount"
                        name="revenueLossAmount"
                        value={formData.revenueLossAmount || ''}
                        onChange={handleAmountChange}
                        required
                        className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="0.00"
                        pattern="^\d+(\.\d{1,2})?$"
                      />
                    </div>

                    <div>
                      <label htmlFor="revenueProof" className="block text-sm font-medium text-gray-300 mb-2">
                        Nachweis des Umsatzverlustes <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="file"
                        id="revenueProof"
                        name="revenueProof"
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        required
                        className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent [&>option]:bg-gray-900 [&>option]:text-white"
                      />
                      <p className="text-xs text-gray-400 mt-1">PDF, JPG, PNG oder DOCX (max. 10MB)</p>
                    </div>
                  </>
                )}

                {/* Wirtschaftlicher Schaden */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      name="economicDamage"
                      checked={formData.economicDamage || false}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                    />
                    <span className="text-gray-300">Ist ein wirtschaftlicher Schaden entstanden?</span>
                  </label>
                </div>

                {formData.economicDamage && (
                  <>
                    <div>
                      <label htmlFor="economicDamageAmount" className="block text-sm font-medium text-gray-300 mb-2">
                        Wirtschaftlicher Schaden in € <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        id="economicDamageAmount"
                        name="economicDamageAmount"
                        value={formData.economicDamageAmount || ''}
                        onChange={handleAmountChange}
                        required
                        className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="0.00"
                        pattern="^\d+(\.\d{1,2})?$"
                      />
                    </div>

                    <div>
                      <label htmlFor="economicProof" className="block text-sm font-medium text-gray-300 mb-2">
                        Nachweis des wirtschaftlichen Schadens <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="file"
                        id="economicProof"
                        name="economicProof"
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        required
                        className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent [&>option]:bg-gray-900 [&>option]:text-white"
                      />
                      <p className="text-xs text-gray-400 mt-1">PDF, JPG, PNG oder DOCX (max. 10MB)</p>
                    </div>
                  </>
                )}

                {/* Verantwortlichkeit */}
                <div>
                  <label htmlFor="ownResponsibility" className="block text-sm font-medium text-gray-300 mb-2">
                    Sind Sie teilweise oder vollständig für den Ausfall verantwortlich? <span className="text-red-400">*</span>
                  </label>
                  <select
                    id="ownResponsibility"
                    name="ownResponsibility"
                    value={formData.ownResponsibility || ''}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="">Bitte wählen</option>
                    <option value="PARTIAL">Teilweise verantwortlich</option>
                    <option value="FULL">Vollständig verantwortlich</option>
                    <option value="NOT_INVOLVED">Unbeteiligt</option>
                  </select>
                </div>
              </>
            )}

            {/* PRIVATKUNDEN */}
            {!isBusiness && (
              <>
                {/* Betroffene Dienste */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Betroffene Dienste <span className="text-red-400">*</span>
                  </label>
                  <div className="space-y-2 max-h-48 overflow-y-auto bg-gray-700/30 border border-gray-600 rounded-lg p-4">
                    {services.length > 0 ? (
                      services.map((service) => (
                        <label key={service.id} className="flex items-center space-x-3 hover:bg-gray-600/50 rounded p-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.affectedServices?.includes(service.id) || false}
                            onChange={() => handleMultiSelect('affectedServices', service.id)}
                            className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                          />
                          <span className="text-gray-300">{service.name} ({service.type})</span>
                        </label>
                      ))
                    ) : (
                      <p className="text-gray-400 text-sm">Keine Dienste verfügbar</p>
                    )}
                  </div>
                </div>

                {/* Minderleistung */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      name="serviceIssue"
                      checked={formData.serviceIssue || false}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                    />
                    <span className="text-gray-300">Besteht eine Minderleistung unsererseits?</span>
                  </label>
                </div>

                {formData.serviceIssue && (
                  <div>
                    <label htmlFor="serviceIssueType" className="block text-sm font-medium text-gray-300 mb-2">
                      Art der Minderleistung <span className="text-red-400">*</span>
                    </label>
                    <select
                      id="serviceIssueType"
                      name="serviceIssueType"
                      value={formData.serviceIssueType || ''}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent [&>option]:bg-gray-900 [&>option]:text-white"
                    >
                      <option value="">Bitte wählen</option>
                      <option value="SPEED">Geschwindigkeit der Internetverbindung</option>
                      <option value="PACKET_LOSS">Paketverlust</option>
                      <option value="HIGH_PING">Unüblich hoher Ping</option>
                      <option value="MISSING_PERFORMANCE">Gebuchte Leistung nicht erhalten</option>
                      <option value="OTHER">Sonstige</option>
                    </select>
                  </div>
                )}

                {formData.serviceIssueType === 'OTHER' && (
                  <div>
                    <label htmlFor="serviceIssueOther" className="block text-sm font-medium text-gray-300 mb-2">
                      Beschreibung der Minderleistung <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      id="serviceIssueOther"
                      name="serviceIssueOther"
                      value={formData.serviceIssueOther || ''}
                      onChange={handleInputChange}
                      required
                      rows={4}
                      className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
                      placeholder="Beschreiben Sie die Minderleistung"
                    />
                  </div>
                )}

                {/* Weitere Probleme */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Besteht eines der folgenden Probleme? (Mehrfachauswahl möglich)
                  </label>
                  <div className="space-y-2 bg-gray-700/30 border border-gray-600 rounded-lg p-4">
                    {[
                      { value: 'DATA_LOSS', label: 'Datenverlust' },
                      { value: 'SERVICE_UNAVAILABLE', label: 'Nicht verfügbarer Dienst' },
                      { value: 'UPTIME_GUARANTEE', label: 'Uptime-Garantie nicht eingehalten' },
                    ].map((problem) => (
                      <label key={problem.value} className="flex items-center space-x-3 hover:bg-gray-600/50 rounded p-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.additionalProblems?.includes(problem.value) || false}
                          onChange={() => handleMultiSelect('additionalProblems', problem.value)}
                          className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                        />
                        <span className="text-gray-300">{problem.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Wie wurde der Ausfall festgestellt */}
            <div>
                  <label htmlFor="outageDetection" className="block text-sm font-medium text-gray-300 mb-2">
                    Wie wurde der Ausfall festgestellt? <span className="text-red-400">*</span>
              </label>
              <select
                    id="outageDetection"
                    name="outageDetection"
                    value={formData.outageDetection || ''}
                onChange={handleInputChange}
                    required
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                    <option value="">Bitte wählen</option>
                    <option value="OWN_MONITORING">Eigene Überwachung</option>
                    <option value="VISITOR_REPORT">Besucher</option>
                    <option value="THIRD_PARTY">Meldung durch Dritte</option>
                    <option value="MONITORING">Monitoring</option>
                    <option value="OTHER">Sonstige</option>
              </select>
            </div>

                {formData.outageDetection === 'OTHER' && (
            <div>
                    <label htmlFor="outageDetectionOther" className="block text-sm font-medium text-gray-300 mb-2">
                Beschreibung <span className="text-red-400">*</span>
              </label>
              <textarea
                      id="outageDetectionOther"
                      name="outageDetectionOther"
                      value={formData.outageDetectionOther || ''}
                      onChange={handleInputChange}
                      required
                      rows={3}
                      className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
                      placeholder="Wie wurde der Ausfall festgestellt?"
                    />
                  </div>
                )}

                {/* Verantwortlichkeit bei Privatkunden */}
                <div>
                  <label htmlFor="ownResponsibilityPrivate" className="block text-sm font-medium text-gray-300 mb-2">
                    Sind Sie für den Ausfall teilweise oder vollständig verantwortlich? <span className="text-red-400">*</span>
                  </label>
                  <select
                    id="ownResponsibilityPrivate"
                    name="ownResponsibilityPrivate"
                    value={formData.ownResponsibilityPrivate || ''}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="">Bitte wählen</option>
                    <option value="PARTIAL">Teilweise verantwortlich</option>
                    <option value="FULL">Vollständig verantwortlich</option>
                    <option value="NOT_INVOLVED">Unbeteiligt</option>
                  </select>
                </div>

                {/* Datenverlust bei Privatkunden */}
                <div>
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      name="dataLoss"
                      checked={formData.dataLoss || false}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                    />
                    <span className="text-gray-300">Haben Sie einen Datenverlust erlitten?</span>
                  </label>
                </div>
              </>
            )}

            {/* GEMEINSAM - Schadensersatz */}
            <div className="border-t border-gray-600 pt-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-200 mb-4">Schadensersatz-Anspruch</h3>
              
              <div className="mb-4">
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    name="claimCompensation"
                    checked={formData.claimCompensation || false}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                  />
                  <span className="text-gray-300">Fordern Sie Schadensersatz?</span>
                </label>
              </div>

              {formData.claimCompensation && (
                <>
                  <div className="mb-4">
                    <label htmlFor="compensationAmount" className="block text-sm font-medium text-gray-300 mb-2">
                      Betrag in € <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      id="compensationAmount"
                      name="compensationAmount"
                      value={formData.compensationAmount || ''}
                      onChange={handleAmountChange}
                      required
                      className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="0.00"
                      pattern="^\d+(\.\d{1,2})?$"
                    />
                  </div>

                  <div className="mb-4">
                    <label htmlFor="compensationDocuments" className="block text-sm font-medium text-gray-300 mb-2">
                      Zum Nachweis erforderliche Dokumente <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="file"
                      id="compensationDocuments"
                      name="compensationDocuments"
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                      multiple
                      required
                      className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent [&>option]:bg-gray-900 [&>option]:text-white"
                    />
                    <p className="text-xs text-gray-400 mt-1">PDF, JPG, PNG oder DOCX (max. 10MB pro Datei)</p>
                  </div>

                  <div>
                    <label htmlFor="compensationCalculation" className="block text-sm font-medium text-gray-300 mb-2">
                      Wie wurde der Schaden berechnet? <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      id="compensationCalculation"
                      name="compensationCalculation"
                      value={formData.compensationCalculation || ''}
                onChange={handleInputChange}
                required
                      rows={4}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
                      placeholder="Erklären Sie, wie Sie den Schadensbetrag berechnet haben"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Sonderkündigung */}
            <div className="border-t border-gray-600 pt-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-200 mb-4">Sonderkündigung</h3>
              
              <div className="mb-4">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="requestTermination"
                    checked={formData.requestTermination || false}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500 flex-shrink-0"
                  />
                  <span className="text-gray-300">
                    Ich möchte eine Sonderkündigung aussprechen (Begründung erforderlich)
                  </span>
                </label>
              </div>

              {formData.requestTermination && (
                <div>
                  <label htmlFor="terminationReason" className="block text-sm font-medium text-gray-300 mb-2">
                    Begründung der Sonderkündigung <span className="text-red-400">*</span>
                  </label>
                  <textarea
                    id="terminationReason"
                    name="terminationReason"
                    value={formData.terminationReason || ''}
                    onChange={handleInputChange}
                    required
                    rows={4}
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
                    placeholder="Bitte begründen Sie Ihre Sonderkündigung..."
                  />
                </div>
              )}
            </div>

            {/* Abmahnung */}
            <div className="border-t border-gray-600 pt-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-200 mb-4">Abmahnung</h3>
              
              <div className="mb-4">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="requestWarning"
                    checked={formData.requestWarning || false}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500 flex-shrink-0"
                  />
                  <span className="text-gray-300">
                    Ich möchte eine Abmahnung aussprechen (Begründung erforderlich)
                  </span>
                </label>
              </div>

              {formData.requestWarning && (
                <div>
                  <label htmlFor="warningReason" className="block text-sm font-medium text-gray-300 mb-2">
                    Begründung der Abmahnung <span className="text-red-400">*</span>
                  </label>
                  <textarea
                    id="warningReason"
                    name="warningReason"
                    value={formData.warningReason || ''}
                    onChange={handleInputChange}
                    required
                    rows={4}
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
                    placeholder="Bitte begründen Sie Ihre Abmahnung..."
                  />
                </div>
              )}
            </div>

            {/* Kontaktdaten */}
            <div className="border-t border-gray-600 pt-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-200 mb-4">Kontaktdaten</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label htmlFor="contactEmail" className="block text-sm font-medium text-gray-300 mb-2">
                    E-Mail-Adresse <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="email"
                    id="contactEmail"
                    name="contactEmail"
                    value={formData.contactEmail || ''}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="ihre.email@example.com"
                  />
                </div>

                <div>
                  <label htmlFor="contactPhone" className="block text-sm font-medium text-gray-300 mb-2">
                    Telefonnummer
                  </label>
                  <input
                    type="tel"
                    id="contactPhone"
                    name="contactPhone"
                    value={formData.contactPhone || ''}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="+49 123 456789"
                  />
                </div>
              </div>

              {/* Adressauswahl */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Adresse für die Schadensmeldung <span className="text-red-400">*</span>
                </label>
                <AddressSelector
                  selectedAddress={selectedAddress}
                  onAddressSelect={handleAddressSelect}
                  onAddressChange={handleAddressChange}
                  onAddressesChange={handleAddressesChange}
                  addresses={addresses}
                  allowAddNew={false}
                />
              </div>
            </div>

            {/* Sonstige Anmerkungen */}
            <div className="border-t border-gray-600 pt-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-200 mb-4">Sonstige Anmerkungen</h3>
              
              <div>
                <label htmlFor="additionalNotes" className="block text-sm font-medium text-gray-300 mb-2">
                  Haben Sie noch weitere Anmerkungen oder Informationen, die wir wissen sollten?
                </label>
                <textarea
                  id="additionalNotes"
                  name="additionalNotes"
                  value={formData.additionalNotes || ''}
                  onChange={handleInputChange}
                  rows={6}
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
                  placeholder="Hier können Sie weitere Anmerkungen, Details oder Informationen hinzufügen, die für die Bearbeitung Ihrer Schadensmeldung relevant sein könnten..."
                />
              </div>
            </div>

            {/* Hinweise für Privatpersonen */}
            {!isBusiness && (
              <div className="border-t border-orange-600 pt-6 mt-6">
                <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-4">
                  <h3 className="text-orange-300 font-semibold mb-3">⚠️ Wichtige Hinweise für Privatkunden</h3>
                  <p className="text-orange-200 text-sm mb-3">
                    Mglicherweise nicht ersatzfähig sind alle sogenannten Folgeschäden, wie etwa:
                  </p>
                  <ul className="text-orange-200 text-sm space-y-1 mb-3">
                    <li>• Entgangener Gewinn oder Umsatz (auch bei Privatkunden mit Nebeneinnahmen)</li>
                    <li>• Ausgebliebene Werbeeinnahmen</li>
                    <li>• Image- oder Reputationsschäden</li>
                    <li>• Verlorene Arbeitszeit / Aufwand / Ärger</li>
                    <li>• Ausgefallene Besucherzahlen oder Rankingverluste</li>
                  </ul>
                  <p className="text-orange-300 text-xs mt-3 font-semibold">
                    Rechtliche Grundlage:
                  </p>
                  <ul className="text-orange-200 text-xs space-y-1">
                    <li>§ 249 BGB (Naturalrestitution)</li>
                    <li>§ 252 BGB (entgangener Gewinn – nur bei &quot;Sicherheit des Eintritts&quot;)</li>
                    <li>BGH, Urteil vom 11.05.2011 – VIII ZR 289/09: Kein Ersatz für abstrakten Nutzungsausfall oder Komforteinbußen</li>
                    <li className="mt-2">Ansonsten gelten Haftungsregelungen nach in Deutschland geltenden Gesetzen und den AGB</li>
                    <br />
                    <li className="mt-2">Gerne lassen wir durch unseren Versicherungsmakler prüfen, ob Ihr Anspruch ersatzfähig ist.</li>
                  </ul>
                </div>
              </div>
            )}

            {/* Unterschrift */}
            <div className="border-t border-gray-600 pt-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-200 mb-4">Unterschrift</h3>
              
              <div>
                <label htmlFor="signature" className="block text-sm font-medium text-gray-300 mb-2">
                  Unterschrift (Name) <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  id="signature"
                  name="signature"
                  value={formData.signature || ''}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Bitte geben Sie Ihren vollständigen Namen zur Unterschrift ein"
                />
                <p className="text-xs text-gray-400 mt-2">
                  Bitte geben Sie Ihren vollständigen Namen ein, um die Schadensmeldung zu unterzeichnen.
                </p>
              </div>
            </div>

            {/* Zustimmungen und Bestätigungen */}
            <div className="border-t border-gray-600 pt-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-200 mb-4">Bestätigungen und Zustimmungen</h3>
              
              <div className="space-y-4">
                {/* Nur für Unternehmen */}
                {isBusiness && (
                  <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-4">
                    <label className="flex items-start space-x-3 cursor-pointer">
                      <input
                        type="checkbox"
                        name="authorizedToReport"
                        checked={formData.authorizedToReport || false}
                        onChange={handleInputChange}
                        required
                        className="mt-1 w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500 flex-shrink-0"
                      />
                      <span className="text-gray-300 text-sm">
                        <span className="font-semibold text-red-400">*</span> Ich bin berechtigt, diese Meldung im Namen des registrierten Unternehmens abzugeben.
                      </span>
                    </label>
                  </div>
                )}

                {/* Wahrheitsgemäßigkeit */}
                <div className="bg-orange-500/5 border border-orange-500/20 rounded-lg p-4">
                  <label className="flex items-start space-x-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="confirmTruthfulness"
                      checked={formData.confirmTruthfulness || false}
                      onChange={handleInputChange}
                      required
                      className="mt-1 w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500 flex-shrink-0"
                    />
                    <span className="text-gray-300 text-sm">
                      <span className="font-semibold text-red-400">*</span> Ich bestätige, dass die oben gemachten Angaben der Wahrheit entsprechen und zum aktuellen Zeitpunkt der Meldung meinem eigenen Wissensstand entsprechen. Sollten sich neue Erkenntnisse ergeben, werde ich diese zeitnah mitteilen. Eine Zuwiderhandlung und Zurückhaltung von Informationen kann eine Straftat darstellen.
                    </span>
                  </label>
                </div>

                {/* Datenweitergabe */}
                <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-4">
                  <label className="flex items-start space-x-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="confirmDataSharing"
                      checked={formData.confirmDataSharing || false}
                      onChange={handleInputChange}
                      required
                      className="mt-1 w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500 flex-shrink-0"
                    />
                    <span className="text-gray-300 text-sm">
                      <span className="font-semibold text-red-400">*</span> Ich bin damit einverstanden, dass die oben angegebenen Informationen sowie die zur Schadenregulierung erforderlichen Kontodaten (einschließlich Name, hinterlegter Anschriften und weiterer notwendiger Kontoinformationen, wie z. B. Kontostatus) an den Versicherungsmakler Finanschecks VSU GmbH (Vermittlerregister-Nr. D-4JWU-0JSP5-63) und an die Hiscox SA als zuständige Versicherungsgesellschaft weitergegeben und durch diese verarbeitet werden dürfen. Die Weitergabe und Verarbeitung erfolgen ausschließlich zum Zweck der Prüfung, Bearbeitung und Regulierung des gemeldeten Versicherungsfalls, zur Vertretung der versicherten Interessen der Pflug Media Services GbR durch die Finanschecks VSU GmbH gegenüber der Hiscox SA, sowie zur Wahrnehmung rechtlicher Ansprüche oder Abwehr unberechtigter Forderungen im Zusammenhang mit diesem Schadenfall. Ich wurde darüber informiert, dass ich diese Einwilligung jederzeit mit Wirkung für die Zukunft widerrufen kann. Im Falle eines Widerrufs kann die weitere Bearbeitung oder Regulierung des Schadens sowie die Vertretung gegenüber der Versicherung nicht mehr erfolgen, sodass dadurch der Anspruch auf Schadenregulierung oder rechtliche Vertretung erlöschen kann. Eine weitergehende Nutzung oder Weitergabe der Daten zu anderen Zwecken, insbesondere zu Werbe- oder Marketingzwecken, ist ausgeschlossen.
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-gray-600">
              <button
                type="button"
                onClick={() => router.push('/cp/support')}
                className="px-6 py-3 bg-gray-600 hover:bg-gray-500 text-white font-medium rounded-lg transition-colors duration-200"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={isSubmitting || 
                  !formData.confirmTruthfulness || 
                  !formData.confirmDataSharing || 
                  (isBusiness && !formData.authorizedToReport) ||
                  !selectedAddress ||
                  !formData.signature}
                className={`px-6 py-3 font-medium rounded-lg transition-all duration-200 ${
                  isSubmitting || 
                  !formData.confirmTruthfulness || 
                  !formData.confirmDataSharing || 
                  (isBusiness && !formData.authorizedToReport) ||
                  !selectedAddress ||
                  !formData.signature
                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg hover:shadow-xl'
                }`}
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Meldung wird übermittelt...
                  </span>
                ) : (
                  'Schadensmeldung absenden'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </CPLayout>
  );
}
