## Überblick

Der Endpoint `/api/admin/insurance-claims` ermöglicht Administrator:innen, eingereichte Versicherungs-Schadensmeldungen einzusehen und deren Status zu verwalten. Zugriff nur für `user.role === 'ADMIN'` (`withAuth` + Rollenprüfung).

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/insurance-claims` | Listet Schadensmeldungen mit Filter/Seitenzahl. |
| PATCH | `/api/admin/insurance-claims` | Aktualisiert Status & Notizen einer Meldung. |

---

## GET `/api/admin/insurance-claims`

- **Query-Parameter**:
  - `status` (optional) – filtert nach Meldungsstatus (z. B. `PENDING`, `APPROVED`, `REJECTED`, `COMPLETED`).
  - `page` (Default `1`), `limit` (Default `20`, Pagination).
- Antwort enthält:
  - `claims`: Liste inkl. Nutzer (`email`, `accountType`, Name) und Bearbeiter (`reviewer`) sowie alle Felder der Meldung.
  - `pagination`: `total`, `page`, `limit`, `totalPages`.

```json
{
  "claims": [
    {
      "id": "claim_123",
      "status": "PENDING",
      "user": { "email": "kunde@example.com", "name": "Max Mustermann" },
      "incidentDate": "2024-01-10",
      "...": "..."
    }
  ],
  "pagination": { "total": 5, "page": 1, "limit": 20, "totalPages": 1 }
}
```

- Fehler: `403` (kein Admin), `500` (Serverfehler).

---

## PATCH `/api/admin/insurance-claims`

- **Body**:
  ```json
  {
    "id": "claim_123",
    "status": "APPROVED",
    "rejectionReason": "Unvollständige Unterlagen",
    "notes": "Weitere Dokumente anfordern"
  }
  ```
- Pflichtfelder: `id`, `status`.
- `status` kann z. B. `PENDING`, `APPROVED`, `REJECTED`, `RESOLVED` sein (siehe Schema).
- Setzt:
  - `status`
  - `reviewedBy` (Admin-ID), `reviewedAt` (aktuelles Datum)
  - `rejectionReason` (nur bei `REJECTED`, sonst `null`)
  - `notes` (frei).
- Antwort enthält aktualisierten Eintrag inkl. Nutzer-/Bearbeiterdaten:

```json
{
  "message": "Meldung erfolgreich aktualisiert",
  "claim": {
    "id": "claim_123",
    "status": "APPROVED",
    "reviewedAt": "2024-01-15T12:00:00.000Z",
    "user": { "email": "kunde@example.com", "name": "Max Mustermann" },
    "reviewer": { "email": "admin@example.com", "name": "Admin User" }
  }
}
```

- Fehler: `400` (fehlende Felder), `403` (kein Admin), `500`.

---

## Hinweise

- Rate-Limits/Berechtigungen werden komplett über `withAuth` + Rollenscheck gelöst.
- Die Endpunkte interagieren ausschließlich mit `insuranceClaim`-Tabellen; Folgeaktionen (z. B. E-Mail-Benachrichtigung) müssen separat implementiert werden.
- Diese Admin-API ergänzt den Kundenendpunkt `/api/insurance/claims` (siehe `docs/api-insurance.md`). 	

