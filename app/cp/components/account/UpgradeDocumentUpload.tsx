'use client';

import { useState, useEffect } from 'react';
import { 
  DocumentArrowUpIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import Button from '@/app/cp/components/ui/Button';

interface UploadedDocument {
  id: string;
  documentType: string;
  fileName: string;
  fileSize: number;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'UNDER_REVIEW';
  uploadedAt: string;
  rejectionReason?: string;
}

const BUSINESS_DOCUMENT_TYPES = [
  { value: 'GEWERBEANMELDUNG', label: 'Gewerbeanmeldung', required: true },
  { value: 'HANDELSREGISTER', label: 'Handelsregisterauszug', required: false },
  { value: 'VEREINSREGISTER', label: 'Vereinsregisterauszug', required: false },
  { value: 'PARTNERSHIP_CONTRACT', label: 'Gesellschaftervertrag', required: false },
  { value: 'AUTHORIZATION_LETTER', label: 'Bevollmächtigungsschreiben', required: false }
];

interface Props {
  userId: string;
}

export default function UpgradeDocumentUpload({ userId }: Props) {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedDocumentType, setSelectedDocumentType] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadDocuments();
  }, [userId]);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/verification/documents?verificationType=ACCOUNT_UPGRADE`);
      if (response.ok) {
        const data = await response.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error('Error loading documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 3MB)
    if (file.size > 3 * 1024 * 1024) {
      setError('Datei ist zu groß. Maximum 3MB erlaubt.');
      return;
    }

    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setError('Ungültiger Dateityp. Nur PNG, JPEG und PDF erlaubt.');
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

    setUploading(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('documentType', selectedDocumentType);
      
      const metadata = {
        uploadedAt: new Date().toISOString(),
        verificationType: 'ACCOUNT_UPGRADE',
        userAgent: navigator.userAgent
      };
      formData.append('metadata', JSON.stringify(metadata));

      const response = await fetch('/api/verification/documents/upload', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Dokument erfolgreich hochgeladen!');
        setSelectedFile(null);
        setSelectedDocumentType('');
        const fileInput = document.getElementById('file-upload') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
        
        // Reload documents
        await loadDocuments();
      } else {
        setError(data.error || 'Upload fehlgeschlagen');
      }
    } catch (err) {
      setError('Netzwerkfehler beim Hochladen');
    } finally {
      setUploading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      PENDING: { label: 'Ausstehend', color: 'text-yellow-400', bgColor: 'bg-yellow-900/20', borderColor: 'border-yellow-600' },
      VERIFIED: { label: 'Verifiziert', color: 'text-green-400', bgColor: 'bg-green-900/20', borderColor: 'border-green-600' },
      REJECTED: { label: 'Abgelehnt', color: 'text-red-400', bgColor: 'bg-red-900/20', borderColor: 'border-red-600' },
      UNDER_REVIEW: { label: 'In Prüfung', color: 'text-blue-400', bgColor: 'bg-blue-900/20', borderColor: 'border-blue-600' }
    };

    const config = statusConfig[status as keyof typeof statusConfig];
    return (
      <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full border ${config.bgColor} ${config.color} ${config.borderColor}`}>
        {config.label}
      </span>
    );
  };

  const hasRequiredDocuments = documents.some(doc => 
    doc.documentType === 'GEWERBEANMELDUNG' && 
    (doc.status === 'PENDING' || doc.status === 'VERIFIED' || doc.status === 'UNDER_REVIEW')
  );

  return (
    <div className="space-y-6">
      {/* Info Banner */}
      <div className="bg-blue-900/20 border border-blue-700/50 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <ExclamationTriangleIcon className="h-6 w-6 text-blue-400 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="text-blue-400 font-medium mb-2">Erforderliche Dokumente</h4>
            <p className="text-blue-300 text-sm mb-2">
              Um Ihr Konto zu einem Unternehmenskonto zu upgraden, müssen Sie folgende Dokumente hochladen:
            </p>
            <ul className="text-blue-300 text-sm space-y-1">
              <li>• <strong>Gewerbeanmeldung</strong> (Pflichtdokument)</li>
              <li>• Optional: Handelsregisterauszug, Vereinsregisterauszug, Gesellschaftervertrag</li>
            </ul>
            <p className="text-blue-300 text-sm mt-2">
              Erlaubte Formate: PNG, JPEG, PDF (max. 3MB pro Datei)
            </p>
          </div>
        </div>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {success && (
        <div className="bg-green-900/20 border border-green-700/50 rounded-lg p-4">
          <p className="text-green-400">{success}</p>
        </div>
      )}

      {/* Upload Form */}
      <div className="bg-gray-800/30 border border-gray-600/30 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <DocumentArrowUpIcon className="w-5 h-5 text-indigo-400" />
          Dokument hochladen
        </h4>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Dokumenttyp *
            </label>
            <select
              value={selectedDocumentType}
              onChange={(e) => setSelectedDocumentType(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              disabled={uploading}
            >
              <option value="">Bitte wählen...</option>
              {BUSINESS_DOCUMENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label} {type.required && '(Erforderlich)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Datei auswählen *
            </label>
            <input
              id="file-upload"
              type="file"
              accept=".png,.jpg,.jpeg,.pdf"
              onChange={handleFileSelect}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700"
              disabled={uploading}
            />
            {selectedFile && (
              <p className="mt-2 text-sm text-gray-400">
                Ausgewählt: {selectedFile.name} ({formatFileSize(selectedFile.size)})
              </p>
            )}
          </div>

          <Button
            variant="primary"
            onClick={handleUpload}
            disabled={!selectedFile || !selectedDocumentType || uploading}
            icon={DocumentArrowUpIcon}
            fullWidth
          >
            {uploading ? 'Wird hochgeladen...' : 'Dokument hochladen'}
          </Button>
        </div>
      </div>

      {/* Uploaded Documents */}
      <div className="bg-gray-800/30 border border-gray-600/30 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-white mb-4">
          Hochgeladene Dokumente ({documents.length})
        </h4>
        
        {loading ? (
          <div className="text-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500 mx-auto"></div>
          </div>
        ) : documents.length === 0 ? (
          <p className="text-gray-400 text-center py-4">
            Noch keine Dokumente hochgeladen
          </p>
        ) : (
          <div className="space-y-3">
            {documents.map((doc) => (
              <div key={doc.id} className="border border-gray-600/50 rounded-lg p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-medium text-white">
                        {BUSINESS_DOCUMENT_TYPES.find(t => t.value === doc.documentType)?.label || doc.documentType}
                      </span>
                      {getStatusBadge(doc.status)}
                    </div>
                    <p className="text-sm text-gray-400 mb-1">
                      Datei: {doc.fileName} ({formatFileSize(doc.fileSize)})
                    </p>
                    <p className="text-sm text-gray-400">
                      Hochgeladen: {formatDate(doc.uploadedAt)}
                    </p>
                    {doc.rejectionReason && (
                      <div className="mt-2 p-2 bg-red-900/20 border border-red-700/50 rounded">
                        <p className="text-sm text-red-400">
                          <strong>Ablehnungsgrund:</strong> {doc.rejectionReason}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!hasRequiredDocuments && documents.length > 0 && (
          <div className="mt-4 bg-orange-900/20 border border-orange-700/50 rounded-lg p-4">
            <p className="text-orange-400 text-sm">
              ⚠️ Bitte laden Sie die erforderliche Gewerbeanmeldung hoch.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

