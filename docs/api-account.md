## Übersicht

Der Namensraum `/api/account` bündelt alle Endpunkte für Kontoverwaltung, Sicherheit und finanzielle Vorgänge eines angemeldeten Nutzers. Sämtliche Handler sind mit `withAuth` abgesichert und erfordern daher:

- gültigen `session_token`-Cookie (durch Login gesetzt),
- bei mutierenden Requests (`POST`, `PUT`, `DELETE`) einen gültigen CSRF-Token im Header `x-csrf-token` (Client-Hilfsfunktion `useCSRF()` übernimmt das Setzen).

Im Frontend greifen primär Control-Panel-Seiten (`app/cp/**`) sowie der zentrale `ApiClient` auf diese Routen zu. Die wichtigsten Aufrufe sind im Client zusammengefasst:

```262:292:lib/api-client.ts
  async enable2FA() {
    return this.request('/account/2fa/enable', { method: 'POST' });
  }
  async verify2FA(token: string) {
    return this.request('/account/2fa/verify', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  }
  async getUserStatistics() {
    return this.request<{ statistics: any }>('/account/statistics');
  }
```

### Authentifizierung & Sicherheit
- Alle Handler verwenden `withAuth` aus `@/lib/middleware` und haben somit Zugriff auf das User-Objekt.
- Rate-Limits und CSRF-Kontrollen laufen zusätzlich über die globale Next.js-Middleware (siehe `docs/middleware-auth.md`).

---

## Endpoint-Katalog

| Methode | Pfad | Beschreibung | Frontend-Verbraucher |
|---------|------|---------------|-----------------------|
| GET | `/api/account/profile` | Liefert das Benutzerprofil (ohne `passwordHash`). | `Navbar`, `app/cp/account/**`, Checkout |
| PUT | `/api/account/profile` | Aktualisiert Profilfelder und Passwort. | `app/cp/account/edit` (`secureRequest`) |
| GET | `/api/account/funds` | Gibt aktuelles Guthaben zurück. | (geplant) `ApiClient.getProfile`, Guthaben-Module |
| POST | `/api/account/funds` | Erstellt Pending-Transaktion zur Guthaben-Aufladung. | Zahlungsfluss über `PaymentModal` (indirekt) |
| GET | `/api/account/transactions` | Paginierten Verlauf abrufen. | `app/cp/account/transactions` Tabelle |
| POST | `/api/account/transactions` | Interner Deposit (direkte Saldoerhöhung). | `ApiClient.addFunds` (z. B. Admin/Tests) |
| GET | `/api/account/activities` | Letzte Aktivitäten des Nutzers. | `usePageData` Dashboard-Widgets |
| GET | `/api/account/statistics` | Aggregierte Kennzahlen (Services, Tickets, Rechnungen). | `usePageData`, Kontodashboard |
| GET | `/api/account/download-gdpr` | Exportiert sämtliche Nutzerdaten als JSON-Datei. | Button in `app/cp/account/page.tsx` |
| GET | `/api/account/upgrade` | Prüft Upgrade-Berechtigung & Status. | `app/cp/account/upgrade` |
| POST | `/api/account/upgrade` | Startet einen Upgrade-Antrag. | `app/cp/account/upgrade` CTA |
| DELETE | `/api/account/upgrade` | Storniert laufenden Antrag. | `app/cp/account/upgrade` |
| POST | `/api/account/2fa/enable` | Generiert Secret + Backup-Codes. | `ApiClient.enable2FA`, (ältere Flows) |
| POST | `/api/account/2fa/verify` | Aktiviert 2FA nach Tokenprüfung. | `ApiClient.verify2FA` |

> Hinweis: Für aktuelle 2FA-UI nutzt das CP die Auth-Pfade `/api/auth/2fa/**`. Die Account-Endpunkte werden jedoch weiterhin vom `ApiClient` verwendet (z. B. für Legacy-Clients oder Admin-Tools).

---

## Detailbeschreibungen

### `/api/account/profile`

- **GET**: Antwort `{ user: {...} }`, sensible Felder (`passwordHash`) werden entfernt. Wird beim Laden des CP (`usePageData`) und in diversen Komponenten (`Navbar`, Checkout, Affiliate-Ansicht) konsumiert.
- **Beispiel-Request (GET)**:

```json
{
  "method": "GET",
  "url": "/api/account/profile",
  "headers": {
    "Accept": "application/json",
    "Cookie": "session_token=<token>"
  }
}
```

- **PUT**: Erwartet JSON-Body mit optionalen Feldern `firstName`, `lastName`, `email`, sowie `currentPassword` + `newPassword` für Passwortwechsel. Frontend (`app/cp/account/edit`) hashed Passwörter clientseitig (`hashPasswordClient`) und sendet diese als Strings. Erfolg liefert `message` + aktualisierten Nutzer.
- **Beispiel-Request (PUT)**:

