## Überblick

Der Admin-Endpunkt `/api/admin/products` verwaltet Produktdatensätze (alle Typen, nicht nur VPS). Alle Methoden sind via `withAdmin` abgesichert – nur Nutzer*innen mit Rolle `ADMIN` erhalten Zugriff.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/products` | Listet alle Produkte mit voll geparsten JSON-Feldern. |
| POST | `/api/admin/products` | Legt ein neues Produkt an. |
| PUT | `/api/admin/products` | Aktualisiert ein bestehendes Produkt. |

---

## GET `/api/admin/products`

- Ruft `prisma.product.findMany()` (absteigend nach `createdAt`) auf.
- Transformiert `features` & `configuration` von JSON-Strings zu Objekten/Arrays.
- Typische Antwort:
```json
{
  "products": [
    {
      "id": "prod_123",
      "name": "Intel Xeon VPS",
      "type": "VPS",
      "category": "vps",
      "basePrice": 4.5,
      "status": "ACTIVE",
      "configuration": { "minRam": 2, "maxRam": 64, "...": "..." },
      "features": ["Intel Xeon", "NVMe Storage"],
      "createdAt": "2024-01-15T12:00:00.000Z",
      "updatedAt": "2024-01-15T12:00:00.000Z"
    }
  ]
}
```

---

## POST `/api/admin/products`

- **Body** (Minimalbeispiel):
```json
{
  "name": "Dedicated Server Pro",
  "type": "DEDICATED",
  "category": "dedicated",
  "description": "Intel Xeon Gold, 64 GB RAM",
  "basePrice": 199.9,
  "configuration": {
    "cpu": "Xeon Gold",
    "ram": 64,
    "storage": ["2x NVMe 1 TB"]
  },
  "features": ["Remote Hands", "24/7 Support"]
}
```
- Validiert Pflichtfelder `name`, `type`, `basePrice`.
- Ruft `SettingsService.getProductDefaults()` auf (z. B. Default-Status).  
  Standard-Status (`productDefaults.defaultStatus` oder `ACTIVE`) wird gesetzt.
- Speichert `configuration`/`features` als JSON-Strings; Response liefert bereits geparste Werte.
- Antwort:
```json
{
  "message": "Product created successfully",
  "product": {
    "id": "prod_new",
    "name": "Dedicated Server Pro",
    "status": "ACTIVE",
    "configuration": { "...": "..." },
    "features": ["Remote Hands", "24/7 Support"]
  }
}
```

---

## PUT `/api/admin/products`

- **Body** (nur zu ändernde Felder, `id` Pflicht):
```json
{
  "id": "prod_123",
  "name": "Intel Xeon VPS (2025)",
  "basePrice": 4.99,
  "configuration": { "minRam": 2, "maxRam": 96 },
  "features": ["Intel Xeon", "NVMe Storage", "IPv6 inklusive"],
  "status": "INACTIVE"
}
```
- Baut `updateData` dynamisch; nur übergebene Felder werden gesetzt.
- Serialisiert `configuration`/`features` zurück zu Strings.
- Antwort enthält aktualisierte & geparste Werte:
```json
{
  "message": "Product updated successfully",
  "product": {
    "id": "prod_123",
    "name": "Intel Xeon VPS (2025)",
    "status": "INACTIVE",
    "configuration": { "minRam": 2, "maxRam": 96 },
    "features": ["Intel Xeon", "NVMe Storage", "IPv6 inklusive"]
  }
}
```

---

## Sicherheit & Hinweise

- Alle Routen nutzen `withAdmin`; fehlende Berechtigung → `403`.
- `configuration` / `features` werden stets geparst zurückgegeben – Frontend muss nicht selbst `JSON.parse` aufrufen.
- Beim POST werden Defaults (Kategorie `General`, leere Beschreibung/Features) gesetzt, sofern nicht geliefert.
- Beim PUT können beliebige Felder aktualisiert werden; Prüfung auf gültige Status-Strings erfolgt nicht serverseitig – Konsument*innen sollten erlaubte Werte sicherstellen.

