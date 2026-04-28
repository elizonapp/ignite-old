## Überblick

Der Namensraum `/api/auth` stellt die grundlegende Authentifizierung und Kontoverwaltung bereit: Registrierung, Login, Logout, E-Mail-Verifizierung, Passwort-Reset sowie Zwei-Faktor-Authentifizierung (2FA). Sämtliche Endpunkte arbeiten mit JSON und in vielen Fällen mit Cookies (`session_token`).

### Gemeinsame Eigenschaften
- **Sessions**: Erfolgreiche Logins generieren einen Session-Eintrag über `createSession`; Logout und Passwort-Reset invalidieren Sessions.
- **Passwörter**: Client-seitig vorab gehasht (z. B. SHA-256). Serverseitig erfolgt erneutes Hashing via `hashPassword` (BCrypt) sowie Prüfung in `verifyPassword`.
- **Tokens**: `generateToken` / `verifyToken` erzeugen signierte Tokens für E-Mail- und Passwort-Flows; Tokens werden zusätzlich in Prisma-Tabellen gespeichert (`emailVerificationToken`, `passwordResetToken`).
- **CSRF**: Für `POST`-Requests ohne bestehende Session nicht erforderlich (Login/Register). Endpunkte, die angemeldete Benutzer voraussetzen (2FA), laufen durch Middleware-CSRF-Schutz.

### Frontend-Verbraucher
- `app/cp/signup/page.tsx` – Registrierungsformular.
- `app/cp/login/page.tsx` (nicht im Ausschnitt, aber analog) – Login.
- `app/cp/logout/page.tsx` / Buttons – Logout.
- `app/cp/verify-email/page.tsx` – Token-Eingabe / Wiederholung.
- `app/cp/account/password-reset/**` – Passwort-Reset-Flows.
- `app/cp/account/2fa/*` – 2FA-Einrichtung.
- `app/components/Navbar.tsx`, Hooks etc. nutzen Login-Status / Session.

---

## Endpoint-Katalog

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| POST | `/api/auth/register` | Erstellt neues Konto, sendet Verifizierungslink. |
| POST | `/api/auth/login` | Prüft Anmeldedaten und setzt Session-Cookie. |
| POST | `/api/auth/logout` | Löscht Session und entfernt Cookie. |
| POST | `/api/auth/verify-email` | Verifiziert Email anhand Token. |
| GET  | `/api/auth/verify-email` | Token aus E-Mail-Link → Session & Redirect. |
| POST | `/api/auth/password-reset` | (Legacy) fordert Passwort-Reset an. |
| POST | `/api/auth/password-reset/request` | Fordert Reset an (DSGVO-konform). |
| POST | `/api/auth/password-reset/confirm` | Setzt neues Passwort anhand gültigem Token. |
| POST | `/api/auth/2fa/setup` | Startet 2FA-Setup, erzeugt Secret & Backup-Codes. |
| POST | `/api/auth/2fa/verify` | Aktiviert 2FA nach TOTP-Validierung. |

---

## Detailbeschreibungen & Beispiel-Requests

### Registrierung: `POST /api/auth/register`

- Pflichtfelder: `email`, `password`, `accountType` (`PERSONAL` oder `BUSINESS`).
- Erzeugt `emailVerificationToken` und sendet Verifizierungslink via `emailService`.
- Nutzer bleiben inaktiv (`isActive = false`) bis zur Verifizierung.

```json
{
  "method": "POST",
  "url": "/api/auth/register",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "email": "user@example.com",
    "password": "<sha256-password>",
    "firstName": "Max",
    "lastName": "Mustermann",
    "accountType": "PERSONAL"
  }
}
```

### Login: `POST /api/auth/login`

- Erwartet gehashte `password`; prüft `isActive`.
- Setzt `session_token` (HttpOnly, SameSite `lax`, max. 7 Tage).

```json
{
  "method": "POST",
  "url": "/api/auth/login",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "email": "user@example.com",
    "password": "<sha256-password>"
  }
}
```

### Logout: `POST /api/auth/logout`

- Liest `session_token`, löscht Session und Cookie.

```json
{
  "method": "POST",
  "url": "/api/auth/logout",
  "headers": {
    "Cookie": "session_token=<token>"
  }
}
```

### E-Mail-Verifizierung

- **POST**: Erwartet JSON `{ token }`. Prüft Datenbank und setzt `isActive = true`. Keine Session-Erstellung.

```json
{
  "method": "POST",
  "url": "/api/auth/verify-email",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "token": "<verification-token>"
  }
}
```

- **GET**: Wird direkt aus der Mail aufgerufen (`/api/auth/verify-email?token=...`). Nach Erfolg:
  - Nutzer wird verifiziert,
  - Session wird erzeugt,
  - Browser erhält `session_token` + Redirect auf `/cp`.

### Passwort-Reset

- **Legacy** `POST /api/auth/password-reset` (noch vorhanden für alte Clients). Empfiehlt direkte Nutzung der neuen Struktur.

- **Neuer Flow**:
  1. `POST /api/auth/password-reset/request`  
     - Always-success Response (Schutz vor Enumeration).  
     - Speichert `passwordResetToken`, sendet Mail.  

```json
{
  "method": "POST",
  "url": "/api/auth/password-reset/request",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "email": "user@example.com"
  }
}
```

  2. `POST /api/auth/password-reset/confirm`  
     - Validiert Token, setzt neues Passwort (`hashPassword`).  
     - Invalide Token → `400`; bei Erfolg werden alle Sessions gelöscht.

```json
{
  "method": "POST",
  "url": "/api/auth/password-reset/confirm",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "token": "<reset-token>",
    "password": "<new-sha256-password>"
  }
}
```

### Zwei-Faktor-Authentifizierung

- **POST `/2fa/setup`** (nur eingeloggte Nutzer):  
  - Erstellt oder aktualisiert `twoFactor`-Eintrag, liefert QR-Code-DataURL, Secret (`base32`) und formatierte Backup-Codes.

```json
{
  "method": "POST",
  "url": "/api/auth/2fa/setup",
  "headers": {
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  },
  "body": {}
}
```

- **POST `/2fa/verify`**: Prüft TOTP mit `speakeasy`. Erfolgreiche Validierung setzt `isEnabled = true`.

```json
{
  "method": "POST",
  "url": "/api/auth/2fa/verify",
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

## Validierung & Fehlerfälle

- `400 Bad Request`: Fehlende Pflichtfelder, ungültige Token, zu kurze Passwörter (< 8 Zeichen).
- `401 Unauthorized`: Bei Login (falsche Daten) oder wenn Session vorausgesetzt, aber nicht vorhanden (2FA-Routen via Middleware).
- `409 Conflict`: Benutzer bereits vorhanden (`register`), bestehender Token-Use.
- `429 Too Many Requests`: Middleware-Rate-Limiter greift bei `/api/auth/**`.
- `500 Internal Server Error`: Unerwartete Probleme (z. B. Datenbank, Maildienst).

---

## Weiterführende Ressourcen

- `docs/middleware-auth.md` – Rate-Limits, CSRF, Session-Handhabung.
- `docs/prisma.md` – Prisma-Konfiguration, Nutzung und Fehlerbehandlung.
- Relevanter Code: `@/lib/auth`, `@/lib/email`, `app/cp/**` Formulare, `app/api/account/**` (weitere Auth-Kontrollen).


