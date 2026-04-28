## Überblick

Die Produkte-API stellt sowohl öffentliche Informationen für Konfiguratoren als auch Admin-spezifische Management-Funktionen bereit. Sie umfasst drei Bereiche:

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/products` | Öffentliche Produktliste ohne Preise (optional Filter). |
| POST/PUT/DELETE | `/api/products` | Admin-Endpunkte zum Erstellen, Aktualisieren, Deaktivieren. |
| GET | `/api/products/calculator` | Produktdaten inklusive Preiskomponenten (für Kalkulatoren). |
| GET | `/api/products/discounts` | Aktive Rabatte für Produkte. |
| POST | `/api/products/discounts` | **Deprecated** – verweist auf Cart-API. |

---

## Öffentliche Produktliste

### GET `/api/products`

- **Query-Parameter**:
  - `type` (optional): `VPS`, `DEDICATED`, `ADDON`.
  - `active` (optional): `false`, um auch inaktive Produkte einzuschließen (Standard: nur `ACTIVE`).
- **Antwort**: Produktobjekte ohne Preisfelder (`basePrice`, `ramPricePerGB`, …) aus Sicherheitsgründen.
- JSON-Felder (`features`, `configuration`) werden vor der Antwort geparst.

```json
{
  "success": true,
  "products": [
    {
      "id": "prod_vps_basic",
      "name": "VPS Basic",
      "type": "VPS",
      "status": "ACTIVE",
      "configuration": { "minRam": 2, "maxRam": 16 },
      "features": ["SSD Storage", "IPv6"]
    }
  ]
}
```

---

## Admin-Management

Alle POST/PUT/DELETE auf `/api/products` sind über `withAdmin` abgesichert.

### POST `/api/products`
- **Body**:
  ```json
  {
    "name": "VPS Basic",
    "type": "VPS",
    "category": "cloud",
    "description": "…",
    "basePrice": 9.99,
    "configuration": { ... },
    "features": ["Fast SSD"],
    "status": "ACTIVE"
  }
  ```
- Speichert `configuration` & `features` als JSON-Strings.

### PUT `/api/products`
- Erfordert `id`.
- Alle Felder optional; nur bereitgestellte Werte werden aktualisiert.
- Beispiel:
  ```json
  { "id": "prod_vps_basic", "status": "INACTIVE", "basePrice": 11.99 }
  ```

### DELETE `/api/products`
- Query `?id=prod_vps_basic`.
- Löscht nicht physisch; setzt `status: INACTIVE`.
- Verhindert Deaktivierung, wenn Services das Produkt verwenden (gibt `400` zurück).

---

## Kalkulatordaten

### GET `/api/products/calculator`

- Wie `/api/products`, jedoch mit Preiskomponenten:
  - `basePrice`, `ramPricePerGB`, `cpuPricePerVCore`, `storagePricePer10GB`.
- JSON-Felder werden sorgfältig geparst (Fehler werden geloggt, Fallback leere Objekte).
- Nutzbar für Frontend-Kalkulatoren, die Preismodelle benötigen.

```json
{
  "success": true,
  "products": [
    {
      "id": "prod_vps_basic",
      "basePrice": 9.99,
      "ramPricePerGB": 1.5,
      "configuration": { "minRam": 2, "maxRam": 16 },
      "features": [...]
    }
  ]
}
```

---

## Produkt-Rabatte

### GET `/api/products/discounts`
- Optional `active=false` um alle Discounts zu sehen.
- Filtert standardmäßig nur aktive, gültige und nicht ausgeschöpfte Rabatte (`validFrom`, `validUntil`, `maxUses > usedCount`).

```json
{
  "success": true,
  "discounts": [
    {
      "id": "disc_123",
      "code": "WELCOME10",
      "type": "PERCENTAGE",
      "value": 10,
      "minAmount": 50,
      "maxUses": 100,
      "usedCount": 12
    }
  ]
}
```

### POST `/api/products/discounts`
- Rückgabe: HTTP `410 Gone` + Hinweis, stattdessen `PATCH /api/cart` mit `apply_discount` zu verwenden (Endpoint ist deprecated).

---

## Sicherheit & Hinweise

- Öffentliche Endpunkte geben keine sensiblen Preisdetails preis (`/api/products`).
- `withAdmin` schützt Mutationsrouten; Admin-Token erforderlich.
- JSON-Felder werden serverseitig geparst, Parsing-Errors werden geloggt.
- Discount-Liste filtert automatisch abgelaufene oder vollständig genutzte Codes.
- Kalkulator-Endpunkt liefert nur benötigte Preiskomponenten, keine Kund*innen-spezifischen Rabatte.

Für tatsächliche Preisberechnungen siehe `docs/api-pricing.md`. Rabatte validieren: `docs/api-discounts.md` bzw. Cart-API (`docs/api-cart.md`).


