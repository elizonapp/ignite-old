## Überblick

Der Endpunkt `/api/deletion-requests` ermöglicht Kund*innen, die Löschung eines Services zu beantragen. Nach Eingang einer Anfrage werden Administratoren per E-Mail benachrichtigt, um den Vorgang im Backend zu prüfen und zu genehmigen oder abzulehnen.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| POST | `/api/deletion-requests` | Erstellt einen Löschantrag für einen Service (nur authentifizierte Nutzer). |

---

## `POST /api/deletion-requests`

### Voraussetzungen
- Authentifizierung: `verifySession(request)` muss eine gültige Session liefern; sonst `401`.
- Eingabedaten:
  - `serviceId` (Pflicht)
  - `reason` (optional)
- Validierung:
  - Service muss existieren und dem eingeloggten Benutzer gehören (`prisma.service.findFirst`).
  - Es darf kein pending/approved Antrag für diesen Service existieren (`prisma.deletionRequest.findFirst`).

### Ablauf
1. Session prüfen.
2. Eingabe validieren, Service + Besitzer prüfen.
3. Vorhandenen Antrag prüfen (Status `PENDING`/`APPROVED` blockiert).
4. Neuer `deletionRequest` mit Status `PENDING` anlegen.
5. `notifyAdminsOfDeletionRequest` sendet E-Mail an alle aktiven Admins (`emailService.sendAdminDeletionRequestNotification`).
6. Response enthält Erfolgsnachricht + `requestId`.

### Beispiel-Request

```json
{
  "method": "POST",
  "url": "/api/deletion-requests",
  "headers": {
    "Content-Type": "application/json",
    "Cookie": "session_token=<token>"
  },
  "body": {
    "serviceId": "srv_1234567890",
    "reason": "Service wird nicht mehr benötigt"
  }
}
```

### Beispiel-Antwort

```json
{
  "message": "Deletion request submitted successfully",
  "requestId": "drq_abcdef123456"
}
```

---

## Fehlerfälle

| Status | Nachricht | Grund |
|--------|-----------|-------|
| 401 | `Authentifizierung erforderlich` | Keine gültige Session. |
| 400 | `Service ID is required` | Pflichtfeld fehlt. |
| 404 | `Service not found or access denied` | Service gehört nicht dem Nutzer oder existiert nicht. |
| 400 | `A deletion request for this service is already pending or approved` | Doppelte Anfrage. |
| 500 | `Interner Serverfehler` | Unerwartete Fehler (Logging via `console.error`). |

---

## Interne Abhängigkeiten

- `verifySession` (`@/lib/auth`): Sessionvalidierung anhand Cookies.
- `prisma.service` / `prisma.deletionRequest`: Datenbankzugriffe.
- `emailService.sendAdminDeletionRequestNotification`: Informiert alle aktiven Admins.

---

## Frontend-Integrationen

- `app/cp/components/services/RequestableManagementSite.tsx`: Ruft POST auf, um Löschanträge aus dem Control Panel heraus einzureichen.
- Admin-Panel (`app/cp/admin/deletion-requests/**`, nicht im Ausschnitt) verarbeitet eingehende Anträge.


