'use client'

import { useState, useEffect, useRef } from 'react'
import {
  Dialog,
  DialogPanel,
  Transition,
} from '@headlessui/react'
import {
  Bars3Icon,
  XMarkIcon,
  ChevronDownIcon,
  HomeIcon,
  ServerIcon,
  GiftIcon,
  UserIcon,
  WalletIcon,
  Cog6ToothIcon,
  ArrowLeftStartOnRectangleIcon,
  CreditCardIcon,
  ChatBubbleLeftRightIcon,
} from '@heroicons/react/24/outline'
import { BoxIcon } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useUser } from '@/lib/hooks'
import CartDropdown from './CartDropdown'

const navigationItems = [
  {
    name: 'Startseite',
    description: 'Zurück zur Hauptseite',
    href: '/',
    icon: HomeIcon,
    category: 'main'
  },
  {
    name: 'Rootserver',
    description: 'Reservierte Leistung zum kleinen Preis',
    href: '/rootserver',
    icon: BoxIcon,
    category: 'products'
  },
  {
    name: 'VPS',
    description: 'Schnelle Server mit flexibler Abrechnung',
    href: '/vps',
    icon: BoxIcon,
    category: 'products'
  },
]

const quickActions = [
  {
    name: 'Guthaben aufladen',
    href: '/cp/account/addfund',
    icon: CreditCardIcon,
    color: 'text-green-400'
  },
  {
    name: 'Profil bearbeiten',
    href: '/cp/account/edit',
    icon: ServerIcon,
    color: 'text-blue-400'
  },
  {
    name: 'Support Ticket',
    href: '/cp/support/create',
    icon: ChatBubbleLeftRightIcon,
    color: 'text-purple-400'
  }
];

