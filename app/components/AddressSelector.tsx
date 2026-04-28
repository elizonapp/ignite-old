'use client'

import { useState, useEffect } from 'react'
import { 
  MapPinIcon, 
  PlusIcon, 
  PencilIcon, 
  TrashIcon,
  CheckIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { useUser } from '@/lib/hooks'

interface Address {
  id?: string
  firstName: string
  lastName: string
  company?: string
  address: string
  city: string
  postalCode: string
  country: string
  vatNumber?: string
  isDefault?: boolean
}

interface AddressSelectorProps {
  selectedAddress: Address | null
  onAddressSelect: (address: Address) => void
  onAddressChange: (address: Address) => void
  className?: string
  allowAddNew?: boolean // Enable adding new addresses directly
  addresses?: Address[] // Optional: pass addresses from parent component
  onAddressesChange?: (addresses: Address[]) => void // Optional: callback when addresses change
}

export default function AddressSelector({ 
  selectedAddress, 
  onAddressSelect, 
  onAddressChange,
  className = '',
  allowAddNew = false,
  addresses: propAddresses,
  onAddressesChange
}: AddressSelectorProps) {
  const { user, loading: userLoading } = useUser()
  const [addresses, setAddresses] = useState<Address[]>([])
  const [loading, setLoading] = useState(false)
  const [showNewAddressForm, setShowNewAddressForm] = useState(false)
  const [editingAddress, setEditingAddress] = useState<Address | null>(null)
  const [loadingAction, setLoadingAction] = useState(false)
  
  // Use prop addresses if provided, otherwise use internal state
  const currentAddresses = propAddresses || addresses
  const setCurrentAddresses = onAddressesChange || setAddresses
  
  // Address limit constant
  const MAX_ADDRESSES = 10
  const isAddressLimitReached = currentAddresses.length >= MAX_ADDRESSES
  
  // Sicherstellen, dass für Privatkunden die Felder gesperrt sind
  // Wenn user noch lädt oder nicht vorhanden ist, standardmäßig als PERSONAL behandeln (sicherer)
  const isPersonalAccount = !user || user.accountType === 'PERSONAL'
  const [newAddress, setNewAddress] = useState<Address>({
    id: '',
    firstName: '',
    lastName: '',
    company: '',
    address: '',
    city: '',
    postalCode: '',
    country: 'Germany',
    vatNumber: '',
    isDefault: false
  })

  // Load addresses from API on mount only if not provided as props
  useEffect(() => {
    if (propAddresses) {
      // Addresses provided as props, no need to load
      return
    }
    
    const loadAddresses = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/addresses')
        if (response.ok) {
          const data = await response.json()
          if (data.success) {
            setAddresses(data.addresses)
            // Auto-select default address if no address is selected
            if (!selectedAddress && data.addresses.length > 0) {
              const defaultAddress = data.addresses.find((addr: Address) => addr.isDefault)
              const addressToSelect = defaultAddress || data.addresses[0]
              onAddressSelect(addressToSelect)
              onAddressChange(addressToSelect)
            }
          }
        }
      } catch (error) {
        console.error('Error loading addresses:', error)
      } finally {
        setLoading(false)
      }
    }
    
    loadAddresses()
  }, [selectedAddress, onAddressSelect, onAddressChange, propAddresses])

  const handleDeleteAddress = async (addressId: string) => {
    if (!confirm('Möchten Sie diese Adresse wirklich löschen?')) {
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/addresses/${addressId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          // If addresses are managed by parent, just call the callback
          if (onAddressesChange) {
            // Parent will handle the refresh
            onAddressChange(null as any)
          } else {
            // Remove from local state
            setAddresses(prev => prev.filter(addr => addr.id !== addressId))
          }
          
          // If deleted address was selected, clear selection
          if (selectedAddress?.id === addressId) {
            onAddressSelect(null as any)
            onAddressChange(null as any)
          }
        }
      } else {
        const errorData = await response.json()
        alert(errorData.error || 'Fehler beim Löschen der Adresse')
      }
    } catch (error) {
      console.error('Error deleting address:', error)
      alert('Fehler beim Löschen der Adresse')
    } finally {
      setLoading(false)
    }
  }

  const handleSetDefault = async (addressId: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/addresses/${addressId}/default`, {
        method: 'POST'
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          // Update local state
          setAddresses(prev => prev.map(addr => ({
            ...addr,
            isDefault: addr.id === addressId
          })))
        }
      } else {
        const errorData = await response.json()
        alert(errorData.error || 'Fehler beim Setzen der Standardadresse')
      }
    } catch (error) {
      console.error('Error setting default address:', error)
      alert('Fehler beim Setzen der Standardadresse')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectAddress = (address: Address) => {
    onAddressSelect(address)
    onAddressChange(address)
  }

  const handleSaveAddress = async () => {
    setLoadingAction(true)
    
    try {
      // Validate required fields
      if (!newAddress.firstName || !newAddress.lastName || 
          !newAddress.address || !newAddress.city || !newAddress.postalCode) {
        alert('Bitte füllen Sie alle Pflichtfelder aus.')
        return
      }

      // Validate postal code (5 digits)
      if (!/^[0-9]{5}$/.test(newAddress.postalCode)) {
        alert('Die Postleitzahl muss genau 5 Ziffern enthalten.')
        return
      }

      // Validate city (at least 2 letters, no numbers)
      if (!/^[a-zA-ZäöüßÄÖÜ\s-]{2,}$/.test(newAddress.city)) {
        alert('Die Stadt muss mindestens 2 Buchstaben enthalten und darf keine Zahlen haben.')
        return
      }

      // Validate country (only Germany)
      if (newAddress.country !== 'Germany') {
        alert('Nur Deutschland ist als Land erlaubt.')
        return
      }

      // Validierung: Privatkunden dürfen keine Unternehmensadressen erstellen
      if (isPersonalAccount) {
        if (newAddress.company && newAddress.company.trim()) {
          alert('Privatkunden können keine Firmenadressen erstellen. Bitte entfernen Sie den Firmennamen.')
          return
        }
        if (newAddress.vatNumber && newAddress.vatNumber.trim()) {
          alert('Privatkunden können keine USt-ID angeben. Bitte entfernen Sie die USt-ID.')
          return
        }
      }

      // Validierung: USt-ID Format (muss mit DE beginnen und dann nur Zahlen enthalten)
      if (newAddress.vatNumber && newAddress.vatNumber.trim()) {
        const vatNumber = newAddress.vatNumber.trim()
        // Deutsche USt-ID: DE + 9 Ziffern
        if (!/^DE\d{9}$/.test(vatNumber)) {
          alert('Die USt-ID muss mit "DE" beginnen und dann genau 9 Ziffern enthalten (z.B. DE123456789).')
          return
        }
      }

      // Für Privatkunden: Unternehmensfelder explizit auf undefined setzen
      const addressData = {
        ...newAddress,
        company: isPersonalAccount ? undefined : newAddress.company,
        vatNumber: isPersonalAccount ? undefined : newAddress.vatNumber,
        isDefault: currentAddresses.length === 0 // First address becomes default
      }

      let response
      if (editingAddress) {
        // Update existing address
        response = await fetch(`/api/addresses/${editingAddress.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(addressData)
        })
      } else {
        // Check address limit before creating
        if (currentAddresses.length >= MAX_ADDRESSES) {
          alert(`Sie können maximal ${MAX_ADDRESSES} Adressen speichern. Bitte löschen Sie eine vorhandene Adresse, um eine neue hinzuzufügen.`)
          return
        }
        
        // Create new address
        response = await fetch('/api/addresses', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(addressData)
        })
      }

      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          // If addresses are managed by parent, just call the callback
          if (onAddressesChange) {
            // Parent will handle the refresh
            onAddressChange(data.address)
          } else {
            // Internal management - refresh addresses
            const refreshResponse = await fetch('/api/addresses', {
              credentials: 'include'
            })
            if (refreshResponse.ok) {
              const refreshData = await refreshResponse.json()
              if (refreshData.success) {
                setAddresses(refreshData.addresses)
                
                // Auto-select the new/default address
                const addressToSelect = refreshData.addresses.find((addr: Address) => addr.isDefault) || refreshData.addresses[0]
                if (addressToSelect) {
                  onAddressSelect(addressToSelect)
                  onAddressChange(addressToSelect)
                }
              }
            }
          }

          // Reset form
          setNewAddress({
            id: '',
            firstName: '',
            lastName: '',
            company: '',
            address: '',
            city: '',
            postalCode: '',
            country: 'Germany',
            vatNumber: '',
            isDefault: false
          })
          setShowNewAddressForm(false)
          setEditingAddress(null)
        }
      } else {
        const errorData = await response.json()
        alert(errorData.error || 'Fehler beim Speichern der Adresse')
      }
    } catch (error) {
      console.error('Error saving address:', error)
      alert('Fehler beim Speichern der Adresse.')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleEditAddress = (address: Address) => {
    setEditingAddress(address)
    
    // Für Privatkunden: Unternehmensfelder leeren und nicht anzeigen
    const editedAddress = { ...address }
    if (isPersonalAccount) {
      editedAddress.company = undefined
      editedAddress.vatNumber = undefined
    }
    
    setNewAddress(editedAddress)
    setShowNewAddressForm(true)
  }

  const handleCancelEdit = () => {
    setNewAddress({
      id: '',
      firstName: '',
      lastName: '',
      company: '',
      address: '',
      city: '',
      postalCode: '',
      country: 'Germany',
      vatNumber: '',
      isDefault: false
    })
    setShowNewAddressForm(false)
    setEditingAddress(null)
  }

  if (loading && currentAddresses.length === 0) {
    return (
      <div className={`flex items-center justify-center py-8 ${className}`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Lade Adressen...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Saved Addresses */}
      {currentAddresses.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-medium text-white">Gespeicherte Adressen</h3>
          <div className="space-y-2">
            {currentAddresses.map((address) => (
              <div
                key={address.id}
                className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                  selectedAddress?.id === address.id
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-gray-600 hover:border-gray-500'
                }`}
                onClick={() => handleSelectAddress(address)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPinIcon className="w-5 h-5 text-gray-400" />
                      <span className="font-medium text-white">
                        {address.firstName} {address.lastName}
                      </span>
                      {address.isDefault && (
                        <span className="px-2 py-1 text-xs bg-indigo-600 text-white rounded">
                          Standard
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-300 space-y-1">
                      {address.company && <p>{address.company}</p>}
                      <p>{address.address}</p>
                      <p>{address.postalCode} {address.city}</p>
                      <p>{address.country}</p>
                      {address.vatNumber && <p>USt-IdNr.: {address.vatNumber}</p>}
                    </div>
                  </div>
                   <div className="flex items-center gap-2 ml-4">
                     {allowAddNew && (
                       <button
                         onClick={(e) => {
                           e.stopPropagation()
                           handleEditAddress(address)
                         }}
                         disabled={loading}
                         className="p-2 text-gray-400 hover:text-indigo-400 transition-colors disabled:opacity-50"
                         title="Bearbeiten"
                       >
                         <PencilIcon className="w-4 h-4" />
                       </button>
                     )}
                     {!address.isDefault && (
                       <button
                         onClick={(e) => {
                           e.stopPropagation()
                           handleSetDefault(address.id!)
                         }}
                         disabled={loading}
                         className="p-2 text-gray-400 hover:text-indigo-400 transition-colors disabled:opacity-50"
                         title="Als Standard setzen"
                       >
                         <CheckIcon className="w-4 h-4" />
                       </button>
                     )}
                     <button
                       onClick={(e) => {
                         e.stopPropagation()
                         handleDeleteAddress(address.id!)
                       }}
                       disabled={loading}
                       className="p-2 text-gray-400 hover:text-red-400 transition-colors disabled:opacity-50"
                       title="Löschen"
                     >
                       <TrashIcon className="w-4 h-4" />
                     </button>
                   </div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="text-center pt-4">
            {allowAddNew && (
              <button
                onClick={() => {
                  if (isAddressLimitReached) {
                    alert(`Sie haben das Maximum von ${MAX_ADDRESSES} Adressen erreicht. Bitte löschen Sie eine vorhandene Adresse, um eine neue hinzuzufügen.`)
                    return
                  }
                  setShowNewAddressForm(true)
                }}
                disabled={isAddressLimitReached}
                className={`inline-flex items-center px-4 py-2 border rounded-lg font-medium transition-colors mr-4 ${
                  isAddressLimitReached
                    ? 'border-gray-700 text-gray-600 cursor-not-allowed opacity-50'
                    : 'border-gray-600 text-gray-300 hover:text-white hover:border-indigo-500'
                }`}
                title={isAddressLimitReached ? `Sie haben das Maximum von ${MAX_ADDRESSES} Adressen erreicht` : ''}
              >
                <PlusIcon className="w-4 h-4 mr-2" />
                Neue Adresse hinzufügen
              </button>
            )}
            <a
              href="/cp/account"
              className="inline-flex items-center px-4 py-2 border border-gray-600 rounded-lg text-gray-300 hover:text-white hover:border-indigo-500 transition-colors"
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              Adressen verwalten
            </a>
          </div>
          
          {/* Address limit warning */}
          {isAddressLimitReached && allowAddNew && (
            <div className="mt-4 border border-orange-600 rounded-lg p-4 bg-orange-900/20">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-orange-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-orange-400">
                    Adresslimit erreicht
                  </h3>
                  <div className="mt-1 text-sm text-orange-300">
                    <p>
                      Sie haben das Maximum von {MAX_ADDRESSES} Adressen erreicht. Bitte löschen Sie eine vorhandene Adresse, um eine neue hinzuzufügen.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* No addresses message */}
      {currentAddresses.length === 0 && !showNewAddressForm && (
        <div className="border border-yellow-600 rounded-lg p-6 bg-yellow-900/20">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-400">
                Keine Adressen gefunden
              </h3>
              <div className="mt-2 text-sm text-yellow-300">
                <p>
                  {allowAddNew ? (
                    'Fügen Sie eine Adresse hinzu, um fortzufahren.'
                  ) : (
                    <>
                      Fügen Sie eine Adresse in Ihren{' '}
                      <a href="/cp/account" className="underline hover:text-yellow-200">
                        Konto-Einstellungen
                      </a>{' '}
                      hinzu.
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add New Address Button for empty state */}
      {currentAddresses.length === 0 && !showNewAddressForm && allowAddNew && (
        <button
          onClick={() => {
            if (isAddressLimitReached) {
              alert(`Sie haben das Maximum von ${MAX_ADDRESSES} Adressen erreicht. Bitte löschen Sie eine vorhandene Adresse, um eine neue hinzuzufügen.`)
              return
            }
            setShowNewAddressForm(true)
          }}
          disabled={isAddressLimitReached}
          className={`w-full border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            isAddressLimitReached
              ? 'border-gray-700 cursor-not-allowed opacity-50'
              : 'border-gray-600 hover:border-indigo-500 hover:bg-indigo-500/5'
          }`}
        >
          <PlusIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-400 font-medium text-lg">
            Erste Adresse hinzufügen
          </p>
        </button>
      )}

      {/* New/Edit Address Form */}
      {showNewAddressForm && !editingAddress && isAddressLimitReached && (
        <div className="border border-red-600 rounded-lg p-6 bg-red-900/20">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-6 w-6 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3 flex-1">
              <h3 className="text-base font-semibold text-red-400">
                Maximale Anzahl an Adressen erreicht
              </h3>
              <div className="mt-2 text-sm text-red-300">
                <p>
                  Sie haben bereits {MAX_ADDRESSES} Adressen gespeichert. Das ist die maximale Anzahl, die Sie haben können.
                </p>
                <p className="mt-2">
                  Um eine neue Adresse hinzuzufügen, löschen Sie bitte zuerst eine Ihrer vorhandenen Adressen.
                </p>
              </div>
              <div className="mt-4">
                <button
                  onClick={() => {
                    setShowNewAddressForm(false)
                    handleCancelEdit()
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                >
                  Verstanden
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {showNewAddressForm && (editingAddress || !isAddressLimitReached) && (
        <div className="border border-gray-600 rounded-lg p-6 bg-gray-800/50">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-medium text-white">
              {editingAddress ? 'Adresse bearbeiten' : 'Neue Adresse hinzufügen'}
            </h3>
            <button
              onClick={handleCancelEdit}
              className="text-gray-400 hover:text-gray-300"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleSaveAddress() }} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Vorname *
                </label>
                <input
                  type="text"
                  required
                  value={newAddress.firstName}
                  onChange={(e) => setNewAddress(prev => ({ ...prev, firstName: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  minLength={2}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Nachname *
                </label>
                <input
                  type="text"
                  required
                  value={newAddress.lastName}
                  onChange={(e) => setNewAddress(prev => ({ ...prev, lastName: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  minLength={2}
                />
              </div>
            </div>


            <div>
              <label className={`block text-sm font-medium mb-2 ${
                isPersonalAccount ? 'text-gray-500' : 'text-gray-300'
              }`}>
                Unternehmen
                {isPersonalAccount && (
                  <span className="text-xs text-gray-600 ml-2">🔒 (Nur für Unternehmenskonten)</span>
                )}
              </label>
              <input
                type="text"
                value={isPersonalAccount ? '' : (newAddress.company || '')}
                onChange={(e) => {
                  if (!isPersonalAccount) {
                    setNewAddress(prev => ({ ...prev, company: e.target.value }))
                  }
                }}
                disabled={isPersonalAccount}
                readOnly={isPersonalAccount}
                className={`w-full px-3 py-2 rounded-md transition-colors ${
                  isPersonalAccount 
                    ? 'bg-gray-800 border-gray-700 text-gray-600 cursor-not-allowed opacity-60' 
                    : 'bg-gray-700 border-gray-600 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500'
                } border`}
                placeholder={isPersonalAccount ? 'Nicht verfügbar für Privatkonten' : 'Firmenname'}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Adresse *
              </label>
              <input
                type="text"
                required
                value={newAddress.address}
                onChange={(e) => setNewAddress(prev => ({ ...prev, address: e.target.value }))}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                minLength={5}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Stadt *
                </label>
                <input
                  type="text"
                  required
                  value={newAddress.city}
                  onChange={(e) => setNewAddress(prev => ({ ...prev, city: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  minLength={2}
                  pattern="[a-zA-ZäöüßÄÖÜ\s-]+"
                  title="Nur Buchstaben erlaubt"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Postleitzahl *
                </label>
                <input
                  type="text"
                  required
                  value={newAddress.postalCode}
                  onChange={(e) => setNewAddress(prev => ({ ...prev, postalCode: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  pattern="[0-9]{5}"
                  title="Genau 5 Ziffern"
                  maxLength={5}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Land *
                </label>
                <select
                  required
                  value={newAddress.country}
                  onChange={(e) => setNewAddress(prev => ({ ...prev, country: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Germany">Deutschland</option>
                </select>
              </div>
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${
                isPersonalAccount ? 'text-gray-500' : 'text-gray-300'
              }`}>
                USt-IdNr.
                {isPersonalAccount && (
                  <span className="text-xs text-gray-600 ml-2">🔒 (Nur für Unternehmenskonten)</span>
                )}
              </label>
              <input
                type="text"
                value={isPersonalAccount ? '' : (newAddress.vatNumber || '')}
                onChange={(e) => {
                  if (!isPersonalAccount) {
                    setNewAddress(prev => ({ ...prev, vatNumber: e.target.value.toUpperCase() }))
                  }
                }}
                disabled={isPersonalAccount}
                readOnly={isPersonalAccount}
                className={`w-full px-3 py-2 rounded-md transition-colors ${
                  isPersonalAccount 
                    ? 'bg-gray-800 border-gray-700 text-gray-600 cursor-not-allowed opacity-60' 
                    : 'bg-gray-700 border-gray-600 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500'
                } border`}
                placeholder={isPersonalAccount ? 'Nicht verfügbar für Privatkonten' : 'DE123456789'}
                pattern={isPersonalAccount ? undefined : 'DE\\d{9}'}
                title={isPersonalAccount ? '' : 'USt-ID muss mit DE beginnen, gefolgt von 9 Ziffern (z.B. DE123456789)'}
                maxLength={isPersonalAccount ? undefined : 11}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={handleCancelEdit}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={loadingAction}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loadingAction ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Speichern...
                  </>
                ) : (
                  <>
                    <CheckIcon className="w-4 h-4" />
                    {editingAddress ? 'Aktualisieren' : 'Speichern'}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
