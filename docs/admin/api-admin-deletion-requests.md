## Überblick

Der Namespace `/api/admin/deletion-requests` ermöglicht Admins, Kundenanträge zur Datenlöschung zu verwalten. Er umfasst:

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/deletion-requests` | Listet alle Löschanträge. |
| POST | `/api/admin/deletion-requests/{id}/approve` | Genehmigt einen Antrag (Status `APPROVED`). |
| POST | `/api/admin/deletion-requests/{id}/reject` | Lehnt einen Antrag ab (Status `REJECTED`). |
| POST | `/api/admin/deletion-requests/{id}/complete` | Schließt einen genehmigten Antrag ab (Service löschen, Bestätigung senden). |

Alle Routen setzen Authentifizierung via `verifySession` voraus und prüfen `user.role === 'ADMIN'`.

---

## GET `/api/admin/deletion-requests`

- Lädt sämtliche Anträge (`prisma.deletionRequest.findMany`) inkl. Nutzer-, Service- und Bearbeiterinformationen.
- Sortiert nach `requestedAt desc`.
- Response enthält transformierte Daten (z. B. `customerName`, `serviceName`, `processorName`).

Beispielausgabe:
```json
{
  "requests": [
    {
      "id": "req_123",
      "userId": "user_456",
      "serviceId": "svc_789",
      "status": "PENDING",
      "reason": "Account closure",
      "requestedAt": "2024-01-15T12:00:00.000Z",
      "customerName": "Max Mustermann",
      "serviceName": "Dedicated Server #1",
      "serviceType": "DEDICATED"
    }
  ]
}
```

---

## Löschprozess (Admin-Aktionen)

### POST `/approve`
- Prüft, ob Antrag existiert und `status === 'PENDING'`.
- Aktualisiert `status: 'APPROVED'`, setzt `processedBy`, `processedAt`.
- Markiert zugehörigen Service als `SUSPENDED` (wartet auf finale Löschung).

### POST `/reject`
- Body: `{ reason }` (optional).
- Voraussetzung: `status === 'PENDING'`.
- Setzt `status: 'REJECTED'`, notiert Grund (`notes`), reaktiviert Service (`status: 'ACTIVE'`).

### POST `/complete`
- Voraussetzung: `status === 'APPROVED'`.
- Schritte:
  1. Aktualisiert Antrag (`status: 'COMPLETED'`, `processedBy/At`).
  2. Löscht Service (`prisma.service.delete`).
  3. Bei Dedicated-Services: setzt zugehöriges Produkt auf `ACTIVE`.
  4. Sendet Löschbestätigung via `emailService.sendDeletionConfirmationEmail` mit rechtlichem Hinweis.

---

## Sicherheit & Hinweise

- **Rollenprüfung**: Non-Admins erhalten `401/403`.
- **Status-Preconditions**: 
  - Approve/Reject nur bei `PENDING`.
  - Complete nur bei `APPROVED`.
- **Logging**: Console-Ausgaben dokumentieren Admin-Aktionen.
- **E-Mail-Bestätigung**: `complete` sendet rechtsgültige Löschbestätigung.

Weitere Informationen zu Kundenanträgen siehe `docs/api-deletion-requests.md`.	