```json
{
  "method": "PUT",
  "url": "/api/account/profile",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  },
  "body": {
    "firstName": "Anna",
    "lastName": "Schmidt",
    "email": "anna.schmidt@example.com",
    "currentPassword": "<hashed-current-password>",
    "newPassword": "<hashed-new-password>"
  }
}
```

```24:74:app/api/account/profile/route.ts
export const PUT = withAuth(async (request, user) => {
  const { firstName, lastName, email, currentPassword, newPassword } = await request.json();
  // ...
  const updatedUser = await prisma.user.update({ where: { id: user.id }, data: updateData });
  return NextResponse.json({ message: 'Profile updated successfully', user: sanitizedUser });
});
```

**Frontend-Besonderheiten**
- `secureRequest` aus `useCSRF()` setzt den notwendigen `x-csrf-token`.
- Fehler werden Benutzerfreundlich angezeigt (z. B. falsches aktuelles Passwort).

### `/api/account/funds`

- **GET**: Nutzt das bereits geladene Userobjekt aus `withAuth` und liefert Balance, Währung und `lastUpdated`. Endpunkt ist für Dashboard-Statistiken vorgesehen.
- **Beispiel-Request (GET)**:

```json
{
  "method": "GET",
  "url": "/api/account/funds",
  "headers": {
    "Accept": "application/json",
    "Cookie": "session_token=<token>"
  }
}
```

- **POST**: Erwartet `{ amount, paymentMethod }`. Betrag muss zwischen `5.00` und `250.00` € liegen und in `0,10`-Schritten. Erzeugt eine Pending-Transaktion; tatsächliche Saldoerhöhung geschieht in Payment-Webhooks (`/api/payments/**`). Rückgabe enthält Transaktions-ID und Status.
- Frontend: `PaymentModal` leitet die Zahlungsabwicklung über die jeweiligen Payment-Provider ein; bei Erfolg verweist die UI den Nutzer auf `/cp/account/addfund`.
- **Beispiel-Request (POST)**:

```json
{
  "method": "POST",
  "url": "/api/account/funds",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  },
  "body": {
    "amount": 25.5,
    "paymentMethod": "credit-card"
  }
}
```

### `/api/account/transactions`

- **GET**: Unterstützt Pagination mittels Query-Parametern `page` und `limit` (Standard: `page=1`, `limit=10`, max `1000`). Antwort enthält `transactions` + `pagination`-Metadaten. Verwendet in `app/cp/account/transactions/page.tsx` zur Darstellung einer Tabelle mit Blätternavigation.
- **POST**: Dient internen/automatisierten Einzahlungen (`DEPOSIT`). Validiert `amount` (positiv, ≤ 10 000) und aktualisiert das Guthaben atomar via `prisma.$transaction`. Im regulären UI wird stattdessen der Funds-Flow genutzt.
- **Beispiel-Request (GET)**:

```json
{
  "method": "GET",
  "url": "/api/account/transactions?page=1&limit=10",
  "headers": {
    "Accept": "application/json",
    "Cookie": "session_token=<token>"
  }
}
```

- **Beispiel-Request (POST)**:

```json
{
  "method": "POST",
  "url": "/api/account/transactions",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  },
  "body": {
    "amount": 99.9,
    "description": "Support-Guthaben-Aufladung"
  }
}
```

### `/api/account/activities`

- **GET**: Optionaler Query-Parameter `limit` (Standard 5). Antwort liefert strukturierte Aktivitäten inkl. `timeAgo` via `date-fns`. Eingebunden in `usePageData` für Dashboard-Kacheln und in `IntegratedManagementSite`.
- **Beispiel-Request (GET)**:

```json
{
  "method": "GET",
  "url": "/api/account/activities?limit=5",
  "headers": {
    "Accept": "application/json",
    "Cookie": "session_token=<token>"
  }
}
```

### `/api/account/statistics`

- **GET**: Aggregiert Zähler (`activeServices`, `pendingTickets`, `pendingInvoices`) über Prisma-Abfragen. `usePageData` lädt diese Werte zur Anzeige im Nutzer-Dashboard.
- **Beispiel-Request (GET)**:

```json
{
  "method": "GET",
  "url": "/api/account/statistics",
  "headers": {
    "Accept": "application/json",
    "Cookie": "session_token=<token>"
  }
}
```

### `/api/account/download-gdpr`

- **GET**: Prüft Session über `verifySession` (anstatt `withAuth`, da binär-Download). Stellt umfangreichen JSON-Export bereit und setzt `Content-Disposition` zum Herunterladen. UI (`app/cp/account/page.tsx`) bietet einen Button, der den Download als Blob startet und eine Datei `gdpr-export-<timestamp>.json` speichert.
- **Beispiel-Request (GET)**:

