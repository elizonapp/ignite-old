## Überblick

Die Datacenter-API stellt Informationen über verfügbare Proxmox-Standorte bereit. Sie wird im Frontend genutzt, um Nutzer über verfügbare Regionen zu informieren und Ping-Tests durchzuführen. Sensible Daten (z. B. API-Tokens) werden gefiltert, bevor sie an Clients gehen.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/datacenters` | Listet alle Rechenzentren mit Standort-Infos. |
| GET | `/api/datacenters/ping` | Liefert Ping-Endpunkte; optional nur für ein spezielles Datacenter. |

---

## `GET /api/datacenters`

- Ruft `proxmoxService.getDatacenters()` auf.
- Response enthält `id`, `location`, `url` (ohne Port).
- Port wird aus Sicherheitsgründen entfernt (`url.replace(/:\d+$/, '')`).

### Beispiel-Request

```json
{
  "method": "GET",
  "url": "/api/datacenters",
  "headers": {
    "Accept": "application/json"
  }
}
```

### Beispiel-Antwort

```json
{
  "datacenters": [
    {
      "id": "dc1",
      "location": "Frankfurt, DE",
      "url": "https://proxmox.example.com"
    },
    {
      "id": "dc2",
      "location": "Amsterdam, NL",
      "url": "https://proxmox-nl.example.com"
    }
  ]
}
```

---

## `GET /api/datacenters/ping`

- Query-Parameter:
  - `datacenter`: Optional, liefert Ping-Infos für ein spezifisches Datacenter.
- Ohne Parameter: Liste aller Datacenter mit `pingIp`.
- Mit Parameter:
  - Prüft via `proxmoxService.getDatacenter(id)`.
  - Antwort enthält `datacenterId`, `location`, `pingIp`.
  - Bei unbekannter ID → `404`.

### Beispiel-Requests

```json
{
  "method": "GET",
  "url": "/api/datacenters/ping",
  "headers": {
    "Accept": "application/json"
  }
}
```

```json
{
  "method": "GET",
  "url": "/api/datacenters/ping?datacenter=dc1",
  "headers": {
    "Accept": "application/json"
  }
}
```

### Beispiel-Antwort (ein Datacenter)

```json
{
  "datacenterId": "dc1",
  "pingIp": "203.0.113.10",
  "location": "Frankfurt, DE"
}
```

---

## Sicherheit & Fehlerbehandlung

- Keine Authentifizierung erforderlich; Daten sind öffentlich.
- `500` bei unerwarteten Fehlern (`console.error` Logging).
- Ping-Infos dienen nur zur Anzeige; echte Ping-Checks erfolgen clientseitig.

---

## Interne Abhängigkeiten

- `@/lib/proxmox` (`proxmoxService`):
  - `getDatacenters()`: Liefert Datacenter-Definitionen mit `id`, `location`, `url`, `pingIp`.
  - `getDatacenter(id)`: Einzelne Datacenter-Suche.
- Konfiguration erfolgt vermutlich in Server-Settings (z. B. `.env` oder Prisma `setting` Tab).


