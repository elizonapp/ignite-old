## Überblick

Der Namespace `/api/vps` liefert Konfigurationsdaten und Validierung für VPS-Angebote. Beide Endpunkte sind öffentlich konsumierbar (keine Authentifizierung), jedoch mit Rate-Limits und umfangreicher Validierung abgesichert.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/vps/config` | Liefert Produkt-/Template-/IPv4-Infos für den VPS-Konfigurator. |
| POST | `/api/vps/validate` | Validiert VPS-Konfiguration und berechnet Preis (Server-seitig). |

---

## GET `/api/vps/config`

- Optionaler Query-Parameter `includeInactive=true`, um inaktive Produkte zu sehen (Standard: nur `ACTIVE`).
- Aggregiert Daten aus mehreren Quellen (`prisma.product`, `settings`):
  - VPS-Produkte inkl. Preisen (`basePrice`, `ramPricePerGB`, `cpuPricePerVCore`, `storagePricePer10GB`) und Limits (min/max RAM/CPU/Storage).
  - Datacenter-Infos aus `settings` (`proxmox.datacenters`).
  - CPU-Familien → zugehörige Templates (Proxmox-Konfiguration, `proxmox.server_assignments`, `proxmox.cpu_family_templates`).
  - Template-Bilder/Display-Namen (falls konfiguriert), sonst Fallback-Logos.
  - Dynamische IPv4-Preisoptionen oder Default-Array (max. 5 IPs; erster IP kostenfrei).
  - `virtualizationOptions`: `LXC`, `KVM`.
- Warnungen werden geloggt, falls Templates oder Bilder fehlen (beeinflusst Response nicht).
- Antwort (gekürzt):
```json
{
  "success": true,
  "data": {
    "cpuFamilies": [
      {
        "id": "prod_vps_amd",
        "name": "VPS AMD EPYC",
        "basePrice": 9.99,
        "minRam": 2,
        "maxRam": 64,
        "templates": [
          { "id": "ubuntu-22-04", "name": "Ubuntu 22.04", "logo": "/ubuntu_logo.svg" }
        ],
        "logo": "/amd_epyc_logo.svg"
      }
    ],
    "datacenters": [
      { "id": "dc1", "location": "Frankfurt", "pingIp": "203.0.113.10" }
    ],
    "ipv4Options": [
      { "id": 1, "name": "1x IPv4 + 1TB", "price": 0, "setupFee": 0, "trafficIncluded": 1 }
    ],
    "virtualizationOptions": [
      { "value": "LXC", "label": "Linux Container" },
      { "value": "KVM", "label": "KVM" }
    ]
  }
}
```
- Cache-Header: `public, max-age=300` (5 Minuten).

---

## POST `/api/vps/validate`

- Rate-Limit: 500 Requests/Minute pro IP (`createRateLimit`); bei Überschreitung `429` + RateLimit-Header.
- **Body**:
  ```json
  {
    "configuration": {
      "cpuFamily": "amd-epyc",
      "ram": 8,
      "cpu": 4,
      "storage": 120,
      "virtualization": "KVM",
      "ipv4Count": 2,
      "template": "ubuntu-22.04",
      "datacenter": "dc1"
    }
  }
  ```
- Validiert Pflichtfelder (`cpuFamily`, `ram`, `cpu`, `storage`), Datentypen, Mindest-/Höchstwerte (RAM ≥ 1, Storage ≥ 10, etc.), sowie optionale Felder (`virtualization` ∈ {LXC,KVM}; `ipv4Count` ≥ 1).
- Berechnet Preis serverseitig mit `pricingService.calculateVPSPricing(configuration)`; Fehler → `400`.
- Antwort:
```json
{
  "success": true,
  "configuration": {
    "cpuFamily": "amd-epyc",
    "ram": 8,
    "cpu": 4,
    "storage": 120,
    "virtualization": "KVM",
    "ipv4Count": 2,
    "template": "ubuntu-22.04",
    "datacenter": "dc1"
  },
  "pricing": {
    "monthlyPrice": 24.99,
    "breakdown": { ... }
  }
}
```
- Antwort enthält RateLimit-Header (`X-RateLimit-*`).

---

## Sicherheit & Hinweise

- Keine Authentifizierung, aber strenge Validierung und Rate-Limits verhindern Missbrauch.
- Sämtliche Preise werden serverseitig gerechnet (Client kann keine Preise manipulieren).
- Templates/Datacenter-Daten stammen aus Settings – Fehlkonfigurationen führen zu Warnungen, nicht zu Abstürzen.
- Nutzt `pricingService` – siehe auch `docs/api-pricing.md`.


