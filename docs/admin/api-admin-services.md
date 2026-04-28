## Überblick

Der Admin-Namespace `/api/admin/services` stellt Einsicht- und Fulfillment-Funktionen für Kundenservices bereit. Alle Routen verwenden `withAuth` und prüfen `user.role === 'ADMIN'`.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/services` | Listet alle Services inkl. Nutzer-/Produktinfos. |
| GET | `/api/admin/services/{id}` | Detailansicht mit Rechnungen, Historie, Computed Data. |
| POST | `/api/admin/services/{id}/fulfill` | Setzt Dedizierten Service auf „bereitgestellt“ (Rack/IP etc.). |
| (POST) | `/api/admin/services/{id}/actions` | Weitere Aktionen (z. B. Suspend/Resume) – siehe jeweilige Route. |

---

## GET `/api/admin/services`

- Antwort: `services`-Array mit `prisma.service.findMany` (absteigend `createdAt`).
- Enthält:
  - `user` (Basisdaten)
  - `product` (Name, Typ, Kategorie, Grundpreis)
  - Standard-Servicefelder (`status`, `configuration`, `expiresAt` usw.).

Beispiel:
```json
{
  "services": [
    {
      "id": "srv_123",
      "name": "Dedicated Server #1",
      "type": "DEDICATED",
      "status": "ACTIVE",
      "user": { "email": "kunde@example.com" },
      "product": { "name": "DEDI-01 Server", "basePrice": 140.0 }
    }
  ]
}
```

---

## GET `/api/admin/services/{id}`

- Liefert Service + zusätzliche Daten:
  - `configuration` (geparst aus JSON).
  - `relatedInvoices` (bis zu 10 jüngste Rechnungen, deren Beschreibung Service-ID/Name enthält).
  - `serviceHistory` (aus Konfig-Feldern wie `lastAction`).
  - `computedData` (berechnete Kennzahlen, teilweise Mock/Fallbacks: `monthlyRevenue`, `uptime`, `resourceUsage`).
- Fehler:
  - `404` wenn Service nicht existiert.
  - `403` ohne Admin-Rechte.

---

## POST `/api/admin/services/{id}/fulfill`

- Nur für Dedizierte Services (`type === 'DEDICATED'`); fordert Service muss `ACTIVE` und noch nicht erfüllt sein (kein `rackNumber`/`ipAddress` gesetzt).
- **Body** (Pflichtfelder):
  ```json
  {
    "rackNumber": "R12",
    "unitPosition": "U4",
    "unitHeight": 2,
    "ipAddress": "203.0.113.10",
    "serverUsername": "root",
    "serverPassword": "secret123",
    "notes": "Bereitstellung abgeschlossen"
  }
  ```
- Ablauf:
  1. Aktualisiert Service (Rack-, IP-, Zugangsdaten).
  2. Falls Order verknüpft: setzt Order-Status `FULFILLED`, schreibt Daten + `fulfilledBy`, `fulfilledAt`.
  3. Sendet E-Mail (`emailService.sendDedicatedServerFulfillmentEmail`) an Kunden mit Zugangsdaten/Standort.
- Antwort:
```json
{
  "message": "Service fulfilled successfully",
  "service": { ... aktualisierte Felder ... }
}
```
- Fehlerfälle: 401/403 (Auth), 404 (Service nicht gefunden), 400 (nicht dediziert, falscher Status, Felder fehlen, bereits erfüllt).

---

## `/api/admin/services/{id}/actions`

- Zusätzliche Aktionsendpunkte (Suspend, Resume, IP-Reset etc.) befinden sich unter `actions/route.ts`. Struktur ähnlich: Admin-Check, Service-Lookup, Domain-spezifische Logik.

---

## Hinweise

- Admins können Services zentral überwachen und Provisionierungsschritte nachvollziehen.
- Sensitive Daten (Server-Zugang) werden nur im Fulfillment-Endpunkt gesetzt; achten Sie auf sichere Speicherung/Maskierung im Frontend.
- Fulfillment synchronisiert Order-Status, damit Accounting/Pipeline konsistent bleibt.

