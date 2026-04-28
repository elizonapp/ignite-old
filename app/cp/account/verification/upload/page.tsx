'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/lib/hooks';
import { DocumentArrowUpIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { useRouter } from 'next/navigation';

interface UploadProgress {
  documentType: string;
  progress: number;
  status: 'uploading' | 'success' | 'error';
  error?: string;
}

const DOCUMENT_TYPES = {
  PERSONAL: [
    { value: 'ID_CARD', label: 'Ausweis/Reisepass', required: true },
    { value: 'BIRTH_CERTIFICATE', label: 'Geburtsurkunde', required: false },
    { value: 'PARENT_ID_CARD', label: 'Ausweis eines Elternteils', required: false },
    { value: 'REGISTRATION_CERTIFICATE', label: 'Meldebescheinigung', required: false }
  ],
  BUSINESS: [
    { value: 'ID_CARD', label: 'Ausweis der registrierenden Person', required: true },
    { value: 'HANDELSREGISTER', label: 'Handelsregisterauszug', required: false },
    { value: 'GEWERBEANMELDUNG', label: 'Gewerbeanmeldung', required: true },
    { value: 'VEREINSREGISTER', label: 'Vereinsregisterauszug', required: false },
    { value: 'FOUNDATION_PROTOCOL', label: 'Gründungsprotokoll', required: false },
    { value: 'NOTARIAL_CERTIFICATE', label: 'Notarielle Beglaubigung', required: false },
    { value: 'PARTNERSHIP_CONTRACT', label: 'Gesellschaftervertrag', required: false },
    { value: 'AUTHORIZATION_LETTER', label: 'Vollmacht', required: false }
  ]
};

export default function VerificationUploadPage() {
  const { user } = useUser();
  const router = useRouter();
  const [selectedDocumentType, setSelectedDocumentType] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const availableDocumentTypes = user?.accountType === 'BUSINESS' 
    ? DOCUMENT_TYPES.BUSINESS 
    : DOCUMENT_TYPES.PERSONAL;

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setError('Ungültiger Dateityp. Nur PNG, JPEG und PDF erlaubt.');
      return;
    }

    // Validate file size (3MB)
    if (file.size > 3 * 1024 * 1024) {
      setError('Datei ist zu groß. Maximum 3MB erlaubt.');
      return;
    }

    setSelectedFile(file);
    setError('');
  };

  const handleUpload = async () => {
    if (!selectedFile || !selectedDocumentType) {
      setError('Bitte wählen Sie eine Datei und einen Dokumenttyp aus.');
      return;
    }

    setIsUploading(true);
    setError('');
    setUploadProgress({
      documentType: selectedDocumentType,
      progress: 0,
      status: 'uploading'
    });

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('documentType', selectedDocumentType);
      
      // Add metadata if needed
      const metadata = {
        uploadedAt: new Date().toISOString(),
        userAgent: navigator.userAgent
      };
      formData.append('metadata', JSON.stringify(metadata));

      const response = await fetch('/api/verification/documents/upload', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        setUploadProgress({
          documentType: selectedDocumentType,
          progress: 100,
          status: 'success'
        });
        setSuccess('Dokument erfolgreich hochgeladen!');
        
        // Reset form
        setSelectedFile(null);
        setSelectedDocumentType('');
        const fileInput = document.getElementById('file') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
        
        // Redirect after delay
        setTimeout(() => {
          router.push('/cp/account/verification');
        }, 2000);
      } else {
        setUploadProgress({
          documentType: selectedDocumentType,
          progress: 0,
          status: 'error',
          error: data.error || 'Upload fehlgeschlagen'
        });
        setError(data.error || 'Upload fehlgeschlagen');
      }
    } catch (err) {
      setUploadProgress({
        documentType: selectedDocumentType,
        progress: 0,
        status: 'error',
        error: 'Netzwerkfehler'
      });
      setError('Netzwerkfehler beim Upload');
    } finally {
      setIsUploading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-gray-900 py-12">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Dokument hochladen
          </h1>
          <p className="text-gray-400">
            Laden Sie die erforderlichen Dokumente für die Kontoverifizierung hoch
          </p>
        </div>

        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
          {error && (
            <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4 mb-6">
              <p className="text-red-400">{error}</p>
            </div>
          )}

          {success && (
            <div className="bg-green-900/20 border border-green-700/50 rounded-lg p-4 mb-6">
              <p className="text-green-400">{success}</p>
            </div>
          )}

          {/* Document Type Selection */}
          <div className="mb-6">
            <label htmlFor="documentType" className="block text-sm font-medium text-gray-300 mb-2">
              Dokumenttyp
            </label>
            <select
              id="documentType"
              value={selectedDocumentType}
              onChange={(e) => setSelectedDocumentType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">Bitte wählen...</option>
              {availableDocumentTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label} {type.required && '(Erforderlich)'}
                </option>
              ))}
            </select>
          </div>

          {/* File Upload */}
          <div className="mb-6">
            <label htmlFor="file" className="block text-sm font-medium text-gray-300 mb-2">
              Datei auswählen
            </label>
            <div className="relative">
              <input
                id="file"
                type="file"
                accept=".png,.jpg,.jpeg,.pdf"
                onChange={handleFileSelect}
                className="w-full px-3 py-2 border border-gray-600 bg-gray-700/50 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-600 file:text-white hover:file:bg-indigo-700"
              />
            </div>
            <p className="mt-2 text-xs text-gray-500">
              Erlaubte Formate: PNG, JPEG, PDF (max. 3MB)
            </p>
          </div>

          {/* File Preview */}
          {selectedFile && (
            <div className="mb-6 p-4 bg-gray-700/50 rounded-lg">
              <div className="flex items-center space-x-3">
                <DocumentArrowUpIcon className="h-8 w-8 text-gray-400" />
                <div>
                  <p className="text-white font-medium">{selectedFile.name}</p>
                  <p className="text-sm text-gray-400">{formatFileSize(selectedFile.size)}</p>
                </div>
              </div>
            </div>
          )}

          {/* Upload Progress */}
          {uploadProgress && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-300">
                  {availableDocumentTypes.find(t => t.value === uploadProgress.documentType)?.label}
                </span>
                <span className="text-sm text-gray-400">
                  {uploadProgress.status === 'uploading' && 'Wird hochgeladen...'}
                  {uploadProgress.status === 'success' && 'Erfolgreich!'}
                  {uploadProgress.status === 'error' && 'Fehler!'}
                </span>
              </div>
              
              {uploadProgress.status === 'uploading' && (
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress.progress}%` }}
                  ></div>
                </div>
              )}
              
              {uploadProgress.status === 'success' && (
                <div className="flex items-center text-green-400">
                  <CheckCircleIcon className="h-5 w-5 mr-2" />
                  <span className="text-sm">Dokument erfolgreich hochgeladen</span>
                </div>
              )}
              
              {uploadProgress.status === 'error' && uploadProgress.error && (
                <div className="flex items-center text-red-400">
                  <XCircleIcon className="h-5 w-5 mr-2" />
                  <span className="text-sm">{uploadProgress.error}</span>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex space-x-4">
            <button
              onClick={() => router.push('/cp/account/verification')}
              className="flex-1 px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700/50 transition-colors"
            >
              Zurück
            </button>
            <button
              onClick={handleUpload}
              disabled={!selectedFile || !selectedDocumentType || isUploading}
              className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
            >
              {isUploading ? 'Wird hochgeladen...' : 'Hochladen'}
            </button>
          </div>
        </div>

        {/* Requirements */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50 mt-8">
          <h2 className="text-xl font-semibold text-white mb-4">Anforderungen</h2>
          <div className="text-sm text-gray-400 space-y-2">
            <p>• Dateigröße: Maximal 3 MB</p>
            <p>• Erlaubte Formate: PNG, JPEG, PDF</p>
            <p>• Dokumente müssen gut lesbar und vollständig sein</p>
            <p>• Persönliche Daten müssen klar erkennbar sein</p>
            {user?.accountType === 'BUSINESS' && (
              <p>• Bei Unternehmen: Ausweis der registrierenden Person erforderlich</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