```json
{
  "method": "GET",
  "url": "/api/account/download-gdpr",
  "headers": {
    "Accept": "application/json",
    "Cookie": "session_token=<token>"
  }
}
```

### `/api/account/upgrade`

- **GET**: Ruft `canRequestAccountUpgrade` auf und liefert Status (`canUpgrade`, `reason`, `hasPendingRequest`, evtl. bestehender Antrag). `app/cp/account/upgrade/page.tsx` zeigt basierend darauf Aktionsbuttons oder Statusmeldungen.
- **Beispiel-Request (GET)**:

```json
{
  "method": "GET",
  "url": "/api/account/upgrade",
  "headers": {
    "Accept": "application/json",
    "Cookie": "session_token=<token>"
  }
}
```

- **POST**: Erstellt über `requestAccountUpgrade` einen neuen Antrag (`status: PENDING`), generiert zugleich eine Benachrichtigung. Frontend nutzt `secureRequest` und reagiert auf Erfolg/Fehler mit Messaging.
- **Beispiel-Request (POST)**:

```json
{
  "method": "POST",
  "url": "/api/account/upgrade",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  },
  "body": {}
}
```

- **DELETE**: Nutzt `cancelAccountUpgrade`, erlaubt nur Storno im Status `PENDING`. UI bietet die Option, einen laufenden Antrag zurückzuziehen.
- **Beispiel-Request (DELETE)**:

```json
{
  "method": "DELETE",
  "url": "/api/account/upgrade",
  "headers": {
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  }
}
```

### `/api/account/2fa/*`

- **POST `/enable`**: Generiert (falls nicht bereits aktiv) ein neues TOTP-Secret und Backup-Codes, speichert diese im Table `twoFactor` (noch `isEnabled: false`) und liefert QR-Code (`data:image/png;base64,...`), Secret (`base32`) sowie Codes. Wird vom `ApiClient` verwendet; aktuelle CP-Ansichten greifen jedoch auf `/api/auth/2fa/setup` zurück.
- **Beispiel-Request (`POST /enable`)**:

```json
{
  "method": "POST",
  "url": "/api/account/2fa/enable",
  "headers": {
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  },
  "body": {}
}
```

- **POST `/verify`**: Erwartet `{ token }` und validiert diesen via `speakeasy.totp.verify`. Bei Erfolg wird `twoFactor.isEnabled` auf `true` gesetzt. Antwort enthält Erfolgsmeldung.
- **Beispiel-Request (`POST /verify`)**:

```json
{
  "method": "POST",
  "url": "/api/account/2fa/verify",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  },
  "body": {
    "token": "123456"
  }
}
```

---

## Frontend-Integrationspunkte

- **`lib/api-client.ts`**: Bündelt programmatische Aufrufe (z. B. mobile Clients oder Admin-Tools). Stellt Methoden wie `getProfile`, `updateProfile`, `enable2FA`, `addFunds` bereit.
- **React Hooks / Seiten**:
  - `app/cp/hooks/usePageData.ts`: Lädt Profil, Statistiken, Aktivitäten, Transaktionen beim Dashboard-Init.
  - `app/cp/account/edit/page.tsx`: Bearbeitung von Email/Passwort.
  - `app/cp/account/transactions/page.tsx`: Tabellenansicht mit Pagination.
  - `app/cp/account/page.tsx`: Anzeigen von Salden, Status und DSGVO-Download.
  - `app/checkout/page.tsx`: Prüft Profil während eines Kaufs.
- **CSRF-Handling**: `useCSRF()` (Client-Hook) holt `csrf-token`-Cookie, setzt Header und übernimmt Token-Rotation.

---

## Anforderungen & Fehlerbilder

- **Validierungsfehler**: Antworten mit `400` und `error`-Feld (z. B. ungültiger Betrag, fehlendes Token). Frontend sollte `response.ok` prüfen und Fehlermeldungen anzeigen.
- **Session abgelaufen**: `withAuth` bzw. `verifySession` liefern `401`, worauf das Frontend Nutzer zum Login weiterleiten muss.
- **429 Rate Limit**: Wird durch Middleware erzeugt; UI sollte Retry mit Verzögerung anbieten.
- **500 Serverfehler**: Logging vorhanden (`console.error`). Bei wiederholten Fehlern sollte Support kontaktiert werden.

---

## Weiterführende Ressourcen

- `docs/prisma.md` – Datenbankzugriff & Best Practices
- `docs/middleware-auth.md` – Middleware-Schutz, CSRF und Rate-Limiting
- Source-Dateien unter `app/api/account/**` für Implementierungsdetails


