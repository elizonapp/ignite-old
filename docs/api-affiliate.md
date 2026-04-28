## Überblick

Der Namensraum `/api/affiliate` bietet CRUD-Funktionalität rund um das Partnerprogramm: Affiliate-Codes, Auszahlungsanforderungen und Anträge. Alle Handler setzen eine gültige Sitzung voraus. Zusätzlich gilt:

- Routen verwenden `withAuth` (bzw. dynamische Varianten mit `verifySession`) und stellen das Userobjekt bereit.
- CSRF-Schutz greift bei allen mutierenden Requests; Frontend-Komponenten nutzen `useCSRF()`, um `x-csrf-token` zu setzen.
- Rollenbasierter Zugriff: Viele Operationen sind ausschließlich für `ADMIN`-Benutzer erlaubt.

### Frontend-Verbraucher
- `app/affiliate/page.tsx` – Benutzerbereich für Codes, Anträge, Auszahlungen.
- `app/cp/account/affiliate/page.tsx` – Kundencenter mit identischen Funktionen.
- `app/cp/admin/affiliate/page.tsx` – Admin-Konsole zum Überwachen und Bearbeiten.
- Modale & Komponenten: `AffiliateRequestModal`, diverse Admin-/CP-Tabellen.

---

## Endpoint-Katalog

| Methode | Pfad | Beschreibung | Berechtigung |
|---------|------|--------------|--------------|
| GET | `/api/affiliate/codes` | Listet Affiliate-Codes (User: eigene, Admin: filterbar). | `USER` / `ADMIN` |
| POST | `/api/affiliate/codes` | Erstellt neuen Code für spezifischen Nutzer. | `ADMIN` |
| PUT | `/api/affiliate/codes/{codeId}` | Aktualisiert Prozentsätze, Status etc. | `ADMIN` |
| GET | `/api/affiliate/requests` | Listet Anträge (User: eigene, Admin: filterbar). | `USER` / `ADMIN` |
| POST | `/api/affiliate/requests` | Erstellt neuen Affiliate-Antrag (Code oder Quote). | `USER` |
| PUT | `/api/affiliate/requests/{requestId}` | Genehmigt/lehnen Anträge ab; passt ggf. Codes an. | `ADMIN` |
| GET | `/api/affiliate/payouts` | Listet Auszahlungen (User: eigene, Admin: filterbar). | `USER` / `ADMIN` |
| POST | `/api/affiliate/payouts` | Stellt Auszahlungsantrag und reduziert Guthaben. | `USER` |
| PUT | `/api/affiliate/payouts/{payoutId}` | Verändert Auszahlungsstatus; stellt Guthaben ggf. wieder her. | `ADMIN` |

---

## Detailbeschreibungen & Beispiel-Requests

### `/api/affiliate/codes`

- **GET**: Optionaler Query-String `userId`. Admins erhalten alle Codes inkl. Relationen (`earnings`, `codeUsages`, Nutzerinfo); reguläre Nutzer nur ihre eigenen.

```json
{
  "method": "GET",
  "url": "/api/affiliate/codes?userId=abc123",
  "headers": {
    "Accept": "application/json",
    "Cookie": "session_token=<token>"
  }
}
```

- **POST** (nur Admin): Validiert Code-Format (`3-20` Zeichen, nur A-Z, 0-9, `-`, `_`), Prozentwerte `1-75`, prüft bestehende Codes/Nutzer.

```json
{
  "method": "POST",
  "url": "/api/affiliate/codes",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<admin-token>"
  },
  "body": {
    "code": "PROMO2025",
    "description": "Kampagne Frühjahr",
    "singleTimePercentage": 10,
    "recurringPercentage": 5,
    "maxUses": 100,
    "productCategories": ["VPS", "DEDICATED"],
    "affiliateUserId": "user_123"
  }
}
```

### `/api/affiliate/codes/{codeId}`

- **PUT** (nur Admin): Aktualisiert Felder; Prozentgrenzen identisch wie oben. `productCategories` werden als JSON-String gespeichert.

```json
{
  "method": "PUT",
  "url": "/api/affiliate/codes/6f9d5bfe-1234-4e34-a9ef-abc123",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<admin-token>"
  },
  "body": {
    "recurringPercentage": 4,
    "description": "Aktualisierte Beschreibung",
    "isActive": true,
    "maxUses": 250
  }
}
```

### `/api/affiliate/requests`