interface ActiveDiscount {
  code: string
  type: 'PERCENTAGE' | 'FIXED_AMOUNT'
  value: number
  description?: string
  validUntil?: string
  minAmount?: number
  maxDiscount?: number
}

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [dealOpen, setDealOpen] = useState(true)
  const [dealDropdown, setDealDropdown] = useState(false)
  const [activeDiscount, setActiveDiscount] = useState<ActiveDiscount | null>(null)
  const [loading, setLoading] = useState(true)
  const { user, loading: userLoading, isAuthenticated, logout } = useUser()
  const [balance, setBalance] = useState<number>(0)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const dealMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchActiveDiscounts()
  }, [])

  useEffect(() => {
    // Fetch user balance when authenticated
    const fetchUserBalance = async () => {
      if (isAuthenticated && !userLoading) {
        try {
          const response = await fetch('/api/account/profile', {
            credentials: 'include'
          });
          if (response.ok) {
            const data = await response.json();
            setBalance(data.user?.balance || 0);
          }
        } catch (error) {
          console.error('Failed to fetch user balance:', error);
        }
      }
    };
    fetchUserBalance();
  }, [isAuthenticated, userLoading])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dealMenuRef.current && !dealMenuRef.current.contains(event.target as Node)) {
        setDealDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close mobile menu on escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false)
        setDealDropdown(false)
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [])

  // Refresh user data when window gains focus
  useEffect(() => {
    const handleFocus = () => {
      if (isAuthenticated && !userLoading) {
        const fetchUserBalance = async () => {
          try {
            const response = await fetch('/api/account/profile', {
              credentials: 'include'
            });
            if (response.ok) {
              const data = await response.json();
              setBalance(data.user?.balance || 0);
            }
          } catch (error) {
            console.error('Failed to fetch user balance:', error);
          }
        };
        fetchUserBalance();
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [isAuthenticated, userLoading])

  const fetchActiveDiscounts = async () => {
    try {
      const response = await fetch('/api/products/discounts?active=true')
      if (response.ok) {
        const data = await response.json()
        if (data.discounts && data.discounts.length > 0) {
          const discount = data.discounts[0]
          setActiveDiscount({
            code: discount.code,
            type: discount.type,
            value: discount.value,
            description: discount.description,
            validUntil: discount.validUntil ? new Date(discount.validUntil).toLocaleDateString('de-DE') : undefined,
            minAmount: discount.minAmount,
            maxDiscount: discount.maxDiscount
          })
        }
      }
    } catch (error) {
      console.error('Failed to fetch active discounts:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDiscountDisplay = (discount: ActiveDiscount) => {
    if (discount.type === 'PERCENTAGE') {
      return `${discount.value}% RABATT`
    } else {
      return `€${discount.value.toFixed(2)} RABATT`
    }
  }

  const formatDiscountTitle = (discount: ActiveDiscount) => {
    const discountText = formatDiscountDisplay(discount)
    return `Erhalten Sie ${discountText} ${discount.description ? discount.description : 'auf Ihre Bestellung'}!`
  }

  const formatBalance = (balance: number) => {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2
    }).format(balance);
  };

  const getDisplayName = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return user?.firstName || user?.email?.split('@')[0] || 'Benutzer';
  };

  // User menu dropdown (hover like CartDropdown)
  function UserMenuDropdown() {
    const [isOpen, setIsOpen] = useState(false);
    return (
      <div
        className="relative"
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        ref={userMenuRef}
      >
        <button
          className="flex items-center gap-x-1.5 text-sm text-gray-300 hover:text-white transition-colors px-3 py-1.5 rounded-md"
        >
          <UserIcon className="h-4 w-4" />
          <span className="hidden xl:block">{getDisplayName()}</span>
          <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
        <div className="absolute right-0 z-20 mt-1 w-52 origin-top-right">
          <Transition
            show={isOpen}
            enter="transition-all duration-150 ease-out"
            enterFrom="transform opacity-0 scale-95 -translate-y-1"
            enterTo="transform opacity-100 scale-100 translate-y-0"
            leave="transition-all duration-100 ease-in"
            leaveFrom="transform opacity-100 scale-100 translate-y-0"
            leaveTo="transform opacity-0 scale-95 -translate-y-1"
          >
            <div className="rounded-lg bg-gray-800 shadow-lg ring-1 ring-gray-700/50 border border-gray-700/50 overflow-hidden">
              <div className="py-1">
                <div className="px-3 py-2 text-xs text-gray-400 border-b border-gray-700/50">
                  {user?.email}
                </div>
                <Link
                  href="/cp/account/edit"
                  className="flex items-center gap-x-2 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700/50 hover:text-white transition-colors"
                >
                  <Cog6ToothIcon className="h-4 w-4" />
                  Einstellungen
                </Link>
                <div className="border-t border-gray-700/50 my-1"></div>
                <Link
                  href="/cp/logout"
                  className="flex items-center gap-x-2 px-3 py-2 text-sm text-red-400 hover:bg-red-900/20 transition-colors"
                >
                  <ArrowLeftStartOnRectangleIcon className="h-4 w-4" />
                  Abmelden
                </Link>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    );
  }


  return (
    <header className="relative">
      {/* Special Deal Animation Dropdown */}
      {!loading && activeDiscount && dealOpen && (
        <Transition
          show={dealOpen}
          enter="transition ease-out duration-700"
          enterFrom="opacity-0 -translate-y-8"
          enterTo="opacity-100 translate-y-0"
          leave="transition ease-in duration-300"
          leaveFrom="opacity-100 translate-y-0"
          leaveTo="opacity-0 -translate-y-8"
        >
          <div className="fixed inset-x-0 top-6 z-50 flex justify-end pointer-events-none pr-4 sm:pr-8">
            <div className="pointer-events-auto w-full max-w-md" ref={dealMenuRef}>
              {/* Announcer bar */}
              <div className={`bg-gray-900/95 backdrop-blur-md border border-gray-700 px-4 py-2 flex items-center gap-3 ${dealDropdown ? 'rounded-t-md border-b-0' : 'rounded-b-md'}`}>
                <GiftIcon className="h-4 w-4 text-blue-400" aria-hidden="true" />
                <span className="text-gray-300 text-sm flex-1">
                  <span className="hidden sm:inline">{formatDiscountTitle(activeDiscount)}</span>
                  <span className="sm:hidden">Sonderangebot verfügbar!</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setDealDropdown(!dealDropdown)}
                    className="text-gray-400 hover:text-gray-200 p-1 rounded transition-colors"
                    aria-label={dealDropdown ? "Code ausblenden" : "Code anzeigen"}
                  >
                    <ChevronDownIcon className={`h-4 w-4 transition-transform duration-200 ${dealDropdown ? 'rotate-180' : ''}`} />
                  </button>
                  <button
                    onClick={() => setDealOpen(false)}
                    className="text-gray-400 hover:text-gray-200 p-1 rounded transition-colors"
                    aria-label="Angebot schließen"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Dropdown content */}
              <div className={`overflow-hidden transition-all duration-200 ease-out ${
                dealDropdown ? 'max-h-32 opacity-100' : 'max-h-0 opacity-0'
              }`}>
                <div className="bg-gray-900/95 backdrop-blur-md border-x border-b border-gray-700 rounded-b-md p-3">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-400">Code:</span>
                        <code className="bg-gray-800 px-2 py-1 rounded text-blue-400 tracking-wide font-mono text-sm">{activeDiscount.code}</code>
                      </div>
                      <span className="text-sm font-semibold text-blue-400">{formatDiscountDisplay(activeDiscount)}</span>
                    </div>
                    {(activeDiscount.validUntil || activeDiscount.minAmount) && (
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        {activeDiscount.validUntil && (
                          <span>Gültig bis {activeDiscount.validUntil}</span>
                        )}
                        {activeDiscount.minAmount && (
                          <span>Min. {formatBalance(activeDiscount.minAmount)}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      )}
      {/* Main Navigation */}
      <nav className="bg-gray-900/95 backdrop-blur-md border-b border-gray-800/50 fixed w-full top-0 z-40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-14 items-center justify-between">
        {/* Logo & Navigation */}
        <div className="flex items-center gap-8">
          <Link href="/" className="group">
            <Image
              alt="Elizon Logo"
              height={32}
              width={32}
              src="/logo.svg"
              className="h-8 w-auto transition-transform group-hover:scale-105"
              priority
            />
          </Link>

          {/* Desktop navigation links */}
          <div className="hidden lg:flex lg:items-center lg:gap-x-1">
            <Link 
              href="/rootserver" 
              className="text-sm text-gray-300 hover:text-white px-3 py-2 rounded-md transition-colors"
            >
              Rootserver
            </Link>
            <Link 
              href="/vps" 
              className="text-sm text-gray-300 hover:text-white px-3 py-2 rounded-md transition-colors"
            >
              VPS
            </Link>
          </div>
        </div>

        {/* Mobile menu button */}
        <div className="flex lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 text-gray-400 hover:text-gray-300 transition-colors"
            aria-label="Hauptmenü öffnen"
          >
            <Bars3Icon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* User area */}
        <div className="hidden lg:flex lg:items-center lg:gap-x-3">
          {/* Cart */}
          <CartDropdown />

          {isAuthenticated && !userLoading ? (
            <>
          {/* Balance */}
          <Link 
            href="/cp/account/addfund" 
            className="flex items-center gap-x-2 text-sm text-gray-300 hover:text-white px-3 py-1.5 rounded-md transition-colors group"
          >
            <WalletIcon className="h-4 w-4 text-green-400" />
            <span className="font-medium">
              {formatBalance(balance)}
            </span>
          </Link>

          {/* Admin link */}
          {user?.role === 'ADMIN' && (
            <Link 
              href="/cp/admin" 
              className="text-sm text-purple-400 hover:text-purple-300 transition-colors px-3 py-1.5 rounded-md"
            >
              Admin
            </Link>
          )}

          {/* User menu */}
          <UserMenuDropdown />
            </>
          ) : (
            /* Auth buttons */
            (<div className="flex items-center gap-x-2">
              <Link 
                href="/cp/signup" 
                className="text-sm text-gray-400 hover:text-gray-300 transition-colors px-3 py-1.5"
              >
                Registrieren
              </Link>
              <Link 
                href="/cp/login" 
                className="text-sm bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded-md transition-colors"
              >
                Anmelden
              </Link>
            </div>)
          )}
        </div>
          </div>
        </div>
      </nav>
      {/* Mobile menu */}
      <Dialog className="lg:hidden" open={mobileMenuOpen} onClose={setMobileMenuOpen}>
        <div className="fixed inset-0 z-50 bg-gray-900/80 backdrop-blur-sm" />
        <DialogPanel className="fixed inset-y-0 right-0 z-50 w-full overflow-y-auto bg-gray-900 px-4 py-4 sm:max-w-sm border-l border-gray-800">
          <div className="flex items-center justify-between mb-6">
            <Link href="/" onClick={() => setMobileMenuOpen(false)}>
              <Image
                alt="Elizon Logo"
                height={32}
                width={32}
                src="/logo.svg"
                className="h-8 w-auto"
              />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 text-gray-400 hover:text-gray-300 transition-colors"
              aria-label="Menü schließen"
            >
              <XMarkIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          
          <div className="mt-6 flow-root">
            <div className="space-y-6">
              {/* Navigation */}
              <div className="space-y-1">
                <div className="text-xs font-medium text-gray-400 px-2 mb-2">Navigation</div>
                {navigationItems.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="flex items-center gap-x-3 px-3 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-gray-800/50 rounded-md transition-colors"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <item.icon className="h-4 w-4" />
                    <div>
                      <div>{item.name}</div>
                      <div className="text-xs text-gray-500">{item.description}</div>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Quick Actions */}
              {isAuthenticated && (
                <div className="space-y-1 pt-4 border-t border-gray-800">
                  <div className="text-xs font-medium text-gray-400 px-2 mb-2">Schnellaktionen</div>
                  <div className="space-y-1">
                    {quickActions.map((action) => (
                      <Link
                        key={action.name}
                        href={action.href}
                        className="flex items-center gap-x-3 px-3 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-gray-800/50 rounded-md transition-colors"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <action.icon className={`h-4 w-4 ${action.color}`} />
                        {action.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              
              {/* User section */}
              <div className="pt-4 space-y-2 border-t border-gray-800">
                {isAuthenticated && !userLoading ? (
                  <>
                    {/* Balance */}
                    <Link 
                      href="/cp/account/addfund" 
                      className="flex items-center justify-between px-3 py-2.5 bg-gray-800/50 rounded-md hover:bg-gray-800 transition-colors"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <div className="flex items-center gap-x-3">
                        <WalletIcon className="h-4 w-4 text-green-400" />
                        <span className="text-sm text-gray-300">Guthaben</span>
                      </div>
                      <span className="text-sm font-medium text-white">
                        {formatBalance(balance)}
                      </span>
                    </Link>

                    {/* Admin link */}
                    {user?.role === 'ADMIN' && (
                      <Link 
                        href="/cp/admin" 
                        className="flex items-center gap-x-3 px-3 py-2.5 text-sm text-purple-400 hover:bg-gray-800/50 rounded-md transition-colors"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Admin Dashboard
                      </Link>
                    )}

                    {/* Dashboard */}
                    <Link 
                      href="/cp" 
                      className="flex items-center gap-x-3 px-3 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-gray-800/50 rounded-md transition-colors"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <UserIcon className="h-4 w-4" />
                      {getDisplayName()}
                    </Link>

                    {/* Profile */}
                    <Link 
                      href="/cp/account/edit" 
                      className="flex items-center gap-x-3 px-3 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-gray-800/50 rounded-md transition-colors"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Cog6ToothIcon className="h-4 w-4" />
                      Einstellungen
                    </Link>

                    {/* Logout */}
                    <button
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                        window.location.reload();
                      }}
                      className="flex items-center gap-x-3 w-full px-3 py-2.5 text-sm text-red-400 hover:bg-red-900/20 rounded-md transition-colors"
                    >
                      <ArrowLeftStartOnRectangleIcon className="h-4 w-4" />
                      Abmelden
                    </button>
                  </>
                ) : (
                  <>
                    <Link 
                      href="/cp/signup" 
                      className="block px-3 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-gray-800/50 rounded-md transition-colors text-center"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Registrieren
                    </Link>
                    <Link 
                      href="/cp/login" 
                      className="block bg-blue-600 hover:bg-blue-500 px-3 py-2.5 text-sm text-white rounded-md transition-colors text-center"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Anmelden
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </DialogPanel>
      </Dialog>
    </header>
  );
}