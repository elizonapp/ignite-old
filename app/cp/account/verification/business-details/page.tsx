'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/lib/hooks';
import { useRouter } from 'next/navigation';

interface BusinessDetails {
  id?: string;
  companyName: string;
  taxNumber?: string;
  vatNumber?: string;
  businessType: string;
  isRegisteredBusiness: boolean;
  isRegisteredVerein: boolean;
  isSociety: boolean;
  isAuthorizedPerson: boolean;
  hasHandelsregister: boolean;
  hasGewerbeanmeldung: boolean;
}

const BUSINESS_TYPES = [
  { value: 'INDIVIDUAL', label: 'Einzelunternehmer' },
  { value: 'VEREIN', label: 'Verein' },
  { value: 'GESELLSCHAFT', label: 'Gesellschaft' },
  { value: 'CORPORATION', label: 'Kapitalgesellschaft' }
];

export default function BusinessDetailsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [formData, setFormData] = useState<BusinessDetails>({
    companyName: '',
    taxNumber: '',
    vatNumber: '',
    businessType: 'INDIVIDUAL',
    isRegisteredBusiness: false,
    isRegisteredVerein: false,
    isSociety: false,
    isAuthorizedPerson: false,
    hasHandelsregister: false,
    hasGewerbeanmeldung: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user?.accountType !== 'BUSINESS') {
      router.push('/cp/account/verification');
      return;
    }
    loadBusinessDetails();
  }, [user, router]);

  const loadBusinessDetails = async () => {
    try {
      const response = await fetch('/api/verification/business-details');
      if (response.ok) {
        const data = await response.json();
        if (data.businessDetails) {
          setFormData(data.businessDetails);
        }
      }
    } catch (err) {
      console.error('Failed to load business details:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof BusinessDetails, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const response = await fetch('/api/verification/business-details', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Geschäftsdetails erfolgreich gespeichert!');
        setFormData(data.businessDetails);
        
        // Redirect after delay
        setTimeout(() => {
          router.push('/cp/account/verification');
        }, 2000);
      } else {
        setError(data.error || 'Fehler beim Speichern der Geschäftsdetails');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Speichern');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 py-12">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-700 rounded w-1/4 mb-6"></div>
            <div className="space-y-4">
              <div className="h-32 bg-gray-700 rounded"></div>
              <div className="h-32 bg-gray-700 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 py-12">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Geschäftsdetails
          </h1>
          <p className="text-gray-400">
            Geben Sie die Details zu Ihrem Unternehmen an
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
            {error && (
              <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4 mb-6">
                <p className="text-red-400">{error}</p>
              </div>
            )}

            {success && (
              <div className="bg-green-900/20 border border-green-700/50 rounded-lg p-4 mb-6">
                <p className="text-green-400">{success}</p>
              </div>
            )}

            {/* Company Name */}
            <div className="mb-6">
              <label htmlFor="companyName" className="block text-sm font-medium text-gray-300 mb-2">
                Firmenname *
              </label>
              <input
                type="text"
                id="companyName"
                value={formData.companyName}
                onChange={(e) => handleInputChange('companyName', e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Geben Sie den Firmennamen ein"
              />
            </div>

            {/* Business Type */}
            <div className="mb-6">
              <label htmlFor="businessType" className="block text-sm font-medium text-gray-300 mb-2">
                Geschäftstyp *
              </label>
              <select
                id="businessType"
                value={formData.businessType}
                onChange={(e) => handleInputChange('businessType', e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                {BUSINESS_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Tax Number */}
            <div className="mb-6">
              <label htmlFor="taxNumber" className="block text-sm font-medium text-gray-300 mb-2">
                Steuernummer
              </label>
              <input
                type="text"
                id="taxNumber"
                value={formData.taxNumber || ''}
                onChange={(e) => handleInputChange('taxNumber', e.target.value)}
                className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Steuernummer (optional)"
              />
            </div>

            {/* VAT Number */}
            <div className="mb-6">
              <label htmlFor="vatNumber" className="block text-sm font-medium text-gray-300 mb-2">
                Umsatzsteuer-ID
              </label>
              <input
                type="text"
                id="vatNumber"
                value={formData.vatNumber || ''}
                onChange={(e) => handleInputChange('vatNumber', e.target.value)}
                className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Umsatzsteuer-ID (optional)"
              />
            </div>
          </div>

          {/* Business Registration Questions */}
          <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
            <h2 className="text-xl font-semibold text-white mb-6">Registrierungsstatus</h2>
            
            {/* Verein Questions */}
            {formData.businessType === 'VEREIN' && (
              <div className="space-y-4 mb-6">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isRegisteredVerein"
                    checked={formData.isRegisteredVerein}
                    onChange={(e) => handleInputChange('isRegisteredVerein', e.target.checked)}
                    className="h-4 w-4 text-indigo-600 border-gray-600 rounded focus:ring-indigo-500 bg-gray-700"
                  />
                  <label htmlFor="isRegisteredVerein" className="ml-2 text-sm text-gray-300">
                    Sind Sie ein eingetragener Verein?
                  </label>
                </div>
              </div>
            )}

            {/* Gesellschaft Questions */}
            {formData.businessType === 'GESELLSCHAFT' && (
              <div className="space-y-4 mb-6">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="hasHandelsregister"
                    checked={formData.hasHandelsregister}
                    onChange={(e) => handleInputChange('hasHandelsregister', e.target.checked)}
                    className="h-4 w-4 text-indigo-600 border-gray-600 rounded focus:ring-indigo-500 bg-gray-700"
                  />
                  <label htmlFor="hasHandelsregister" className="ml-2 text-sm text-gray-300">
                    Sind Sie im Handelsregister eingetragen?
                  </label>
                </div>
                
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isSociety"
                    checked={formData.isSociety}
                    onChange={(e) => handleInputChange('isSociety', e.target.checked)}
                    className="h-4 w-4 text-indigo-600 border-gray-600 rounded focus:ring-indigo-500 bg-gray-700"
                  />
                  <label htmlFor="isSociety" className="ml-2 text-sm text-gray-300">
                    Sind Sie eine Gesellschaft (kein Einzelunternehmen)?
                  </label>
                </div>
              </div>
            )}

            {/* General Questions */}
            <div className="space-y-4 mb-6">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="hasGewerbeanmeldung"
                  checked={formData.hasGewerbeanmeldung}
                  onChange={(e) => handleInputChange('hasGewerbeanmeldung', e.target.checked)}
                  className="h-4 w-4 text-indigo-600 border-gray-600 rounded focus:ring-indigo-500 bg-gray-700"
                />
                <label htmlFor="hasGewerbeanmeldung" className="ml-2 text-sm text-gray-300">
                  Haben Sie eine Gewerbeanmeldung?
                </label>
              </div>
              
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isAuthorizedPerson"
                  checked={formData.isAuthorizedPerson}
                  onChange={(e) => handleInputChange('isAuthorizedPerson', e.target.checked)}
                  className="h-4 w-4 text-indigo-600 border-gray-600 rounded focus:ring-indigo-500 bg-gray-700"
                />
                <label htmlFor="isAuthorizedPerson" className="ml-2 text-sm text-gray-300">
                  Handeln Sie bevollmächtigt im Auftrag eines Unternehmens?
                </label>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex space-x-4">
            <button
              type="button"
              onClick={() => router.push('/cp/account/verification')}
              className="flex-1 px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700/50 transition-colors"
            >
              Zurück
            </button>
            <button
              type="submit"
              disabled={saving || !formData.companyName}
              className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
            >
              {saving ? 'Wird gespeichert...' : 'Speichern'}
            </button>
          </div>
        </form>

        {/* Information */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50 mt-8">
          <h2 className="text-xl font-semibold text-white mb-4">Information</h2>
          <div className="text-sm text-gray-400 space-y-2">
            <p>• Alle mit * markierten Felder sind Pflichtfelder</p>
            <p>• Die Angaben helfen uns bei der korrekten Dokumentenprüfung</p>
            <p>• Je nach Geschäftstyp werden unterschiedliche Dokumente benötigt</p>
            <p>• Sie können diese Angaben jederzeit ändern</p>
          </div>
        </div>
      </div>
    </div>
  );
}
