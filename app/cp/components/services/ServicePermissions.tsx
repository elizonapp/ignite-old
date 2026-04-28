'use client'

import { useState, useEffect, useCallback } from 'react'
import { 
  UserGroupIcon, 
  PlusIcon, 
  TrashIcon, 
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline'

interface ServicePermission {
  id: string
  userId: string
  permissions: string[]
  createdAt: string
  user: {
    id: string
    email: string
    firstName: string | null
    lastName: string | null
  }
  grantor: {
    id: string
    email: string
    firstName: string | null
    lastName: string | null
  }
}

interface ServicePermissionsProps {
  serviceId: string
  isOwner: boolean
  canManagePermissions: boolean
}

const PERMISSION_LABELS = {
  POWER_MANAGEMENT: 'Stromverwaltung',
  REMOTE_CONSOLE: 'Remote-Konsole',
  IP_MANAGEMENT: 'IP-Verwaltung',
  BACKUP_ACCESS: 'Backup-Zugriff',
  MONITORING: 'Überwachung',
  CONFIGURATION: 'Konfiguration'
}

export default function ServicePermissions({ 
  serviceId, 
  isOwner, 
  canManagePermissions 
}: ServicePermissionsProps) {
  const [permissions, setPermissions] = useState<ServicePermission[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [newUserEmail, setNewUserEmail] = useState('')
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([])
  const [actionLoading, setActionLoading] = useState(false)

  const loadPermissions = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/services/${serviceId}/permissions`)
      
      if (response.ok) {
        const data = await response.json()
        setPermissions(data.permissions || [])
      } else {
        setError('Fehler beim Laden der Berechtigungen')
      }
    } catch (err) {
      setError('Netzwerkfehler beim Laden der Berechtigungen')
    } finally {
      setLoading(false)
    }
  }, [serviceId])

  useEffect(() => {
    loadPermissions()
  }, [loadPermissions])

  const handleAddPermission = async () => {
    if (!newUserEmail || selectedPermissions.length === 0) {
      setError('E-Mail und mindestens eine Berechtigung sind erforderlich')
      return
    }

    try {
      setActionLoading(true)
      
      // First, find user by email
      const userResponse = await fetch(`/api/admin/users?email=${newUserEmail}`)
      if (!userResponse.ok) {
        setError('Benutzer nicht gefunden')
        return
      }
      
      const userData = await userResponse.json()
      const userId = userData.users[0]?.id
      
      if (!userId) {
        setError('Benutzer nicht gefunden')
        return
      }

      // Grant permissions
      const permissionResponse = await fetch(`/api/services/${serviceId}/permissions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          permissions: selectedPermissions
        })
      })

      if (permissionResponse.ok) {
        setNewUserEmail('')
        setSelectedPermissions([])
        setShowAddForm(false)
        await loadPermissions()
      } else {
        const errorData = await permissionResponse.json()
        setError(errorData.error || 'Fehler beim Hinzufügen der Berechtigung')
      }
    } catch (err) {
      setError('Netzwerkfehler beim Hinzufügen der Berechtigung')
    } finally {
      setActionLoading(false)
    }
  }

  const handleRemovePermission = async (userId: string) => {
    if (!confirm('Berechtigung wirklich entfernen?')) return

    try {
      setActionLoading(true)
      const response = await fetch(`/api/services/${serviceId}/permissions?userId=${userId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        await loadPermissions()
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Fehler beim Entfernen der Berechtigung')
      }
    } catch (err) {
      setError('Netzwerkfehler beim Entfernen der Berechtigung')
    } finally {
      setActionLoading(false)
    }
  }

  const togglePermission = (permission: string) => {
    setSelectedPermissions(prev => 
      prev.includes(permission) 
        ? prev.filter(p => p !== permission)
        : [...prev, permission]
    )
  }

  if (loading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-lg rounded-3xl p-10 border border-gray-700/50">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-700 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            <div className="h-32 bg-gray-700 rounded"></div>
            <div className="h-32 bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-gray-800/50 backdrop-blur-lg rounded-3xl p-10 border border-gray-700/50">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white mb-6 tracking-tight drop-shadow-lg">
          Berechtigungsverwaltung
        </h2>
        {canManagePermissions && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <PlusIcon className="h-5 w-5" />
            Berechtigung hinzufügen
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4 mb-6">
          <p className="text-red-300">{error}</p>
        </div>
      )}

      {/* Add Permission Form */}
      {showAddForm && canManagePermissions && (
        <div className="bg-gray-700/50 rounded-2xl p-6 mb-6">
          <h3 className="text-lg font-semibold text-white mb-4">Neue Berechtigung hinzufügen</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Benutzer-E-Mail
              </label>
              <input
                type="email"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="benutzer@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Berechtigungen
              </label>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(PERMISSION_LABELS).map(([key, label]) => (
                  <label key={key} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={selectedPermissions.includes(key)}
                      onChange={() => togglePermission(key)}
                      className="rounded border-gray-500 bg-gray-600 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-gray-300 text-sm">{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleAddPermission}
                disabled={actionLoading}
                className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                {actionLoading ? 'Hinzufügen...' : 'Hinzufügen'}
              </button>
              <button
                onClick={() => {
                  setShowAddForm(false)
                  setNewUserEmail('')
                  setSelectedPermissions([])
                }}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                Abbrechen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permissions List */}
      <div className="space-y-4">
        {permissions.length === 0 ? (
          <div className="text-center py-8">
            <UserGroupIcon className="mx-auto h-12 w-12 text-gray-500 mb-4" />
            <p className="text-gray-400">Keine Berechtigungen vergeben</p>
          </div>
        ) : (
          permissions.map((permission) => (
            <div key={permission.id} className="bg-gray-700/50 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <UserGroupIcon className="h-5 w-5 text-gray-400" />
                    <span className="text-white font-medium">
                      {permission.user.firstName} {permission.user.lastName}
                    </span>
                    <span className="text-gray-400">({permission.user.email})</span>
                  </div>
                  
                  <div className="flex flex-wrap gap-2 mb-2">
                    {permission.permissions.map((perm) => (
                      <span
                        key={perm}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800"
                      >
                        {PERMISSION_LABELS[perm as keyof typeof PERMISSION_LABELS] || perm}
                      </span>
                    ))}
                  </div>
                  
                  <p className="text-gray-400 text-sm">
                    Vergeben von: {permission.grantor.firstName} {permission.grantor.lastName} • 
                    {new Date(permission.createdAt).toLocaleDateString('de-DE')}
                  </p>
                </div>
                
                {canManagePermissions && (
                  <button
                    onClick={() => handleRemovePermission(permission.userId)}
                    disabled={actionLoading}
                    className="text-red-400 hover:text-red-300 disabled:opacity-50 transition-colors"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
