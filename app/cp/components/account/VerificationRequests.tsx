'use client'

import { useState, useEffect } from 'react'
import { 
  DocumentTextIcon, 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon,
  PlusIcon,
  CloudArrowUpIcon,
  BuildingOfficeIcon
} from '@heroicons/react/24/outline'

interface VerificationDocument {
  id: string
  verificationType: 'DOCUMENT' | 'BUSINESS' | 'ACCOUNT_UPGRADE' | 'IDENTITY'
  documentType: string
  fileName: string
  status: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'UNDER_REVIEW'
  uploadedAt: string
  verifiedAt?: string
  rejectionReason?: string
  verifier?: {
    id: string
    email: string
    firstName: string | null
    lastName: string | null
  }
}

interface VerificationRequestsProps {
  userId: string
}

const VERIFICATION_TYPE_LABELS = {
  DOCUMENT: 'Dokument',
  BUSINESS: 'Geschäft',
  ACCOUNT_UPGRADE: 'Account-Upgrade',
  IDENTITY: 'Identität'
}

const STATUS_LABELS = {
  PENDING: { label: 'Ausstehend', color: 'text-yellow-600', bgColor: 'bg-yellow-100', icon: ClockIcon },
  VERIFIED: { label: 'Verifiziert', color: 'text-green-600', bgColor: 'bg-green-100', icon: CheckCircleIcon },
  REJECTED: { label: 'Abgelehnt', color: 'text-red-600', bgColor: 'bg-red-100', icon: XCircleIcon },
  UNDER_REVIEW: { label: 'In Bearbeitung', color: 'text-blue-600', bgColor: 'bg-blue-100', icon: ClockIcon }
}

export default function VerificationRequests({ userId }: VerificationRequestsProps) {
  const [verifications, setVerifications] = useState<VerificationDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [selectedType, setSelectedType] = useState<'DOCUMENT' | 'BUSINESS' | 'ACCOUNT_UPGRADE'>('DOCUMENT')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    loadVerifications()
  }, [userId])

  const loadVerifications = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/verification/requests')
      
      if (response.ok) {
        const data = await response.json()
        setVerifications(data.verifications || [])
      } else {
        setError('Fehler beim Laden der Verifikationsanfragen')
      }
    } catch (err) {
      setError('Netzwerkfehler beim Laden der Verifikationsanfragen')
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async () => {
    if (!selectedFile || !selectedType) {
      setError('Datei und Verifikationstyp sind erforderlich')
      return
    }

    try {
      setActionLoading(true)
      
      // Create FormData for file upload
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('verificationType', selectedType)
      formData.append('documentType', selectedType === 'DOCUMENT' ? 'ID_CARD' : 'BUSINESS_REGISTRATION')

      const response = await fetch('/api/verification/requests', {
        method: 'POST',
        body: formData
      })

      if (response.ok) {
        setSelectedFile(null)
        setSelectedType('DOCUMENT')
        setShowAddForm(false)
        await loadVerifications()
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Fehler beim Hochladen der Verifikation')
      }
    } catch (err) {
      setError('Netzwerkfehler beim Hochladen der Verifikation')
    } finally {
      setActionLoading(false)
    }
  }

  const handleAccountUpgrade = async () => {
    try {
      setActionLoading(true)
      
      const response = await fetch('/api/verification/requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          verificationType: 'ACCOUNT_UPGRADE',
          documentType: 'ACCOUNT_UPGRADE'
        })
      })

      if (response.ok) {
        await loadVerifications()
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Fehler beim Erstellen der Upgrade-Anfrage')
      }
    } catch (err) {
      setError('Netzwerkfehler beim Erstellen der Upgrade-Anfrage')
    } finally {
      setActionLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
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
          Verifikationsanfragen
        </h2>
        <div className="flex gap-3">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <PlusIcon className="h-5 w-5" />
            Verifikation hinzufügen
          </button>
          <button
            onClick={handleAccountUpgrade}
            disabled={actionLoading}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <BuildingOfficeIcon className="h-5 w-5" />
            Account-Upgrade
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4 mb-6">
          <p className="text-red-300">{error}</p>
        </div>
      )}

      {/* Add Verification Form */}
      {showAddForm && (
        <div className="bg-gray-700/50 rounded-2xl p-6 mb-6">
          <h3 className="text-lg font-semibold text-white mb-4">Neue Verifikation hinzufügen</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Verifikationstyp
              </label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as any)}
                className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="DOCUMENT">Dokument-Verifikation</option>
                <option value="BUSINESS">Geschäfts-Verifikation</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Datei hochladen
              </label>
              <input
                type="file"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                accept=".pdf,.jpg,.jpeg,.png"
                className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {selectedFile && (
                <p className="text-gray-400 text-sm mt-1">
                  {selectedFile.name} ({formatFileSize(selectedFile.size)})
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleFileUpload}
                disabled={actionLoading || !selectedFile}
                className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                {actionLoading ? 'Hochladen...' : 'Hochladen'}
              </button>
              <button
                onClick={() => {
                  setShowAddForm(false)
                  setSelectedFile(null)
                  setSelectedType('DOCUMENT')
                }}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                Abbrechen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verifications List */}
      <div className="space-y-4">
        {verifications.length === 0 ? (
          <div className="text-center py-8">
            <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-500 mb-4" />
            <p className="text-gray-400">Keine Verifikationsanfragen vorhanden</p>
          </div>
        ) : (
          verifications.map((verification) => {
            const statusInfo = STATUS_LABELS[verification.status]
            const StatusIcon = statusInfo.icon
            
            return (
              <div key={verification.id} className="bg-gray-700/50 rounded-2xl p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <DocumentTextIcon className="h-5 w-5 text-gray-400" />
                      <span className="text-white font-medium">
                        {VERIFICATION_TYPE_LABELS[verification.verificationType]}
                      </span>
                      <span className="text-gray-400">• {verification.documentType}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 mb-2">
                      <StatusIcon className={`h-4 w-4 ${statusInfo.color}`} />
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.bgColor} ${statusInfo.color}`}>
                        {statusInfo.label}
                      </span>
                    </div>
                    
                    <p className="text-gray-400 text-sm mb-2">
                      Datei: {verification.fileName}
                    </p>
                    
                    <p className="text-gray-400 text-sm">
                      Hochgeladen: {formatDate(verification.uploadedAt)}
                      {verification.verifiedAt && (
                        <> • Verifiziert: {formatDate(verification.verifiedAt)}</>
                      )}
                      {verification.verifier && (
                        <> • Von: {verification.verifier.firstName} {verification.verifier.lastName}</>
                      )}
                    </p>
                    
                    {verification.rejectionReason && (
                      <div className="mt-2 p-3 bg-red-900/20 border border-red-700/50 rounded-lg">
                        <p className="text-red-300 text-sm">
                          <strong>Ablehnungsgrund:</strong> {verification.rejectionReason}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
