## Übersicht

Der Endpunkt-Namensraum `/api/addresses` verwaltet Rechnungs- und Lieferadressen eines eingeloggten Nutzers. Alle Routen erfordern eine gültige Sitzung (`session_token`-Cookie). Mutierende Requests (`POST`, `PUT`, `DELETE`) prüfen zusätzlich den CSRF-Token; das Control Panel nutzt hierfür den Hook `useCSRF()`.

- `app/components/AddressSelector.tsx` bildet die Hauptschnittstelle im Frontend (Bestell-Checkout, Support-Formulare).
- `app/cp/account/addresses/page.tsx` ermöglicht die Verwaltung im Kundenbereich.
- Die Validierung erfolgt serverseitig über `InputValidator.validateBillingInfo`, das abhängig vom Kontotyp (`PERSONAL` vs. `BUSINESS`) verschiedene Pflichtfelder erzwingt.

---

## Endpoint-Katalog

| Methode | Pfad | Beschreibung | Frontend-Verbraucher |
|---------|------|--------------|-----------------------|
| GET | `/api/addresses` | Listet alle Adressen des Nutzers, Standardadresse zuerst. | `AddressSelector`, `checkout/page.tsx`, CP-Adressverwaltung |
| POST | `/api/addresses` | Legt eine neue Adresse an (max. 10 pro Nutzer). | `AddressSelector`, CP-Adressverwaltung |
| PUT | `/api/addresses/{id}` | Aktualisiert eine bestehende Adresse. | `AddressSelector`, CP-Adressverwaltung |
| DELETE | `/api/addresses/{id}` | Löscht eine Adresse; setzt ggf. neue Standardadresse. | `AddressSelector`, CP-Adressverwaltung |
| POST | `/api/addresses/{id}/default` | Markiert eine Adresse als Standard. | `AddressSelector`, Checkout-Flows |

---

## Detailbeschreibungen

### `GET /api/addresses`

- Nutzung von `withAuth`; Rückgabe `{ success: true, addresses: [...] }`, sortiert nach `isDefault` und `createdAt`.

```json
{
  "method": "GET",
  "url": "/api/addresses",
  "headers": {
    "Accept": "application/json",
    "Cookie": "session_token=<token>"
  }
}
```

### `POST /api/addresses`

- Validiert über `InputValidator.validateBillingInfo`. Für Privatkonten (`PERSONAL`) sind Firmenfelder unzulässig; Geschäfts-Konten benötigen u. a. `company` und gültige `vatNumber`.
- Maximal 10 Adressen pro Nutzer (`MAX_ADDRESSES`). Erste Adresse wird automatisch Standardadresse; sonst kann `isDefault: true` gesetzt werden, wodurch andere Adressen auf `false` gesetzt werden.

```json
{
  "method": "POST",
  "url": "/api/addresses",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  },
  "body": {
    "firstName": "Max",
    "lastName": "Mustermann",
    "address": "Musterstraße 1",
    "postalCode": "10115",
    "city": "Berlin",
    "country": "Germany",
    "company": null,
    "vatNumber": null,
    "isDefault": true
  }
}
```

### `PUT /api/addresses/{id}`

- Nutzt `verifySession` (einfache Session-Prüfung) statt `withAuth`, da Route dynamischen Segmentpfad verwendet.
- Kontrolliert, dass die Adresse zum aktuellen Nutzer gehört; setzt bei `isDefault: true` alle anderen Adressen auf `false`.

```json
{
  "method": "PUT",
  "url": "/api/addresses/8f4c1a9d-1234-4d21-9d0a-abc123456789",
  "headers": {
    "Content-Type": "application/json",
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  },
  "body": {
    "firstName": "Max",
    "lastName": "Muster",
    "address": "Neue Straße 5",
    "postalCode": "20095",
    "city": "Hamburg",
    "country": "Germany",
    "isDefault": true
  }
}
```

### `DELETE /api/addresses/{id}`

- Prüft Besitz der Adresse; falls die gelöschte Adresse Standard war, wird die älteste verbleibende Adresse als neue Standardadresse gesetzt.

```json
{
  "method": "DELETE",
  "url": "/api/addresses/8f4c1a9d-1234-4d21-9d0a-abc123456789",
  "headers": {
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  }
}
```

### `POST /api/addresses/{id}/default`

- Markiert eine Adresse als Standard, indem zunächst alle anderen `isDefault`-Flags auf `false` gesetzt werden.

```json
{
  "method": "POST",
  "url": "/api/addresses/8f4c1a9d-1234-4d21-9d0a-abc123456789/default",
  "headers": {
    "x-csrf-token": "<csrf-token>",
    "Cookie": "session_token=<token>"
  },
  "body": {}
}
```

---

## Frontend-Integrationspunkte

- `app/components/AddressSelector.tsx`: Lädt, erstellt, aktualisiert und löscht Adressen; setzt Standardadresse im Checkout oder Formularen.
- `app/checkout/page.tsx`: Nutzt Adressliste zur Auswahl im Bestellprozess und setzt Standardadresse vor Zahlung.
- `app/cp/account/addresses/page.tsx`: Kundenportal zur Adressverwaltung (CRUD).
- `app/cp/support/insurance/page.tsx`: Greift auf bestehende Adressen zu, um Versicherungsanträge vorzubelegen.

---

## Typische Fehlerfälle

- `400 Validation failed`: Ungültige Pflichtfelder, überschrittenes Limit oder fehlende Unternehmensdaten bei Business-Accounts.
- `401 Nicht autorisiert`: Session abgelaufen oder nicht vorhanden.
- `404 Adresse nicht gefunden`: ID gehört nicht zum angemeldeten Nutzer.
- `500 Interner Serverfehler`: Unerwartete Datenbankprobleme; Logs prüfen.

---

## Weiterführende Ressourcen

- `docs/prisma.md` – Informationen zum Prisma-Setup und Datenzugriff.
- `docs/middleware-auth.md` – Details zu Session-Prüfung, CSRF und Rate-Limiting.
- Quellcode: `app/api/addresses/**`, `app/components/AddressSelector.tsx`, `app/cp/account/addresses/page.tsx`.


