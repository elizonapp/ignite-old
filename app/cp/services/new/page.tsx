'use client';

import { useRouter } from 'next/navigation';
import CPNavbar from "../../components/CPNavbar";
import { ServerIcon, CpuChipIcon } from '@heroicons/react/24/outline';

const serviceOptions = [
  {
    id: 'rootserver',
    name: 'Rootserver',
    description: 'Skalierbare virtuelle Server mit flexibler Konfiguration',
    icon: ServerIcon,
    route: '/rootserver',
    color: 'indigo'
  },
  {
    id: 'dedicated',
    name: 'Bare Metal',
    description: 'Dedizierte Hardware für maximale Leistung und Kontrolle',
    icon: CpuChipIcon,
    route: '/dedicated',
    color: 'green'
  }
];

export default function NewServicePage() {
  const router = useRouter();

  const handleServiceSelect = (route: string) => {
    router.push(route);
  };

  return (
    <div className="bg-gray-900 min-h-screen">
      <CPNavbar />
      
      <div className="pt-32 px-4 sm:px-6 lg:px-8 pb-16">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-100 mb-4">
              Neuen Service bestellen
            </h1>
            <p className="text-xl text-gray-300">
              Wählen Sie den gewünschten Service-Typ und konfigurieren Sie ihn nach Ihren Bedürfnissen
            </p>
          </div>

          {/* Service Options */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {serviceOptions.map((option) => {
              const IconComponent = option.icon;
              const colorClasses = {
                indigo: {
                  border: 'border-indigo-500/20',
                  hover: 'hover:border-indigo-500/40',
                  bg: 'bg-indigo-500/5',
                  icon: 'text-indigo-400',
                  button: 'bg-indigo-600 hover:bg-indigo-700'
                },
                green: {
                  border: 'border-green-500/20',
                  hover: 'hover:border-green-500/40',
                  bg: 'bg-green-500/5',
                  icon: 'text-green-400',
                  button: 'bg-green-600 hover:bg-green-700'
                }
              };
              
              const colors = colorClasses[option.color as keyof typeof colorClasses];
              
              return (
                <div
                  key={option.id}
                  className={`relative border-2 rounded-2xl p-8 cursor-pointer transition-all duration-300 ${colors.border} ${colors.hover} ${colors.bg} group`}
                  onClick={() => handleServiceSelect(option.route)}
                >
                  {/* Icon */}
                  <div className="flex items-center justify-center w-16 h-16 mx-auto mb-6 bg-gray-800/50 rounded-xl">
                    <IconComponent className={`h-8 w-8 ${colors.icon}`} />
                  </div>

                  {/* Content */}
                  <div className="text-center">
                    <h3 className="text-2xl font-bold text-gray-100 mb-3">
                      {option.name}
                    </h3>
                    <p className="text-gray-300 mb-6 leading-relaxed">
                      {option.description}
                    </p>



                    {/* Button */}
                    <button
                      className={`w-full px-6 py-3 ${colors.button} text-white rounded-lg font-semibold transition-all duration-200 transform group-hover:scale-105`}
                    >
                      Jetzt konfigurieren
                    </button>
                  </div>

                  {/* Hover effect */}
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-transparent via-transparent to-gray-800/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>
              );
            })}
          </div>

          {/* Additional Info */}
          <div className="mt-12 text-center">
            <div className="bg-gray-800/30 rounded-xl p-6 max-w-2xl mx-auto">
              <h3 className="text-lg font-semibold text-gray-100 mb-3">
                Brauchen Sie Hilfe bei der Auswahl?
              </h3>
              <p className="text-gray-300 mb-4">
                Unsere Experten helfen Ihnen gerne dabei, den richtigen Service für Ihre Anforderungen zu finden.
              </p>
              <button
                onClick={() => router.push('/cp/support/create')}
                className="px-6 py-2 bg-gray-700 text-gray-200 rounded-lg hover:bg-gray-600 transition-colors"
              >
                Support kontaktieren
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}