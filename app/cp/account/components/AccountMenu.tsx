"use client"

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "@/lib/hooks";

interface AccountMenuProps {
  className?: string;
}

export default function AccountMenu({ className = "" }: AccountMenuProps) {
  const pathname = usePathname();
  const { user } = useUser();

  const baseMenuItems = [
    { href: "/cp/account", label: "Kontoübersicht", icon: "👤" },
    { href: "/cp/account/edit", label: "Einstellungen", icon: "⚙️" },
    { href: "/cp/account/addfund", label: "Guthaben aufladen", icon: "💰" },
    { href: "/cp/account/transactions", label: "Transaktionsverlauf", icon: "📊" },
    { href: "/cp/account/addresses", label: "Adressen verwalten", icon: "📍" },
    { href: "/cp/account/affiliate", label: "Affiliate Programm", icon: "⭐" },
  ];

  // Add verification and upgrade items based on user type
  const additionalMenuItems = [];
  
  // Always show verification
  additionalMenuItems.push({
    href: "/cp/account/verification",
    label: "Kontoverifizierung",
    icon: "🔍"
  });

  // Show upgrade option only for personal accounts
  if (user?.accountType === 'PERSONAL') {
    additionalMenuItems.push({
      href: "/cp/account/upgrade",
      label: "Zu Geschäftskonto upgraden",
      icon: "⬆️"
    });
  }

  const menuItems = [...baseMenuItems, ...additionalMenuItems];

  return (
    <div className={`h-full min-h-full w-full p-8 sm:p-12 lg:p-14 bg-gray-800/50 backdrop-blur-lg rounded-3xl shadow-2xl border border-gray-700/40 flex flex-col gap-6 col-span-1 ${className}`}>
      <h2 className="text-2xl font-bold text-gray-100 mb-4 flex items-center gap-3">
        <span className="inline-block w-2 h-8 bg-gradient-to-b from-indigo-400 to-purple-500 rounded-full"></span>
        Menü
      </h2>
      
      {menuItems.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`block font-medium transition-all duration-200 p-3 rounded-lg border border-transparent ${
              isActive
                ? "text-indigo-400 bg-indigo-500/10 border-indigo-500/30"
                : "text-gray-400 hover:text-indigo-300 hover:bg-gray-700/30 hover:border-indigo-500/30"
            }`}
          >
            <span className="mr-3">{item.icon}</span>
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
