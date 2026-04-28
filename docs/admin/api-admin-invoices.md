## Überblick

Der Endpoint `/api/admin/invoices` erlaubt Admins, Rechnungen einzusehen und manuell zu erstellen. Die Routen sind mit `withAdmin` abgesichert.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/invoices` | Listet Rechnungen (Filter & Paging). |
| POST | `/api/admin/invoices` | Erstellt eine neue Rechnung für einen Nutzer. |

---

## GET `/api/admin/invoices`

- **Query-Parameter**:
  - `status` (optional): Filter nach Rechnungsstatus (`UNPAID`, `PAID`, `OVERDUE`, …).
  - `userId` (optional): Filter auf Nutzer.
  - `limit` (Default 50) & `offset` (Default 0) für Pagination.
- Antwort:
  ```json
  {
    "invoices": [
      {
        "id": "inv_123",
        "number": "INV-2024-0001",
        "amount": 199.99,
        "status": "UNPAID",
        "user": { "email": "kunde@example.com", "firstName": "Max" },
        "sevdeskSynced": true,
        "sevdeskConfigured": true
      }
    ],
    "totalCount": 120,
    "sevdeskConfigured": true
  }
  ```
- Ergänzt je Invoice:
  - `sevdeskSynced`: `true`, wenn `sevdeskId` gesetzt.
  - `sevdeskConfigured`: globales Flag (`sevdeskService.isConfigured()`).

---

## POST `/api/admin/invoices`

- **Body** (Beispiel):
  ```json
  {
    "userId": "user_123",
    "amount": 99.99,
    "description": "Sonderabrechnung",
    "items": [
      { "name": "Support-Paket", "quantity": 1, "price": 99.99, "total": 99.99 }
    ],
    "dueDate": "2024-12-31T23:59:59Z",
    "type": "CUSTOM",
    "serviceId": "srv_456",
    "billingConfiguration": {
      "ram": 8,
      "ramPrice": 2.5,
      "cpu": 4,
      "cpuPrice": 5.0,
      "storage": 200,
      "storagePrice": 1.0,
      "serverType": "Dedicated Pro"
    }
  }
  ```
- Validierungen:
  - Pflicht: `userId`, `amount`, `description`.
  - Nutzer muss existieren.
- Rechnungsnummer wird dynamisch generiert (`INV-YYYY-####`).
- Abhängig von `type`:
  - `VPS`: Items anhand `billingConfiguration` ergänzt (RAM/CPU/Storage Zeilen).
  - `DEDICATED`: Einzelposition mit Serverbeschreibung.
  - Standard `CUSTOM`: nutzt übergebene `items`.
- Wenn `sevdeskService.isConfigured()`:
  - Versuch, Rechnung in SevDesk anzulegen (inkl. Items). Fehler werden geloggt, lokale Erstellung läuft weiter.
- Lokale Anlage via Prisma (`invoice` + optional `sevdeskId`).
- Optional Link zu `serviceId`: aktualisiert Service-Konfiguration (`linkedInvoiceId`, `lastBilledAt`, `lastBilledBy`).
- E-Mail an Nutzer (`emailService.sendInvoiceEmail`) mit Rechnungshinweis; Fehler beim Versand werden geloggt.
- Antwort:
  ```json
  {
    "message": "Invoice created successfully",
    "invoice": {
      "...": "...",
      "sevdeskSynced": true
    }
  }
  ```

---

## Sicherheit & Hinweise

- `withAdmin` blockt Nicht-Admins (`403`).
- `sevdeskConfigured` Flag erlaubt UI, Sync-Button zu deaktivieren, falls keine Integration.
- `billingConfiguration` dient als Hilfsmittel für produktspezifische Rechnungen; tatsächliche Preise sollten verifiziert werden.
- Für weitergehende Rechnungsvorgänge siehe `docs/api-invoices.md` (Kunden- & Queue-Endpunkte).


