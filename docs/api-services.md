## Überblick

Die Service-API verwaltet Kundendienste (Bestellung, Details, Berechtigungen, IP-Verwaltung, Kündigung) und stellt Zusatzfunktionen wie Produktlisten bereit. Die meisten Routen sind authentifizierungspflichtig (`withAuth` bzw. `verifySession`). Admin- bzw. Besitzerrechte werden über `checkServiceAccess`/`OptimizedServicePermissions` geprüft.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET/POST | `/api/services` | Eigene Services auflisten / neuen Service bestellen. |
| GET/PUT | `/api/services/{id}` | Service-Details abrufen / aktualisieren. |
| GET/POST/PUT/DELETE | `/api/services/{id}/permissions` | Berechtigungen verwalten. |
| GET/POST | `/api/services/{id}/ip` | (Mock) IP-Management für integrierte Services. |
| POST | `/api/services/{id}/cancel` | Service kündigen. |
| GET | `/api/services/products` | Produktübersicht für Service-Auflistungen (separate Datei). |

---

## Basis-Routen `/api/services`

### GET `/api/services`
- Liefert Services (`prisma.service.findMany`) des eingeloggten Nutzers, sortiert nach `createdAt desc`.
- Response: `{ services: [...] }`.

### POST `/api/services`
- **Body**: `{ productId, name, configuration }`.
- Validierungen:
  - Produkt existiert und ist `ACTIVE` (nicht `SOLD_OUT`).
  - Produktstatus `SOLD_OUT` oder `INACTIVE` → `400/404`.
- Ablauf:
  1. Legt `service` mit Status `PENDING` an, `configuration` enthält Zusatzinfos (`orderDate`, `requiresManualSetup` für Dedicated).
  2. Berechnet `expiresAt` (1 Monat).
  3. Bestimmt `serviceType` aus Produktdaten.
  4. Erstellt Invoice via `BillingService.createInvoiceForService` (Beschreibung „Initial setup …“).
  5. Loggt Aktivitäten (`logServiceCreated`, `logInvoiceCreated`).
  6. Für Dedicated Server wird ein Hinweis (`specialNotice`) im Response mitgegeben (7-Tage-Regel).
- Response: Enthält Service, Invoice-Infos, `redirectUrl` zum Rechnungsview.

---

## Service-Details `/api/services/{id}`

### GET `/api/services/{id}`
- Nutzt `checkServiceAccess(id, user)`:
  - Erlaubt Zugriff für Besitzer, Berechtigte, Admins.
- Antwort `{ service }` oder `403`/`404`.

### PUT `/api/services/{id}`
- Auch `checkServiceAccess`, aber `access.canManage` erforderlich (Owner/Admin).
- Body-Felder optional: `name`, `autoRenew`, `configuration`.
- Aktualisiert Service (`configuration` JSON-string).
- Antwort: `{ message, service }`.

---

## Berechtigungen `/api/services/{id}/permissions`

`OptimizedServicePermissions` fasst Berechtigungslogik zusammen. Zugriff nur möglich, wenn `canAccess`, Verwaltung (`grant/update/revoke`) nur für Owner/Admin (`canManage`).

- **GET**: Liefert Liste bestehender Permissions inkl. User/Grantor-Info, Parsed `permissions`-Array sowie Flags (`isOwner`, `canManagePermissions`).
- **POST**: Vergibt Berechtigung an `userId` (Array `permissions`). Validiert Nutzerexistenz.
- **PUT**: Aktualisiert bestehende Permissions (muss existieren).
- **DELETE**: Entfernt Berechtigung (`?userId=`).

Fehlerfälle: `403` (kein Zugriff), `404` (Service/Permission nicht gefunden), `400` (fehlende Felder), 500 (Serverfehler).

---

## IP-Verwaltung `/api/services/{id}/ip`

Nur für integrierte Services (`configuration.serviceType === 'integrated'`). Aktuell Mock-Implementierung, in Realität würde Proxmox-API angesprochen.

- **GET**: Gibt `ips` Array (Mock) zurück.
- **POST**: Aktionen `add`, `remove`, `update`. Validiert `ipAddress`, `type`. Loggt statt realer API-Aufrufe.
- Zugriffe nur mit `IP_MANAGEMENT`-Rechten (`checkServiceAccess(id, user, 'IP_MANAGEMENT')`).

---

## Kündigung `/api/services/{id}/cancel`

Verwendet `verifySession` (statt `withAuth`) und prüft, dass der Service dem Nutzer gehört. Anschließend:

- `BillingService.canCancelService` bewertet, ob Kündigung möglich (z. B. 7-Tage-Regel bei Dedicated).
- Gibt IP-Adressen frei (`IPAssignmentService.releaseIPForService`) – Fehler führen nicht zum Abbruch.
- Dedicated:
  - `autoRenew: false`, `status: 'CANCELLED'`, Konfigurationsflag `cancellationRequested`.
  - Produkt wird `status: 'ACTIVE'` (wieder verfügbar).
  - E-Mail an Nutzer.
  - Response: Kündigungsdatum, Hinweis.
- VPS:
  - `autoRenew: false`, `status: 'CANCELLED'`, Konfigurationsnotiz.
  - E-Mail an Nutzer.
  - Antwort enthält Kündigungsdatum.

---

## Sicherheit & Best Practices

- **Berechtigungen**: `checkServiceAccess` + `OptimizedServicePermissions` stellen sicher, dass nur Besitzer/Admins sensible Aktionen ausführen.
- **Produkstatus**: POST validiert Verfügbarkeit, verhindert Mehrfachkauf von ausverkauften Dedicated-Servern.
- **Billing-Integration**: Jede Bestellung erzeugt Rechnung & Logging.
- **Kündigung**: Dedicated Server respektieren 7-Tage-Regel (über `BillingService.canCancelService`).
- **Mock-IP**: Bis echte Proxmox-Zugriffe implementiert sind, nur Testdaten zurückgegeben.

---

## Frontend-Verbraucher

- Control Panel `/cp/services/**`: listet Services, ruft Detail-/Cancel-/Permisions-/IP-Endpunkte auf.
- Checkout: ruft POST `/api/services` an, sobald Bestellung abgeschlossen ist.
- Admin-/Support-Tools nutzen `adminOnly`-Funktionen aus Berechtigungen/Access-Check.

Weitere Details zu Rechnungen und Billing siehe `docs/api-invoices.md` und `docs/api-payments.md`.


