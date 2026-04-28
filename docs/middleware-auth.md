## Überblick

Die Middleware (`middleware.ts`) schützt alle eingehenden Requests. Sie ist in Next.js registriert und greift damit vor jeder Route. Kernaufgaben:

- Weiterleitungen für authentifizierte / nicht authentifizierte Nutzer
- Wartungsmodus-Redirects
- Rate Limiting (je nach API-Bereich)
- CSRF-Schutz für zustandsverändernde Requests
- Setzen sicherheitsrelevanter HTTP-Header

```140:259:middleware.ts
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  // ...
  return addSecurityHeaders(NextResponse.next())
}
```

## Authentifizierung & Sitzungen

- **Session Cookie**: Die Middleware prüft auf `session_token`. Existiert dieses Cookie, gilt der Request als authentifiziert.
- **CP-Routen**: Alle Pfade unter `/cp` (Control Panel) sind geschützt. Ohne gültigen `session_token` erfolgt ein Redirect zu `/cp/login`.
- **Auth-Pages**: Erreicht ein bereits angemeldeter Benutzer `/cp/login` oder `/cp/signup`, leitet die Middleware sofort auf `/cp` um.
- **Login/Logout**: Authentifizierungs-Routen (`/api/auth/**`) setzen bzw. löschen den `session_token`. Nach erfolgreichem Login muss das Frontend nur dem Redirect folgen; keine zusätzlichen Header nötig.

## CSRF-Schutz

- **Token-Ausgabe**: Für nicht-API-Routen setzt die Middleware bei jedem Request ein `csrf-token`-Cookie (nicht `HttpOnly`, `SameSite='strict'`).
- **Validierung**: Für `POST`, `PUT`, `DELETE` auf `/api/**` erwartet die Middleware einen CSRF-Token
  - bevorzugt im Header `x-csrf-token`
  - fallback: `csrf-token`-Cookie
- **Einmaligkeit**: Tokens werden nach erfolgreicher Prüfung entfernt und unmittelbar erneuert.
- **Ausnahmen**: Login, Registrierung, Webhooks und einzelne High-Frequency-Endpunkte (z. B. `/api/cart`) sind explizit freigestellt.

## Rate Limiting

- **Standard**: 100 Requests pro 15 Minuten (konfigurierbar über `RATE_LIMIT_*`).
- **Auth**: Authentication-Endpoints sind strenger begrenzt (5 Requests pro 5 Minuten via `AUTH_RATE_LIMIT_*`).
- **Payments**: Mittelstarke Limits (`PAYMENT_RATE_LIMIT_*`).
- **Bypass**: Entwicklung (`NODE_ENV=development`), Localhost sowie Requests mit Header `x-dev-panel: true` sind ausgenommen.

## Sicherheits-Header

- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy`: restriktiv auf Eigenressourcen plus definierte CDNs
- Optional `Strict-Transport-Security` in Produktion

## Wartungsmodus

- Wenn `MAINTENANCE_MODE === 'true'`, werden alle Requests (außer `/maintenance` und `/api/**`) auf `/maintenance` umgeleitet.

## Anforderungen ans Frontend

- **Authentifizierte Bereiche**: Sichert den `session_token` im Cookie-Speicher; keine manuelle Header-Verwaltung nötig.
- **Formulare & Mutationen**: Vor `POST/PUT/DELETE` den CSRF-Token aus `csrf-token`-Cookie auslesen und als `x-csrf-token` senden.
- **Dev Panel**: Für interne Tools kann `x-dev-panel: true` gesetzt werden, um Rate-Limits zu umgehen (nur in gesicherter Umgebung).
- **Fehlerhandling**: Bei 403 (CSRF) neuen Token anfordern oder Seite neu laden; bei 429 (Rate Limit) Retry mit Backoff.

## Relevante Konfigurationsvariablen

- `NODE_ENV`
- `MAINTENANCE_MODE`
- `RATE_LIMIT_WINDOW` & `RATE_LIMIT_MAX_REQUESTS`
- `AUTH_RATE_LIMIT_WINDOW` & `AUTH_RATE_LIMIT_MAX_REQUESTS`
- `PAYMENT_RATE_LIMIT_WINDOW` & `PAYMENT_RATE_LIMIT_MAX_REQUESTS`


