## Überblick

Der Namespace `/api/admin/proxmox` bündelt sämtliche Verwaltungsaktionen rund um die Proxmox-Integration (Datacenter, Templates, CPU-Zuweisungen, Debug-Tools). Alle Routen sind über `withAdmin` geschützt. Die Endpunkte aktualisieren primär Proxmox-bezogene Settings (`SettingsService`) und triggern bei Bedarf einen Reload der `proxmoxService`-Konfiguration.

| Methode | Pfad | Kurzbeschreibung |
|---------|------|------------------|
| GET | `/api/admin/proxmox` | Lädt globale Proxmox-Konfiguration (Datacenter, Server-Zuweisungen, Statistik-Flag). |
| PUT | `/api/admin/proxmox` | Aktualisiert Datacenter-Liste inkl. API-Tokens. |
| POST | `/api/admin/proxmox/test-connection` | Testet Verbindung zu einem Datacenter, listet Nodes/CT-/VM-Templates. |
| POST | `/api/admin/proxmox/server-assignments` | Speichert Zuordnung CPU-Familie ↔ Node. |
| GET/POST/PUT | diverse Unterrouten (`templates`, `node-templates`, `cpu-family-templates`, …) | Verwalten Template-Metadaten, Node-spezifische Mappings und Medienbibliotheken. |
| POST | `/api/admin/proxmox/debug-permissions` | Prüft/zeigt benötigte Proxmox-Rechte, gibt Hinweise bei fehlenden Token-Scopes. |
| GET | `/api/admin/proxmox/debug-response` | Liefert zuletzt gespeicherte Debug-Daten (Caching/Fehleranalyse). |

Im Folgenden die wichtigsten Teilbereiche.

---

## Basis-Konfiguration (`/api/admin/proxmox`)

### GET
- Antwort:
  ```json
  {
    "datacenters": [{ "id": "fra1", "url": "https://...", "tokenId": "...", "tokenSecret": "...", "...": "..." }],
    "serverAssignments": { "pve-node-1": "intel-xeon", "...": "..." },
    "enableStatistics": true
  }
  ```

### PUT
- **Body**:
  ```json
  {
    "datacenters": [
      { "id": "fra1", "url": "https://proxmox.example.com", "tokenId": "user@pam!token", "tokenSecret": "xxx", "notes": "Hauptcluster" }
    ]
  }
  ```
- Validiert Pflichtfelder (`id`, `url`, `tokenId`/`apiToken`). Normalisiert `apiToken`/`apiSecret` → `tokenId`/`tokenSecret`.
- Speichert Konfiguration (`SettingsService.setProxmoxDatacenters`) und ruft `proxmoxService.reloadConfiguration()`.

---

## Verbindungstest (`/api/admin/proxmox/test-connection`)

- **Method**: POST
- **Body**: `{ "datacenterId": "fra1" }`
- Prüft Token, listet Nodes, deren Storages sowie verfügbare Templates (LXC/QEMU).
- Antwort:
  ```json
  {
    "success": true,
    "datacenterId": "fra1",
    "connectionTest": {
      "connection": true,
      "nodes": ["pve1", "pve2"],
      "templates": {
        "pve1": {
          "lxc": ["vztmpl/debian-12"],
          "vm": ["9000 (Ubuntu 22.04 Template)"],
          "storages": [{ "name": "local-lvm", "supportsVztmpl": true }]
        }
      },
      "errors": []
    }
  }
  ```
- Bei Fehlern: `success: false`, detailreiche `errors`, HTTP `500`.

---

## Server-Zuweisungen (`/api/admin/proxmox/server-assignments`)

- **Method**: POST
- **Body**:
  ```json
  { "serverAssignments": { "pve-node-1": "intel-xeon", "pve-node-2": "amd-epyc" } }
  ```
- Validiert Struktur, speichert via `SettingsService.setProxmoxServerAssignments`, triggert `proxmoxService.reloadConfiguration`.

---

## Templates & Bibliotheken

Der Namespace enthält mehrere spezialisierte Routen:

- `node-templates`: verwaltet Node → Template-Zuweisungen (welche LXC/QEMU-Templates für Kunden sichtbar sind).
- `cpu-family-templates`: mappt CPU-Familien zu bevorzugten Images.
- `templates/[datacenterId]`: ruft live die Templates eines Datacenters ab (inkl. Filter, Cache).
- `templates-new`: experimentelle/optimierte Template-Aggregation.
- `ct-template-images` / `template-display-names`: Pflegt Metadaten (Logos, Anzeigenamen) für Templates.
- `ct-image-library`: synchronisiert vorkonfigurierte Container-Images (z. B. von externem Storage).
- `user-templates`: verwaltet nutzerdefinierte Templates (Whitelists/Blacklists).

Alle Endpunkte speichern Einstellungen im Settings-Service oder im dedizierten Template-Repository und liefern JSON-Antworten mit Erfolg/Fehlerdetails.

---

## Debug-Tools

- `debug-permissions` (POST): testet Token-Rechte, listet benötigte API-Scopes (z. B. `/nodes/*/qemu`). Liefert Handlungsempfehlungen.
- `debug-response` (GET): gibt den letzten Proxmox-Debug-Output aus (z. B. nach fehlgeschlagenen Jobs), hilfreich für Support.
- `node-clone-template` (POST): klont Templates (z. B. zur Erstellung von Standard-LXC-Abbildern) und protokolliert Task-IDs.

---

## Sicherheit & Hinweise

- Alle Endpunkte erfordern Admin-Session. Rückgaben sind bewusst detailreich (`console.log`, Debug-Infos), sollten aber nur intern genutzt werden.
- Änderungen wirken sich direkt auf Provisionierung & Pricing aus (`/api/vps/config`, `pricingService`).
- Nach Config-Updates immer `proxmoxService.reloadConfiguration()` – bereits in den Routen integriert.
- Tokens sollten nur minimal notwendige Rechte besitzen; `debug-permissions` hilft bei Fehlkonfiguration.