- **GET**: Filter über `userId`, `status`. Antwort enthält ggf. verknüpfte Nutzerdaten.

```json
{
  "method": "GET",
  "url": "/api/affiliate/requests?status=PENDING",
  "headers": {
    "Accept": "application/json",
    "Cookie": "session_token=<token>"
  }
}
```

- **POST**: Unterstützt `requestType` (`NEW_CODE` oder `QUOTE_ADJUSTMENT`). Bei `NEW_CODE` werden Nutzungsbedingungen (`termsAccepted`) erzwungen, vorhandene Codes geprüft und automatisch ein Affiliate-Code erzeugt (Standard 5 % / 2 %).

```json
{
  "method": "POST",
  "url": "/api/affiliate/requests",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  },
  "body": {
    "requestType": "QUOTE_ADJUSTMENT",
    "requestedPercentage": 12,
    "message": "Hoher Traffic, bitte Quote erhöhen"
  }
}
```

### `/api/affiliate/requests/{requestId}`

- **PUT** (nur Admin): `action` ∈ {`approve`, `reject`}. Bei Quote-Genehmigung wird der aktive Affiliate-Code des Users automatisch aktualisiert (Recurring ≈ ½ Single-Time).

```json
{
  "method": "PUT",
  "url": "/api/affiliate/requests/2d4f5f18-1234-4d55-a1bc-xyz789",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<admin-token>"
  },
  "body": {
    "action": "approve",
    "adminNotes": "Quote auf 12 %/6 % angepasst"
  }
}
```

### `/api/affiliate/payouts`

- **GET**: Filter `userId`, `status`. Admins erhalten zusätzliche Nutzerdetails (`affiliateBalance`), Nutzer nur eigene Auszahlungsanträge.

```json
{
  "method": "GET",
  "url": "/api/affiliate/payouts?status=PENDING",
  "headers": {
    "Accept": "application/json",
    "Cookie": "session_token=<token>"
  }
}
```

- **POST**: Validiert Mindestbetrag (≥ €25) und IBAN-Format, prüft vorhandenes Guthaben sowie ausstehende Anträge. Erfolgreiche Erstellung bucht Guthaben in einer Prisma-Transaktion ab.

```json
{
  "method": "POST",
  "url": "/api/affiliate/payouts",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  },
  "body": {
    "amount": 150,
    "iban": "DE44500105175407324931"
  }
}
```

### `/api/affiliate/payouts/{payoutId}`

- **PUT** (nur Admin): `action` ∈ {`approve`, `reject`, `complete`}. Statuswechsel haben folgende Effekte:
  - `approve`: setzt Status `PROCESSING`.
  - `reject`: setzt `CANCELLED`, stellt Affiliate-Guthaben wieder her.
  - `complete`: setzt `COMPLETED` und markiert `processedAt`.

```json
{
  "method": "PUT",
  "url": "/api/affiliate/payouts/7e98b62d-1234-47d2-90ab-foo456",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<admin-token>"
  },
  "body": {
    "action": "reject",
    "notes": "IBAN ungültig – bitte korrigieren"
  }
}
```

---

## Validierung & Fehlerfälle

- `400 Bad Request`: Ungültige Prozentsätze, fehlende Pflichtfelder, IBAN-Format, Mindestbeträge, Cooldown-Verletzungen.
- `401 Nicht autorisiert`: Fehlende oder abgelaufene Session.
- `403 Zugriff verweigert`: Benutzer ohne `ADMIN`-Rolle versucht gesperrte Aktionen.
- `404 Nicht gefunden`: Ungültige `codeId` / `requestId` / `payoutId`.
- `409 Konflikt`: Bereits vorhandene Codes, doppelte Anträge, ausstehende Auszahlungen.
- `429 Too Many Requests`: Cooldown bei Quote-Anpassungen (14 Tage) oder globales Rate-Limiting.
- `500 Interner Serverfehler`: Unerwartete Fehler – Logs prüfen; häufig bei fehlgeschlagener Code-Generierung.

---

## Weiterführende Ressourcen

- `docs/prisma.md` – Prisma-Nutzung und Best Practices.
- `docs/middleware-auth.md` – Details zu Authentifizierung, Rate-Limiting, CSRF.
- Quellcode: `app/api/affiliate/**`, `app/affiliate/page.tsx`, `app/cp/account/affiliate/page.tsx`, `app/cp/admin/affiliate/page.tsx`, `app/cp/components/AffiliateRequestModal.tsx`.


