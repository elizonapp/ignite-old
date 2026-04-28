import type { Metadata } from "next";
import "./globals.css";
import DevPanel from "./components/DevPanel";
import { CartProvider } from "./components/CartProvider";

// Using local system fonts for development
const geistSans = {
  variable: "--font-geist-sans",
};

const geistMono = {
  variable: "--font-geist-mono",
};

export const metadata: Metadata = {
  title: "elizon.app",
  description: "Jetzt VPS oder Rootserver mieten",
  keywords: [
    "elizon",
    "hosting",
    "cloud",
    "gameserver",
    "vps",
    "kvm",
    "amd epyc",
    "intel xeon",
    "budget hosting",
    "affordable hosting",
    "virtual private server",
    "deutschland",
    "server mieten",
    "günstig",
  ],
  authors: [{ name: "elizon" }],
  creator: "elizon",
  icons: {
    icon: "/favicon.ico",
    apple: "/favicon.png",
    shortcut: "/favicon-16x16.png",
  },
  openGraph: {
    title: "elizon.app",
    description: "Jetzt VPS oder Rootserver mieten",
    url: "https://elizon.app",
    siteName: "elizon.app",
    images: [
      {
        url: "https://elizon.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "elizon.app - Jetzt VPS oder Rootserver mieten",
      },
    ],
    locale: "de_DE",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de">
      <head>
        <script
          src={`https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY}&libraries=places&loading=async`}
          async
          defer
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
      <div className="transition-all duration-300 ease-in-out min-h-screen bg-gray-900">
        <CartProvider>
          {children}
          <DevPanel />
        </CartProvider>
      </div>
      </body>
    </html>
  );
}
