import Image from "next/image"
import Link from "next/link"
import { SE } from "country-flag-icons/react/3x2"

const navigation = {
  legal: [
    { name: 'AGB', href: 'https://pflug-media-services.de/legal/elizon/agb' },
    { name: 'Datenschutz', href: 'https://pflug-media-services.de/legal/elizon/datenschutz' },
    { name: 'Widerrufsrecht', href: 'https://pflug-media-services.de/legal/elizon/widerrufsrecht' },
    { name: 'Impressum', href: 'https://pflug-media-services.de/legal/elizon/impressum' },
    { name: 'Nutzungsrichtlinien', href: 'https://pflug-media-services.de/legal/elizon/usage' },
  ],
}

export default function Footer() {
  return (
    <footer className="bg-gray-900 border-t border-gray-800">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        {/* Logo & Description */}
        <div className="flex flex-col items-center text-center space-y-6 mb-8">
          <Image
            width={120}
            height={34}
            alt="elizon"
            src="/logo.png"
            className="h-8 w-auto"
          />
          <p className="text-sm text-gray-400 max-w-2xl">
            Ein Angebot der{' '}
            <Link 
              href="https://pflug-media-services.de" 
              className="text-blue-400 hover:text-blue-300 transition-colors"
            >
              Pflug Media Services GbR
            </Link>
            &nbsp;• Make your dreams become reality.
          </p>
        </div>

        {/* Legal Links */}
        <div className="border-t border-gray-800 pt-8">
          <nav className="flex flex-wrap justify-center gap-x-8 gap-y-3 mb-6">
            {navigation.legal.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Copyright */}
          <div className="text-center space-y-3">
            <p className="text-xs text-gray-500">
              &copy; 2024-{new Date().getFullYear()}{' '}
              <Link href="/" className="text-blue-400 hover:text-blue-300 transition-colors">
                elizon.app
              </Link>
              {' '} | Design concept made with <span className="text-red-400">♥</span> in Sweden <SE className="w-3 h-3 inline-block rounded-full" />
            </p>
            
            {/* Disclaimer */}
            <div className="text-xs text-gray-600 max-w-4xl mx-auto">
              <p>
                Intel® Xeon™ und AMD® EPYC™ sind eingetragene Marken der Intel Corporation bzw. Advanced Micro Devices, Inc. 
                Wir stehen nicht in Verbindung mit diesen Unternehmen und verwenden die Marken ausschließlich zur Beschreibung 
                der angebotenen Produkte. Alle Rechte verbleiben bei den jeweiligen Inhabern.
              </p>
              <p className="mt-2">
                Alle Preise verstehen sich inkl. 19% MwSt. Preise können je nach Konfiguration variieren.
              </p>
            </div>
            {/* Mollie */}
            <div className="text-xs text-gray-500 max-w-4xl mx-auto flex justify-center items-center">
              <p>Payments processed by &nbsp;</p>
              <Image className="w-8" style={{ objectFit: "contain" }} src="/mollie-logo.svg" alt="Mollie" width={10} height={10} />
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
