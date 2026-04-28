## Überblick

Die Verifizierungs-API unterstützt Nutzer:innen beim Einreichen von Nachweisen (Identität, Business), dem Upload von Dokumenten und der Prüfung von Limit- oder Statusinformationen. Sämtliche Endpunkte sind authentifiziert (`withAuth`/`verifySession`).

| Pfad | Beschreibung |
|------|--------------|
| `/api/verification/requests` | Verifizierungsanträge abrufen & erstellen. |
| `/api/verification/business-details` | Geschäftsdetails lesen / speichern (Business-Accounts). |
| `/api/verification/documents` | Auflistung & Löschung eigener Nachweise. |
| `/api/verification/documents/upload` | Dokumente hochladen (FormData). |
| `/api/verification/documents/{id}/download` | Dokument herunterladen (Owner/Admin). |
| `/api/verification/limits` | Verifizierungslimits abrufen / Transaktion prüfen. |

---

## Verifizierungsanträge

### GET `/api/verification/requests`
- Liefert Konsolidierte Statusinformationen (`ConsolidatedVerificationService.getUserVerifications(user.id)`).
- Response: `{ success: true, verifications: [...] }`.

### POST `/api/verification/requests`
- **Body**: `{ verificationType, documentType?, businessDetails?, files? }`
- Validierungen:
  - `verificationType` Pflicht (z. B. `DOCUMENT`, `BUSINESS`, `IDENTITY`…).
  - Bei `BUSINESS`: `validateBusinessDetails`.
  - Duplikat (bereits in Bearbeitung) → `409`.
- Erstellung über `ConsolidatedVerificationService.createVerificationRequest`.
- Rückgabe: `201 Created` mit `verification`.

---

## Geschäftsdetails

### GET `/api/verification/business-details`
- Nur für `user.accountType === 'BUSINESS'` (sonst `403`).
- Liefert `businessDetails` aus Prisma (`businessDetails.findUnique`).

### POST `/api/verification/business-details`
- Ebenfalls nur Business-Accounts.
- **Body**: u. a. `companyName`, `businessType`, optionale Flags (`isRegisteredBusiness`, `hasHandelsregister`…).
- Pflicht: `companyName`, `businessType` (muss ∈ `['INDIVIDUAL','VEREIN','GESELLSCHAFT','CORPORATION']`).
- Erstellt oder aktualisiert Datensatz (`userId` eindeutig).
- Erfolgsantwort enthält gespeicherte Details.

---

## Dokumente

### GET `/api/verification/documents`
- Optionaler Query `verificationType`.
- Gibt Liste eigener Dokumente (`verificationDocument`) zurück (keine Dateipfade).

### DELETE `/api/verification/documents?documentId=...`
- Löscht Dokument, wenn Status `PENDING` oder `REJECTED`.
- Entfernt physische Datei (Fehler beim `unlink` werden geloggt, führen aber nicht zum Abbruch).

### POST `/api/verification/documents/upload`
- Multipart-Upload (`formData` mit `file`, `documentType`, optional `metadata`).
- Restriktionen:
  - Dateigröße ≤ 3 MB
  - MIME: PNG/JPEG/PDF
  - `documentType` ∈ definierter Whitelist (z. B. `ID_CARD`, `HANDELSREGISTER`…)
  - Pro Dokumenttyp nur ein aktives Upload (`PENDING/VERIFIED` → `409`).
- Speichert unter `uploads/verification/<userId>/…`.
- Optional `metadata.verificationType` (`DOCUMENT`, `BUSINESS`, `ACCOUNT_UPGRADE`, `IDENTITY`).
- Antwort: Erfolgsnachricht + Dokumentmetadaten.

### GET `/api/verification/documents/{documentId}/download`
- Authentifizierung via `verifySession`.
- Zugriff: Besitzer oder `ADMIN`.
- Prüft Dateiexistenz; liefert Datei mit `Content-Disposition: attachment`.

---

## Limits

### GET `/api/verification/limits`
- Nutzt `getVerificationLimitInfo(user.id)` + `needsDocumentUpload(user.id)`.
- Antwort enthält z. B. verfügbare Limits, aktuelle Auslastung, Flag `needsDocumentUpload`.

### POST `/api/verification/limits`
- **Body**: `{ amount: number, transactionType?: 'BALANCE_INCREASE' | 'DIRECT_PAYMENT' }`
- Validiert Typ/Betrag.
- Prüft via `canPerformTransaction(user.id, amount, transactionType)`, ob Vorgang (z. B. Guthaben-Aufladung) erlaubt ist.
- Antwort enthält Entscheidungs-Infos (z. B. `{ allowed: boolean, reason, requiredVerification }` – siehe Implementierung der Hilfsfunktion).

---

## Sicherheit & Hinweise

- Alle Routen verlangen Login; fehlende Sessions → `401`.
- Dokumentzugriffe (Download/Delete) überprüfen Eigentümer & Status.
- Business-spezifische Endpunkte (Business-Details) erzwingen Account-Typ.
- Uploads validieren Dateityp, -größe, und legen klare Speicherpfade fest.
- Limits-/Request-Endpunkte nutzen zentrale Services (`ConsolidatedVerificationService`, `verification-limits`) für Konsistenz.

Verwandte Themen:
- Authentifizierungslogik: `docs/api-auth.md`
- Affiliate-/Limit-Integration: `docs/api-affiliate.md`, `docs/api-payments.md` (für Verifikationsanforderungen bei Zahlungen)
- Dokumenten-Uploads: `docs/api-files.md` (allgemeine Upload-Mechanik)


