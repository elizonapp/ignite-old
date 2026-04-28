## Überblick

Die Konfigurations-API stellt dynamische Options- und Einstellungswerte bereit, die im Frontend (z. B. Produktkonfigurator, Bestellstrecke) benötigt werden. Es gibt zwei Hauptendpunkte:

- `GET /api/config`: Aggregiert aktuelle Settings sowie dynamische Informationen (`getDynamicConfig()`).
- `GET /api/config/options`: Liefert spezialisierte Konfigurationsoptionen für VPS/Dedicated-Konfiguratoren, inklusive IPv4-Optionen, Proxmox-Templates und Internetgeschwindigkeiten.

---

## Endpoint-Katalog

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/config` | Liefert dynamische Konfiguration (Settings, Limits, Feature-Flags). |
| GET | `/api/config/options` | Liefert Optionssets für Produktkonfiguratoren. Unterstützt Filter per Query-Param. |

---

## `GET /api/config`

- Ruft `getDynamicConfig()` aus `lib/config-options` auf. Dieses sammelt:
  - Preis-/Feature-Flags aus Prisma `settings`.
  - Statische Defaults aus `CONFIG_OPTIONS`.
  - ggf. dynamische Informationen wie verfügbare IPv4-Kontingente.
- Respondet direkt als JSON (kein `success`-Wrapper).
- Fehler werden geloggt (`console.error`) und mit HTTP 500 beantwortet.

### Beispiel-Request

```json
{
  "method": "GET",
  "url": "/api/config",
  "headers": {
    "Accept": "application/json"
  }
}
```

### Beispiel-Antwort (gekürzt)

```json
{
  "billing": {
    "depositMin": 5,
    "depositMax": 250
  },
  "vps": {
    "minRam": 2,
    "maxRam": 64
  },
  "dedicated": { /* ... */ }
}
```

---

## `GET /api/config/options`

### Query-Parameter
- `type`: `VPS`, `DEDICATED` oder `ALL` (Default). Steuert Umfang der Antwort.
- `cpuFamily`: Filtert VPS-Templates, sodass nur kompatible Nodes/Templates geliefert werden.
- `productId`: Für Dedicated-Produkte – begrenzt IPv4-Optionen anhand Produktkonfiguration (`maxIPs`).

### Antwortstruktur
- **ALL**:
  - `options`: Kombination aus `CONFIG_OPTIONS` + realen Proxmox-Templates (`vpsTemplates`).
- **VPS**:
  - `ipv4Options`: Preismodelle für zusätzliche IPv4 (berechnet via `generateIPv4Options('VPS')`).
  - `templates`: Reale Templates (oder Fallback).
- **DEDICATED**:
  - `internetSpeeds`: Aus statischer Liste (`CONFIG_OPTIONS.internetSpeeds`).
  - `ipv4Options`: Dedizierte IPv4-Pakete (inkl. Setup-Fees und Traffic).
  - `systems`: Vorbereitete OS-/Installationsoptionen.

Antwort wird mit `success: true` und `options`-Payload zurückgegeben; `Cache-Control`-Header (`public, max-age=60, s-maxage=60`) erlaubt kurzes Caching.

### Beispiel-Requests

```json
{
  "method": "GET",
  "url": "/api/config/options?type=VPS&cpuFamily=EPYC",
  "headers": {
    "Accept": "application/json"
  }
}
```

```json
{
  "method": "GET",
  "url": "/api/config/options?type=DEDICATED&productId=prod_dedicated_01",
  "headers": {
    "Accept": "application/json"
  }
}
```

### Beispiel-Antwort (VPS, gekürzt)

```json
{
  "success": true,
  "options": {
    "ipv4Options": [
      { "id": 1, "name": "1x IPv4 + 1TB", "price": 0, "setupFee": 0 },
      { "id": 2, "name": "2x IPv4 + 2TB", "price": 3.5, "setupFee": 2 }
    ],
    "templates": [
      { "id": "dc1_node1_ubuntu_22_04", "name": "Ubuntu 22.04", "logo": "/ubuntu_logo.svg" }
    ]
  }
}
```

---

## Interne Implementierung

- `CONFIG_OPTIONS` (`lib/config-options`): Statische Defaults (Internetgeschwindigkeiten, IPv4-Preise, Systems).
- `generateIPv4Options`:
  - Holt Preise aus `settings` (z. B. `ipv4_price_per_ip`, `traffic_price_per_tb`).
  - Berücksichtigt Produktkonfiguration für Dedicated (`maxIPs`).
  - Berechnet monatliche Kosten + Setup-Fee pro zusätzlicher IP.
- `fetchRealProxmoxTemplates`:
  - Liest JSON-Settings (`proxmox.user_templates`, `proxmox.server_assignments`, `proxmox.ct_template_images`).
  - Filtert Templates nach CPU-Familie.
  - Liefert Logos (Fallbacks via `getDefaultTemplateLogo`).

---

## Fehlerfälle

- `400`: Ungültiger `type`-Parameter.
- `500`: Fehler beim Laden der Optionen (z. B. Parsing, Datenbank).
- Bei leeren Settings werden Fallbacks oder leere Arrays zurückgegeben; Logging hilft bei Diagnose.

---

## Weiterführende Ressourcen

- `docs/api-products.md` / `docs/api-pricing.md` (falls vorhanden) – Ergänzende Informationen zur Preisberechnung.
- `@/lib/config-options` – Implementierung von `getDynamicConfig`, `CONFIG_OPTIONS`.
- Frontend-Verbraucher: Produktkonfigurator, Checkout-Widgets.


