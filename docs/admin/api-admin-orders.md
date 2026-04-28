## Überblick

Der Namespace `/api/admin/orders` stellt Admin-Endpunkte bereit, um Bestellungen einzusehen, zu erfüllen oder zu stornieren. Authentifizierung erfolgt per `verifySession`; Zugriff ausschließlich für `user.role === 'ADMIN'`.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/orders` | Listet Bestellungen mit Pagination. |
| GET | `/api/admin/orders/{id}` | Details einer Bestellung. |
| POST | `/api/admin/orders/{id}/fulfill` | Bestellt erfüllen (Serverdaten eintragen). |
| POST | `/api/admin/orders/{id}/cancel` | Bestellung stornieren (Refund). |

---

## GET `/api/admin/orders`

- Query-Parameter:
  - `page` (Default 1)
  - `limit` (Default 50, Max 100)
- Antwort enthält transformierte Orderdaten:
  - Nutzerinfo (`customerName`, `customerEmail`)
  - Produktinfo (`productName`)
  - Fulfillment-Daten (`rackNumber`, `ipAddress`, `fulfilledAt`)
  - Vertrauliche Zugangsdaten (`serverUsername`, `serverPassword`) werden mit `***` maskiert.
  - `pagination`-Block (`total`, `totalPages`, `hasNext`, `hasPrev`).

---

## GET `/api/admin/orders/{orderId}`

- Liefert detaillierte Daten inkl.:
  - Produktbeschreibung
  - Services, die mit Order verknüpft sind
  - Unmaskierte Zugangsdaten (nur im Detail-Endpoint, da Admin-kritisch).
- 404, falls Order nicht existiert.

---

## POST `/api/admin/orders/{orderId}/fulfill`

- **Body** (Pflichtfelder):
  ```json
  {
    "rackNumber": "R12",
    "unitPosition": "U4",
    "unitHeight": 2,
    "ipAddress": "203.0.113.10",
    "serverUsername": "root",
    "serverPassword": "secret123",
    "notes": "Server provisioned via Proxmox"
  }
  ```
- Voraussetzungen:
  - Order existiert und `status === 'PENDING'`.
- Aktionen:
  - Aktualisiert Order (Status `FULFILLED`, setzt Layout-/Access-Daten, `fulfilledBy`, `fulfilledAt`).
  - Aktualisiert verknüpfte Services (`status: ACTIVE`, Rack/IP/Access-Daten).
  - Sendet Fulfillment-Mail an Kunden (`emailService.sendDedicatedServerFulfillmentEmail`).

---

## POST `/api/admin/orders/{orderId}/cancel`

- Nur für `status === 'PENDING'`.
- Aktionen:
  - Setzt Order auf `CANCELLED`, trägt Admin in `fulfilledBy`, `fulfilledAt` (Abbruchzeit) ein.
  - Services -> `CANCELLED`; bei Dedicated Order: verknüpftes Produkt `status: ACTIVE`.
  - Erstattet Betrag (`user.balance.increment(amount)`) & erstellt `transaction` (`type: REFUND`).
- Antwort: `{ message, order }`.

---

## Sicherheit & Hinweise

- Rollenprüfung in jedem Endpoint (`401` → nicht eingeloggte, `403` → keine Admin-Rechte).
- Maske für sensible Daten im Listen-Endpoint, volle Daten nur im Detail-View.
- Automatische E-Mail/Refunds – Fehler werden geloggt; API gibt dennoch Erfolg aus, sofern zentrale Operation erfolgreich.
- Enge Verzahnung mit Service-/Produkt-Status: Fulfillment aktiviert Services, Cancel stellt Produktkapazitäten wieder her.


