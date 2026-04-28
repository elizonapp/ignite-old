## Überblick

Der Endpoint `/api/admin/pricing` verwaltet VPS-Produktdefinitionen (CPU-Familien, Basispreise, variable Aufpreise). Alle Methoden sind via `withAdmin` geschützt. Ein Aufruf kann automatisch Standardprodukte erzeugen, falls noch keine Datensätze vorhanden sind.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/pricing` | Liefert VPS-Produkte + Pricing-Pläne, legt ggf. Defaults an. |
| POST | `/api/admin/pricing` | Erstellt neues VPS-Produkt für eine CPU-Familie. |
| PUT | `/api/admin/pricing` | Aktualisiert bestehendes VPS-Produkt. |
| DELETE | `/api/admin/pricing` | Deaktiviert Produkt (Status `INACTIVE`). |

---

## GET `/api/admin/pricing`

- Lädt aktive VPS-Produkte (`prisma.product`) mit Preisparametern (`basePrice`, `ramPricePerGB`, `cpuPricePerVCore`, `storagePricePer10GB`).
- Falls keine Produkte existieren:
  - Liest Standard-Limits aus `SettingsService.getVPSLimits()`.
  - Erstellt 3 Default-Produkte (Intel Xeon, Intel Xeon Gold, AMD EPYC) mit vordefinierten Multiplikatoren und Features.
- Antwort enthält:
  - `products`: Rohdaten (inkl. JSON-Strings `configuration`, `features`).
  - `pricingPlans`: vereinfachte Struktur (`cpuFamily`, `name`, Preise, `isActive`).

Beispiel:
```json
{
  "products": [
    { "id": "prod_1", "cpuFamily": "intel-xeon", "basePrice": 3.8, "...": "..." }
  ],
  "pricingPlans": [
    { "cpuFamily": "intel-xeon", "name": "Intel Xeon VPS", "ramPricePerGB": 0.35, "isActive": true }
  ]
}
```

---

## POST `/api/admin/pricing`

- **Body**:
  ```json
  {
    "cpuFamily": "intel-xeon-plat",
    "name": "Intel Xeon Platinum VPS",
    "description": "High-end nodes",
    "basePrice": 5.5,
    "ramPricePerGB": 0.5,
    "cpuPricePerVCore": 0.6,
    "storagePricePer10GB": 0.25,
    "isActive": true
  }
  ```
- Erfordert `cpuFamily`, `name`; verhindert Duplikate (gleiche `cpuFamily` + `type: VPS`).
- Legt Produkt mit Standard-Konfiguration (RAM/CPU/Storage-Limits) und Features an.
- Antwort: `201 Created` + neues Produktobjekt.

---

## PUT `/api/admin/pricing`

- **Body** (alle Felder optional außer `cpuFamily`):
  ```json
  {
    "cpuFamily": "intel-xeon",
    "name": "Intel Xeon VPS (2025)",
    "basePrice": 4.0,
    "ramPricePerGB": 0.4,
    "configuration": {
      "minRam": 1,
      "maxRam": 64,
      "virtualization": ["KVM"]
    },
    "isActive": false
  }
  ```
- Sucht Produkt per `cpuFamily` & `type: VPS`; gibt `404`, wenn nicht gefunden.
- Führt Merge der bestehenden `configuration` mit übergebenen Werten (JSON zusammengeführt).
- Aktualisiert Preise, Namen, Beschreibung, Status (`ACTIVE/INACTIVE`).
- Rückgabe: aktualisiertes Produkt.

---

## DELETE `/api/admin/pricing`

- Query-Parameter `cpuFamily` Pflicht.
- Setzt Produktstatus auf `INACTIVE` (Soft-Delete); Datensatz bleibt erhalten.
- Fehler:
  - `400` ohne `cpuFamily`.
  - `404` wenn Produkt nicht existiert.

---

## Hinweise

- IPv4-Aufpreise werden inzwischen über Settings (`/api/vps/config` & `SettingsService`) verwaltet, nicht mehr direkt im Produkt.
- Änderungen wirken sich auf Preisberechnung (`pricingService`, `/api/vps/validate`, `/api/pricing/*`) aus.
- Default-Produkte stellen sicher, dass Admin-UI initial Daten erhält; bei Livebetrieb sollten Werte angepasst werden.


