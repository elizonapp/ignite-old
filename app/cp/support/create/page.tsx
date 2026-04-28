'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import CPLayout from "@/app/cp/components/layout/CPLayout";
import { apiClient } from "@/lib/api-client";
import { GeneralNavigation, GeneralQuickActions } from '@/app/cp/components/navigation';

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

export default function CreateSupportTicketPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'General'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sidebarItems = GeneralNavigation();
  const quickActions = GeneralQuickActions();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await apiClient.createTicket(formData);
      
      if (response.error) {
        setError(response.error);
      } else {
        // Success - redirect to support page
        router.push('/cp/support');
      }
    } catch (error) {
      setError('Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <CPLayout
      title="Support-Ticket erstellen"
      description="Beschreiben Sie Ihr Anliegen und wir helfen Ihnen so schnell wie möglich."
      sidebarItems={sidebarItems}
      quickActions={quickActions}
    >
      <div className="space-y-6">
        {/* Form */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-gray-700/50">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                <p className="text-red-400">{error}</p>
              </div>
            )}

            {/* Title Field */}
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-2">
                Betreff <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Kurze Beschreibung Ihres Problems"
              />
            </div>

            {/* Category Field */}
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-300 mb-2">
                Kategorie
              </label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent [&>option]:bg-gray-900 [&>option]:text-white"
              >
                <option value="General">Allgemein</option>
                <option value="Technical">Technisch</option>
                <option value="Billing">Abrechnung</option>
                <option value="Account">Account</option>
                <option value="Services">Services</option>
              </select>
            </div>

            {/* Description Field */}
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-300 mb-2">
                Beschreibung <span className="text-red-400">*</span>
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                required
                rows={8}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
                placeholder="Beschreiben Sie Ihr Problem detailliert. Je mehr Informationen Sie bereitstellen, desto besser können wir Ihnen helfen."
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-6">
              <button
                type="button"
                onClick={() => router.push('/cp/support')}
                className="px-6 py-3 bg-gray-600 hover:bg-gray-500 text-white font-medium rounded-lg transition-colors duration-200"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !formData.title.trim() || !formData.description.trim()}
                className={`px-6 py-3 font-medium rounded-lg transition-all duration-200 ${
                  isSubmitting || !formData.title.trim() || !formData.description.trim()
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
                    Ticket wird erstellt...
                  </span>
                ) : (
                  'Ticket erstellen'
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Help Text */}
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
          <h3 className="text-blue-300 font-medium mb-2">Hilfreiche Tipps:</h3>
          <ul className="text-blue-200 text-sm space-y-1">
            <li>• Beschreiben Sie Ihr Problem so detailliert wie möglich</li>
            <li>• Geben Sie an, welche Schritte Sie bereits unternommen haben</li>
            <li>• Bei technischen Problemen: Nennen Sie Fehlermeldungen oder Logs</li>
            <li>• Unsere durchschnittliche Antwortzeit beträgt 2-4 Stunden</li>
          </ul>
        </div>
      </div>
    </CPLayout>
  );
}