"use client";

import { useState } from "react";
import { XMarkIcon, CheckCircleIcon, XCircleIcon, ClockIcon } from "@heroicons/react/24/outline";
import { adminApiClient } from "@/lib/hooks/admin-api-client";

interface InsuranceClaimModalProps {
  claim: any;
  onClose: () => void;
}

export default function InsuranceClaimModal({ claim, onClose }: InsuranceClaimModalProps) {
  const [status, setStatus] = useState(claim.status);
  const [notes, setNotes] = useState(claim.notes || '');
  const [rejectionReason, setRejectionReason] = useState(claim.rejectionReason || '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    setIsSaving(true);
    setError('');

    try {
      const response = await adminApiClient.patch('/admin/insurance-claims', {
        id: claim.id,
        status,
        notes,
        rejectionReason: status === 'REJECTED' ? rejectionReason : null
      });

      if (response.error) {
        setError(response.error);
        return;
      }

      onClose();
    } catch (err: any) {
      setError(err.message || 'Fehler beim Speichern');
    } finally {
      setIsSaving(false);
    }
  };

  const parseField = (field: string) => {
    try {
      return JSON.parse(field || '[]');
    } catch {
      return field || '';
    }
  };

  const selectedAddress = parseField(claim.selectedAddress);
  const affectedServices = parseField(claim.affectedServices);
  const additionalProblems = parseField(claim.additionalProblems);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-2xl font-bold text-white">Versicherungsmeldung Details</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Status Selection */}
          <div className="bg-gray-700/50 border border-gray-600 rounded-lg p-4">
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Status ändern
            </label>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {[
                { value: 'PENDING', label: 'Ausstehend', icon: ClockIcon, color: 'text-yellow-500' },
                { value: 'UNDER_REVIEW', label: 'In Prüfung', icon: CheckCircleIcon, color: 'text-blue-500' },
                { value: 'APPROVED', label: 'Genehmigt', icon: CheckCircleIcon, color: 'text-green-500' },
                { value: 'REJECTED', label: 'Abgelehnt', icon: XCircleIcon, color: 'text-red-500' },
                { value: 'COMPLETED', label: 'Abgeschlossen', icon: CheckCircleIcon, color: 'text-green-500' }
              ].map(({ value, label, icon: Icon, color }) => (
                <button
                  key={value}
                  onClick={() => setStatus(value)}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    status === value
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : 'border-gray-600 hover:border-gray-500'
                  }`}
                >
                  <Icon className={`w-6 h-6 ${color} mx-auto mb-2`} />
                  <div className={`text-xs text-center ${status === value ? 'text-white' : 'text-gray-400'}`}>
                    {label}
                  </div>
                </button>
              ))}
            </div>
            {status === 'REJECTED' && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Ablehnungsgrund *
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Bitte geben Sie den Grund für die Ablehnung an..."
                />
              </div>
            )}
          </div>

          {/* Admin Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Interne Notizen
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Interne Notizen für das Team..."
            />
          </div>

          {/* User Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Benutzer</label>
              <div className="text-white">{claim.user.name}</div>
              <div className="text-gray-400 text-sm">{claim.user.email}</div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Konto-Typ</label>
              <div className="text-white">{claim.accountType === 'BUSINESS' ? 'Unternehmen' : 'Privat'}</div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Kontakt E-Mail</label>
              <div className="text-white">{claim.contactEmail}</div>
            </div>
            {claim.contactPhone && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Telefon</label>
                <div className="text-white">{claim.contactPhone}</div>
              </div>
            )}
          </div>

          {/* Signature */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Unterschrift</label>
            <div className="text-white">{claim.signature}</div>
          </div>

          {/* Address */}
          {selectedAddress && (
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Adresse</label>
              <div className="text-white">
                {selectedAddress.street} {selectedAddress.number}<br />
                {selectedAddress.postalCode} {selectedAddress.city}<br />
                {selectedAddress.country}
              </div>
            </div>
          )}

          {/* Company-specific fields */}
          {claim.accountType === 'BUSINESS' && (
            <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-4 space-y-3">
              <h3 className="font-semibold text-blue-400">Unternehmensspezifische Informationen</h3>
              {claim.incidentDate && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Vorfallsdatum</label>
                  <div className="text-white">
                    {new Date(claim.incidentDate).toLocaleDateString('de-DE')} {claim.incidentTime}
                  </div>
                </div>
              )}
              {claim.affectedServices && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Betroffene Dienste</label>
                  <div className="text-white">{affectedServices.join(', ')}</div>
                </div>
              )}
              {claim.damageCause && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Schadensursache</label>
                  <div className="text-white">{claim.damageCause} {claim.damageCauseOther && `- ${claim.damageCauseOther}`}</div>
                </div>
              )}
              {claim.revenueLoss && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Umsatzverlust</label>
                  <div className="text-white">Ja - {claim.revenueLossAmount}€</div>
                </div>
              )}
            </div>
          )}

          {/* Private-specific fields */}
          {claim.accountType === 'PRIVATE' && (
            <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-4 space-y-3">
              <h3 className="font-semibold text-green-400">Privatkunden-Spezifische Informationen</h3>
              {claim.affectedService && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Betroffener Dienst</label>
                  <div className="text-white">{claim.affectedService}</div>
                </div>
              )}
              {claim.serviceIssue && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Problem</label>
                  <div className="text-white">{claim.serviceIssueType} {claim.serviceIssueOther && `- ${claim.serviceIssueOther}`}</div>
                </div>
              )}
              {claim.dataLoss !== null && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Datenverlust</label>
                  <div className="text-white">{claim.dataLoss ? 'Ja' : 'Nein'}</div>
                </div>
              )}
            </div>
          )}

          {/* Common fields */}
          <div className="bg-gray-700/30 rounded-lg p-4 space-y-3">
            <h3 className="font-semibold text-white">Allgemeine Informationen</h3>
            {claim.claimCompensation && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Schadensersatzforderung</label>
                <div className="text-white">{claim.compensationAmount}€</div>
              </div>
            )}
            {claim.compensationCalculation && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Schadensberechnung</label>
                <div className="text-white">{claim.compensationCalculation}</div>
              </div>
            )}
          </div>

          {/* Additional Notes */}
          {claim.additionalNotes && (
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Sonstige Anmerkungen</label>
              <div className="text-white whitespace-pre-wrap">{claim.additionalNotes}</div>
            </div>
          )}

          {/* Sonderkündigung */}
          {claim.requestTermination && (
            <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-red-400">⚠️ Sonderkündigung</h3>
              </div>
              {claim.terminationReason && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Begründung</label>
                  <div className="text-white whitespace-pre-wrap">{claim.terminationReason}</div>
                </div>
              )}
            </div>
          )}

          {/* Abmahnung */}
          {claim.requestWarning && (
            <div className="bg-orange-500/5 border border-orange-500/20 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-orange-400">⚠️ Abmahnung</h3>
              </div>
              {claim.warningReason && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Begründung</label>
                  <div className="text-white whitespace-pre-wrap">{claim.warningReason}</div>
                </div>
              )}
            </div>
          )}

          {/* Review Information */}
          {claim.reviewedAt && (
            <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-4">
              <div className="text-sm">
                <span className="text-gray-400">Geprüft von: </span>
                <span className="text-white">{claim.reviewer?.name || 'Unbekannt'}</span>
                <span className="text-gray-400 ml-4">
                  am {new Date(claim.reviewedAt).toLocaleDateString('de-DE')}
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4">
              <p className="text-red-400">{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors"
          >
            Abbrechen
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || (status === 'REJECTED' && !rejectionReason)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Wird gespeichert...' : 'Speichern'}
          </button>
        </div>
      </div>
    </div>
  );
}
