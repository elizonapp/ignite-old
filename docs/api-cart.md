## Überblick

Die v2-Warenkorb-API (`/api/cart/v2`) verwaltet den Warenkorb rein serverseitig über Cookies. Sie validiert Produkte und Preise, berechnet Zwischensummen und verhindert Manipulationen. Die Schnittstelle richtet sich an Client-Anwendungen wie Checkout-Flow und Produktseiten.

### Merkmale
- Speicherung in zwei Cookies: `cart` (HttpOnly) und `cart-data` (Frontend-Lesezugriff).
- Preisberechnung ausschließlich serverseitig via `pricingService`.
- Produktvalidierung durch Prisma (Status, Limits, Konfiguration).
- Dedizierte Server können nur einmal bestellt werden (`quantity = 1`).
- Rabattfunktionen aktuell nicht implementiert (PATCH liefert Fehler).

### Frontend-Verbraucher
- `app/checkout/page.tsx`, `app/checkout/confirm/page.tsx`, `app/checkout/success/page.tsx`
- Global nutzbare Komponenten (`Navbar`, modale Wagenansichten) lesen `cart-data`.

---

## Endpoint-Katalog

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/cart/v2` | Liefert aktuellen Warenkorb (inkl. Totals). |
| POST | `/api/cart/v2` | Fügt Produkt mit Konfiguration hinzu. |
| PUT | `/api/cart/v2` | Aktualisiert Menge eines Items oder entfernt bei `quantity <= 0`. |
| DELETE | `/api/cart/v2` | Entfernt Item (`?itemId=...`) oder leert Warenkorb (`?clear=true`). |
| PATCH | `/api/cart/v2` | Reserviert für Rabatte (`apply_discount`, `remove_discount`), derzeit nicht implementiert. |

---

## Datenstrukturen

### `CartItem`
- `id`: eindeutige ID (Server generiert)
- `productId`, `name`, `type` (`VPS`, `DEDICATED`, `ADDON`)
- `price`, `setupFee`, `totalCost`
- `configuration`: Nutzerkonfiguration (z. B. RAM, CPU)
- `quantity`: Anzahl (Dediziert max. 1)
- `pricingBreakdown`: optionale Aufschlüsselung
- `createdAt`: ISO-String

### `Cart`
- `items`: Array `CartItem[]`
- `subtotal`, `setupFees`, `total`, `totalWithSetup`
- `itemCount`
- Optional `discount` (noch ungenutzt)

---

## Detailbeschreibungen & Beispiel-Requests

### GET `/api/cart/v2`

Liest Cookies, berechnet Totals via Helper-Funktion (`calculateCartTotals`) und liefert Standardwerte bei leerem Warenkorb.

```json
{
  "method": "GET",
  "url": "/api/cart/v2",
  "headers": {
    "Accept": "application/json"
  }
}
```

### POST `/api/cart/v2`

1. Validiert Payload (`productId`, `name`, `type`, `configuration`).
2. Lädt Produkt via Prisma, prüft Status (`ACTIVE`).
3. Prüft VPS-/Dedicated-Limits; ruft den passenden `pricingService`-Helper.
4. Erzeugt Item-ID, aktualisiert vorhandenes Item oder fügt neu hinzu.
5. Speichert aktualisierten Warenkorb in Cookies (`cart`, `cart-data`).

```json
{
  "method": "POST",
  "url": "/api/cart/v2",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "productId": "prod_vps_basic",
    "name": "VPS Basic",
    "type": "VPS",
    "configuration": {
      "cpuFamily": "EPYC",
      "cpu": 2,
      "ram": 4,
      "storage": 80
    },
    "quantity": 1
  }
}
```

### PUT `/api/cart/v2`

Aktualisiert Mengen oder entfernt Artikel (`quantity <= 0`). Dedizierte Produkte dürfen nicht >1 werden.

```json
{
  "method": "PUT",
  "url": "/api/cart/v2",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "itemId": "1699352623456-abc123xyz",
    "quantity": 3
  }
}
```

### DELETE `/api/cart/v2`

- `?clear=true`: leert gesamten Warenkorb.
- `?itemId=<id>`: entfernt einzelnes Item.

```json
{
  "method": "DELETE",
  "url": "/api/cart/v2?itemId=1699352623456-abc123xyz",
  "headers": {
    "Accept": "application/json"
  }
}
```

### PATCH `/api/cart/v2`

Akzeptiert Aktionen `apply_discount` oder `remove_discount`, liefert derzeit Fehlermeldung (Placeholders für zukünftige Implementierung).

```json
{
  "method": "PATCH",
  "url": "/api/cart/v2",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "action": "apply_discount",
    "discountCode": "WELCOME10"
  }
}
```

Antwort:

```json
{
  "success": false,
  "error": "Rabatt-Funktionalität ist in der v2 Warenkorb-API noch nicht implementiert"
}
```

---

## Sicherheit & Validierung

- **Serverseitige Preisberechnung**: verhindert manipulierte Clientpreise.
- **Produktstatus**: Prisma prüft `product.status`.
- **Konfigurationsgrenzen**: RAM, CPU, Storage, IPv4 etc. werden gegen Produktlimits geprüft.
- **CSR**: Cookies werden HttpOnly gespeichert; CSRF-Schutz greift über globale Middleware.
- **Dedizierte Produkte**: Keine Mengensteigerung, um doppelte Ressourcenreservierung zu verhindern.

---

## Fehlercodes

- `400`: Fehlende Felder, ungültige Konfiguration, ungültige Preise, doppelte Dedicated-Items.
- `404`: Produkt/Warenkorb/Item nicht gefunden.
- `500`: Unerwartete Fehler (Logging über `console.error`).

---

## Weiterführende Ressourcen

- `@/lib/services/pricing` – Preisberechnung für VPS & Dedicated.
- `app/checkout/page.tsx` & `confirm/success` – Checkout-Flow.
- `docs/api-products.md` (falls vorhanden) – Produktinformationen.


