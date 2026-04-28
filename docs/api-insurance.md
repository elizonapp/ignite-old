## Überblick

Die Versicherungs-API ermöglicht Kund*innen, Schadensfälle (z. B. Ausfälle, wirtschaftliche Schäden) zu melden. Aktuell existiert ein Endpunkt:

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| POST | `/api/insurance/claims` | Legt einen neuen Versicherungs-Schadenfall an. |

Der Endpunkt wird aus dem Control Panel (`/cp/support/insurance`) aufgerufen und speichert umfangreiche Formularinformationen in der Datenbank (`insuranceClaim`). Nur authentifizierte Nutzer (über `withAuth`) können Claims einreichen.

---

## `POST /api/insurance/claims`

### Authentifizierung
- `withAuth` stellt sicher, dass nur eingeloggte Nutzer Zugriff haben.
- Das Userobjekt enthält `accountType` (`BUSINESS` oder `PERSONAL`), das für Validierungen genutzt wird.

### Eingabedaten (vereinfacht)
- **Allgemein**: `contactEmail`, `contactPhone`, `additionalNotes`, `signature`, `selectedAddress`, Bestätigungen (`authorizedToReport`, `confirmTruthfulness`, `confirmDataSharing`), `claimCompensation`, `compensationAmount`, `compensationCalculation`, `compensationDocuments`.
- **Unternehmensspezifisch**: `incidentDate`, `incidentTime`, `outageDuration`, `outageDurationUnit`, `affectedServices[]`, `damageCause`, `originKnown`, `revenueLoss`, `economicDamage`, etc.
- **Privatkundenspezifisch**: `serviceIssue`, `serviceIssueType`, `additionalProblems[]`, `dataLoss`, `ownResponsibilityPrivate`, etc.

Optional vorliegende Felder werden entweder als `null` oder JSON-String gespeichert (`affectedServices`, `additionalProblems`, `compensationDocuments`, `selectedAddress`).

### Validierung
- Pflichtfelder: `contactEmail`, `signature`, `selectedAddress`.
- Zustimmungen: `confirmTruthfulness` und `confirmDataSharing` müssen `true` sein.
- `authorizedToReport` ist für Business-Accounts obligatorisch.
- Weitere Validierungen (z. B. Datum/Zeit) erfolgen clientseitig; serverseitig wird auf Basis der obigen Checks abgebrochen.

### Speicherung
- Es wird ein neuer Eintrag in `insuranceClaim` erstellt:
  - `userId`, `accountType`
  - Unternehmensfelder (`incidentDate`, `outageDuration`, `revenueLossAmount` …)
  - Privatkundenfelder (`serviceIssueType`, `dataLoss` …)
  - Gemeinsame Felder (`claimCompensation`, `contactEmail`, `selectedAddress`, etc.)
  - Der Status wird standardmäßig auf `PENDING` gesetzt.

### Beispiel-Request

```json
{
  "method": "POST",
  "url": "/api/insurance/claims",
  "headers": {
    "Content-Type": "application/json",
    "Cookie": "session_token=<token>"
  },
  "body": {
    "incidentDate": "2024-01-10",
    "incidentTime": "14:30",
    "affectedServices": ["srv_123", "srv_456"],
    "damageCause": "power_outage",
    "originKnown": true,
    "originDescription": "Stromausfall im Rechenzentrum",
    "revenueLoss": true,
    "revenueLossAmount": "5000.00",
    "claimCompensation": true,
    "compensationAmount": "2000.00",
    "compensationCalculation": "50% der monatlichen Kosten",
    "contactEmail": "kunde@example.com",
    "contactPhone": "+49 123 456789",
    "additionalNotes": "Bitte um schnelle Bearbeitung.",
    "signature": "Max Mustermann",
    "selectedAddress": {
      "id": "addr_1",
      "company": "Beispiel GmbH",
      "street": "Musterstraße 1"
    },
    "authorizedToReport": true,
    "confirmTruthfulness": true,
    "confirmDataSharing": true
  }
}
```

### Beispiel-Antwort

```json
{
  "success": true,
  "message": "Ihre Schadenmeldung wurde erfolgreich eingereicht",
  "claim": {
    "id": "claim_abc123",
    "status": "PENDING",
    "contactEmail": "kunde@example.com",
    "createdAt": "2024-01-15T12:00:00.000Z",
    "...": "..."
  }
}
```

### Fehlerfälle

| Status | Nachricht | Hintergrund |
|--------|-----------|-------------|
| 400 | `E-Mail-Adresse und Unterschrift sind erforderlich` | Pflichtfelder fehlen. |
| 400 | `Bitte bestätigen Sie alle erforderlichen Zustimmungen` | `confirmTruthfulness` oder `confirmDataSharing` fehlen. |
| 400 | `Unternehmensmeldungen erfordern eine Berechtigungserklärung` | Business-Konto ohne `authorizedToReport`. |
| 400 | `Bitte wählen Sie eine Adresse aus` | `selectedAddress` fehlt. |
| 500 | `Interner Serverfehler` | Unerwartete Fehler; detailliertes Logging im Server. |

---

## Frontend-Verbraucher

- `app/cp/support/insurance/page.tsx`: Formulart für Schadensmeldungen; führt zusätzliche Validierungen (Datum/Zeit, Betrag) durch und sendet alle Felder an den Endpunkt.
- Weitere Admin-/Support-Ansichten können den Eintrag auslesen und bearbeiten (nicht Bestandteil dieses Endpunkts).

---

## Hinweise & Weiterführung

- Hochgeladene Belege (`*_ProofFile`, `compensationDocuments`) werden als Strings erwartet – Integration mit File-Uploads (z. B. `/api/files`) muss separat erfolgen.
- Folgeprozesse (z. B. E-Mail-Bestätigung, internes Ticket) sind nicht Teil dieses Endpunkts; bei Bedarf ergänzen.
- Für Status-Updates (`APPROVED`, `REJECTED`) existieren separate Admin-APIs (nicht hier dokumentiert).


