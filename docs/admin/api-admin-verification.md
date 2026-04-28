## Überblick

Der Admin-Namespace `/api/admin/verification` stellt Werkzeuge bereit, um Verifizierungsprozesse zu überwachen und zu steuern: Statistiken einsehen, Nutzerstatus anpassen, Dokumente prüfen, Anträge bearbeiten. Alle Routen sind mit `withAdmin` bzw. `withAdminAndParams` gesichert.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/verification` | Liefert Übersicht über zu prüfende Nutzer inkl. Statistiken, Pagination. |
| GET | `/api/admin/verification/{userId}` | Detailinformationen zu einem Nutzer inkl. Dokumente, Adressen, Business-Daten. |
| PUT | `/api/admin/verification/{userId}` | Ändert Verifizierungsstatus des Nutzers. |
| PUT | `/api/admin/verification/documents/{documentId}` | Bestätigt oder lehnt ein Dokument ab. |
| GET/PUT | `/api/admin/verification/requests` / `{id}` | Listet offene Anträge & aktualisiert deren Status. |

---

## GET `/api/admin/verification`

- **Query-Parameter**:
  - `status` (optional): Filter nach `verificationStatus`.
  - `accountType` (optional): z. B. `PERSONAL`, `BUSINESS`.
  - `page`, `limit` (Pagination; Default 1/20).
- Antwort enthält:
  - `users`: Liste mit zugehörigen `verificationDocuments` (absteigend `uploadedAt`), `businessDetails`, `_count.verificationDocuments`.
  - `statistics`: aggregierte Werte aus `getVerificationStatistics()`.
  - `pagination`: `page`, `limit`, `total`, `pages`.

---

## GET `/api/admin/verification/{userId}`

- Liefert detaillierte Nutzerinformationen:
  - Stammdaten (Name, E-Mail, Rolle, Balance, Aktivstatus).
  - `verificationDocuments` (inkl. Upload-Zeit).
  - `businessDetails`, `addresses`.
- Fehler: `404`, falls Nutzer nicht existiert.

---

## PUT `/api/admin/verification/{userId}`

- **Body**:
```json
{
  "status": "VERIFIED",
  "reason": "Business-Unterlagen vollständig"
}
```
- Erlaubte Status: `VERIFIED`, `REJECTED`, `UNDER_REVIEW`.
- Nutzt `updateVerificationStatus(userId, status, adminId, reason)` (führt auch Logging/Limit-Updates durch).
- Antwort: Erfolgsmeldung.

---

## PUT `/api/admin/verification/documents/{documentId}`

- **Body**:
```json
{
  "status": "REJECTED",
  "rejectionReason": "Unleserlicher Ausweis"
}
```
- Status: `VERIFIED` oder `REJECTED` (mit Pflichtfeld `rejectionReason` im Ablehnungsfall).
- Aktualisiert Dokument (`status`, `verifiedAt`, `verifiedBy`, optional `rejectionReason`).
- Erstellt Benachrichtigung für Nutzer (`notification` mit `SUCCESS`/`ERROR`).

---

## `/api/admin/verification/requests`

- **GET**: Ruft alle offenen Verifizierungsanträge via `ConsolidatedVerificationService.getPendingVerifications()` ab.
- **PUT `{id}`**:
  - **Body**:
    ```json
    {
      "status": "UNDER_REVIEW",
      "rejectionReason": null
    }
    ```
  - Validiert Status (`VERIFIED`, `REJECTED`, `UNDER_REVIEW`); Ablehnung erfordert Grund.
  - `ConsolidatedVerificationService.updateVerificationStatus(id, status, adminId, reason)` übernimmt Persistierung & Folgeaktionen.
  - Fehler `404` falls Antrag nicht existiert.

---

## Hinweise

- Kombination mit Nutzer-Dokumenten (`docs/api-verification.md`) und Seed-Einstellungen (`docs/admin/api-admin-seed.md`).
- Statusänderungen beeinflussen Limits (`verification-limits`), ggf. automatische Freigabe von Zahlungssummen.
- Dokument-Workflow: Nutzer lädt Dateien hoch → Admin prüft via `/documents/{documentId}` → Gesamter Accountstatus via `/verification/{userId}` aktualisieren.

