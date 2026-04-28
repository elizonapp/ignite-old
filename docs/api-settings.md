## Überblick

Die Settings-API stellt öffentlich verfügbare Konfigurationswerte bereit, u. a. für Frontend-Kalkulatoren. Derzeit gibt es einen Endpunkt:

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/settings/public` | Liefert öffentliche Systemeinstellungen (kategorisiert). |

---

## GET `/api/settings/public`

- **Query-Parameter** (optional):
  - `category`: z. B. `VPS Configuration`, `VPS Pricing`, `Product Configuration`, `System Configuration`.
- Zugelassene Kategorien sind in `publicCategories` definiert. Alle anderen → `403`.
- Standardverhalten:
  - Ohne `category` wird `SettingsService.getVPSLimits()` ausgeführt und als `{ vps: {...} }` zurückgegeben.
  - Mit erlaubter Kategorie (≠ `VPS Configuration`): `SettingsService.getSettingsByCategory(category)` liefert Key-Value-Paare. Sensible Keys (enthält `password`, `secret`, `key`, `token`, `auth`) werden herausgefiltert.

### Beispiel-Anfragen

```http
GET /api/settings/public
```

```http
GET /api/settings/public?category=Product%20Configuration
```

### Beispiel-Antwort (ohne Kategorie)

```json
{
  "vps": {
    "minRam": 2,
    "maxRam": 128,
    "minCpu": 1,
    "maxCpu": 32,
    "minStorage": 10,
    "maxStorage": 5000
  }
}
```

### Beispiel-Antwort (mit Kategorie)

```json
{
  "maxDiscountPercent": 25,
  "maxDedicatedServersPerAccount": 5
}
```

---

## Sicherheit & Hinweise

- Endpoint ist öffentlich (`withAuth` wird nicht verwendet).
- Kategorien sind stark eingeschränkt, um sensible Konfigurationen zu schützen.
- Key-Filter schützt vor versehentlichem Ausliefern von Secrets/Passwörtern.
- `SettingsService` kapselt den Zugriff auf `settings`-Tabelle oder konfigurationsbasierte Daten.

Nützlich für vordefinierte Limits im Frontend (z. B. Mindest-/Max-Werte für VPS-Kalkulatoren).


