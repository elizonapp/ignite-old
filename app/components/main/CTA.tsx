import Image from 'next/image'
import Link from 'next/link'
import { 
  CloudArrowUpIcon,
  PaperClipIcon,
  ArchiveBoxIcon,
  ArrowRightIcon,
  CheckCircleIcon
} from '@heroicons/react/20/solid'

const features = [
  {
    name: 'Kundenorientierte Lösungen',
    description: 'Von öffentlichen IP-Adressen bis hin zu privaten Anbindungen haben wir viele Möglichkeiten, um Ihre Ansprüche zu erfüllen.',
    icon: CloudArrowUpIcon,
  },
  {
    name: 'DDoS Protection',
    description: 'Unsere Systeme sind über unseren ESTLN-Technologiestack direkt mit einer DDoS Protection von bis zu 1.3 Tbit/s Kapazität verbunden, um maximale Stabilität und einen ungestörten Betrieb zu gewährleisten.',
    icon: PaperClipIcon,
  },
  {
    name: 'Tägliche Backups',
    description: 'Alle Cloud Compute Server werden täglich gesichert, sodass Sie jederzeit eine Wiederherstellung Ihrer Daten bis auf 3 Tage rückwirkend auslösen können.',
    icon: ArchiveBoxIcon,
  },
]

export default function CTA() {
  return (
    <div className="bg-gray-900">
      {/* Main CTA Section */}
      <div className="relative isolate overflow-hidden bg-gradient-to-br from-indigo-900/20 via-gray-900 to-blue-900/20 py-24 sm:py-32">
        {/* Background Pattern */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 -z-10 size-full stroke-white/10 [mask-image:radial-gradient(100%_100%_at_top_right,white,transparent)]"
        >
          <defs>
            <pattern
              x="50%"
              y={-1}
              id="cta-pattern"
              width={200}
              height={200}
              patternUnits="userSpaceOnUse"
            >
              <path d="M.5 200V.5H200" fill="none" />
            </pattern>
          </defs>
          <svg x="50%" y={-1} className="overflow-visible fill-gray-800/20">
            <path
              d="M-200 0h201v201h-201Z M600 0h201v201h-201Z M-400 600h201v201h-201Z M200 800h201v201h-201Z"
              strokeWidth={0}
            />
          </svg>
          <rect fill="url(#cta-pattern)" width="100%" height="100%" strokeWidth={0} />
        </svg>

        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl sm:text-center">
            <h2 className="text-base font-semibold leading-7 text-indigo-400">Ihr Partner für IT-Lösungen</h2>
            <p className="mt-2 text-4xl font-semibold tracking-tight text-pretty text-white sm:text-5xl sm:text-balance">
              Weil es um mehr als Server geht.
            </p>
            <p className="mt-6 text-lg leading-8 text-gray-300">
              Vertrauen Sie auf bewährte Technologie, schnellen Support und transparente Preise. 
              Starten Sie noch heute mit Ihrem ersten Server.
            </p>
          </div>

          {/* CTA Buttons */}
          <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/rootserver"
              className="group inline-flex items-center gap-x-2 rounded-md bg-indigo-600 px-8 py-4 text-base font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-all duration-200"
            >
              Server bestellen
              <ArrowRightIcon className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href="/cp/signup"
              className="group inline-flex items-center gap-x-2 rounded-md bg-white/10 px-8 py-4 text-base font-semibold text-white ring-1 ring-inset ring-white/20 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transition-all duration-200"
            >
              Kostenlos registrieren
            </Link>
          </div>
        </div>
      </div>

      {/* Image Section */}
      <div className="relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="relative">
            <Image
              alt="Server Frontalansicht"
              src="/servers.jpg"
              width={2432}
              height={1442}
              className="mb-[-12%] rounded-xl ring-1 shadow-2xl ring-white/10"
            />
            <div aria-hidden="true" className="relative">
              <div className="absolute -inset-x-20 bottom-0 bg-gradient-to-t from-gray-900 pt-[7%]" />
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="mx-auto mt-16 max-w-7xl px-6 sm:mt-20 md:mt-24 lg:px-8 pb-16">
        <dl className="mx-auto grid max-w-2xl grid-cols-1 gap-x-6 gap-y-10 text-base/7 text-gray-300 sm:grid-cols-2 lg:mx-0 lg:max-w-none lg:grid-cols-3 lg:gap-x-8 lg:gap-y-16">
          {features.map((feature) => (
            <div key={feature.name} className="relative pl-9">
              <dt className="inline font-semibold text-white">
                <feature.icon aria-hidden="true" className="absolute top-1 left-1 size-5 text-indigo-500" />
                {feature.name}
              </dt>
              <br />
              <dd className="inline mt-2 block">{feature.description}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Final CTA */}
      <div className="bg-gray-800/50 py-16">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="text-center">
            <h3 className="text-2xl font-semibold text-white mb-4">
              Bereit für den nächsten Schritt?
            </h3>
            <p className="text-lg text-gray-300 mb-8 max-w-2xl mx-auto">
              Starten Sie noch heute mit Ihrem ersten Server. Unsere Experten stehen Ihnen bei der Einrichtung zur Seite.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/rootserver"
                className="inline-flex items-center gap-x-2 rounded-md bg-white/10 px-6 py-3 text-sm font-semibold text-white ring-1 ring-inset ring-white/20 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transition-all duration-200"
              >
                Rootserver
              </Link>
              <Link
                href="/dedicated"
                className="inline-flex items-center gap-x-2 rounded-md bg-white/10 px-6 py-3 text-sm font-semibold text-white ring-1 ring-inset ring-white/20 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transition-all duration-200"
              >
                Dedicated Server
              </Link>
              <Link
                href="/cp/support/create"
                className="inline-flex items-center gap-x-2 rounded-md bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-all duration-200"
              >
                Beratung anfragen
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
