'use client';

import { useUser } from '@/lib/hooks';
import VerificationRequests from '../../components/account/VerificationRequests';

export default function VerificationPage() {
  const { user } = useUser();

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-900 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-gray-400">Benutzer nicht gefunden</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Kontoverifizierung
          </h1>
          <p className="text-gray-400">
            Verwalten Sie Ihre Verifikationsanfragen und Dokumente
          </p>
        </div>

        <VerificationRequests userId={user.id} />
      </div>
    </div>
  );
}