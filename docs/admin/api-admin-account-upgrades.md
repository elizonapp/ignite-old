## Überblick

Der Admin-Endpunkt `/api/admin/account-upgrades` liefert einen Überblick über Konto-Upgrade-Anträge (z. B. von `PERSONAL` → `BUSINESS`). Er ist ausschließlich für Admins zugänglich (`withAdmin`).

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/account-upgrades` | Listet Upgrade-Anträge + Statistiken nach Status. |

---

## GET `/api/admin/account-upgrades`

- **Query-Parameter**:
  - `status` (optional, Default: `PENDING`). Akzeptiert z. B. `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`, `ALL`.
- Rückgabe kombiniert zwei Helfer:
  - `getPendingUpgradeRequests(status)`: Liefert Antragsdetails (inkl. Nutzer, Dokumente).
  - `getUpgradeRequestStatistics()`: Aggregierte Counts nach Status.
- Antwort:
```json
{
  "requests": [
    {
      "id": "req_123",
      "userId": "user_456",
      "status": "PENDING",
      "requestedAt": "2024-01-15T10:00:00.000Z",
      "user": { "email": "kunde@example.com", ... },
      "documents": [...],
      "notes": "..."
    }
  ],
  "statistics": {
    "total": 12,
    "pending": 3,
    "approved": 7,
    "rejected": 2,
    "approvalRate": 58.3
  }
}
```
- Fehlerbehandlung: `500` bei unerwarteten Exceptions.

---

## Sicherheit & Hinweise

- `withAdmin`: nur Admin-Rolle erhält Zugriff, andere Rollen erhalten `403`.
- Die Hilfsfunktionen (`getPendingUpgradeRequests`, `getUpgradeRequestStatistics`) stammen aus `lib/account-upgrade` und nutzen Prisma-Queries.
- Typically im Admin-Panel verwendet, um Upgrade-Anträge zu prüfen und zu bearbeiten (Freigabe/Ablehnung geschieht in separaten Endpunkten, siehe `docs/api-admin.md` falls vorhanden).


