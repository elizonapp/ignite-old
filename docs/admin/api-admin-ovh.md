## Überblick

Der Endpoint `/api/admin/ovh` bündelt alle internen OVH-Integrationsaktionen (lesen, MAC verwalten, Reverse-DNS setzen). Alle Aufrufe setzen gültige OVH-Credentials (`OVH_APPLICATION_KEY`, `OVH_APPLICATION_SECRET`, `OVH_CONSUMER_KEY`) voraus; viele Antworten liefern `debugInfo`, um fehlende Berechtigungen sichtbar zu machen. Zugriff ausschließlich für Admins (in UI abgesichert; Route selbst prüft Session kontextuell).

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/ovh` | Vielzweck-Endpunkt (Status-Checks, Caching, MAC-Status, Serverliste, Task-Status). |
| POST | `/api/admin/ovh` | Erstellt virtuelle MAC-Adressen für einen IPv4-Block. |
| DELETE | `/api/admin/ovh` | Löscht virtuelle MAC-Adresse (optional IP-spezifisch). |
| PUT | `/api/admin/ovh` | Setzt/Löscht Reverse DNS (PTR) für IP oder Block. |

Alle Antworten enthalten `success` und optional `debugInfo`.

---

## GET `/api/admin/ovh`

### Query-Parameter (optional)
- `createCredential=true`  
  Erstellt Consumer Key (falls `OVH_APPLICATION_KEY/SECRET` gesetzt) und liefert `validationUrl`, `consumerKey`.
- `listServers=true`  
  Listet dedizierte Server (`/dedicated/server`) mit Basisinformationen. Validiert Credentials (gibt bei Fehler neue Credential-Anleitung).
- `action=checkMacStatus&macAddress=…` (+ optional `serviceName`)  
  Prüft, ob virtuelle MAC existiert und welche IPs daran hängen.
- `taskId=…` (+ optional `serviceName`)  
  Fragt Status eines asynchronen OVH-Tasks ab (`isCompleted`, `isFailed`, etc.).
- `forceRefresh=true`  
  Ignoriert Cache, holt live Daten.
- `serviceName=…`  
  OVH-Server (fallback `OVH_SERVER_NAME` oder `ns3203206.ip-141-95-33.eu`).

### Standardantwort (ohne Spezial-Flags)
- Liefert Verbindungs-/Server-/IP-Block-/Virtual-MAC-Checks in `tests`.
- Nutzt `OVHCacheService` (DB-first); bei Cache-Hit `fromCache: true`.
- Schlägt Verbindung fehl, wird automatisch versucht, neuen Consumer Key zu generieren (Infos in `credentialInfo`).

### Beispiel (Cache-Hit)
```json
{
  "success": true,
  "fromCache": true,
  "tests": {
    "connection": { "status": "success", "data": { "firstname": "Max", "email": "admin@example.com" } },
    "server": { "status": "success", "serviceName": "ns320..." },
    "ipBlocks": { "count": 3, "blocks": [ { "blockNetwork": "5.175.214.0/24", "...": "..." } ] },
    "virtualMacs": { "count": 2, "macs": ["AA:BB:CC:DD:EE:FF"], "details": [...] }
  }
}
```

Fehlerfälle liefern `success: false` plus `message`/`credentialInfo`.

---

## POST `/api/admin/ovh`

### Zweck
Erzeugt virtuelle MACs für jeden nutzbaren IPv4 aus einem Block (IPv6 nicht unterstützt). Arbeitet sequenziell und aktualisiert Cache/DB.

### Request-Body
```json
{
  "blockNetwork": "5.175.214.0/29",
  "serviceName": "ns3203206.ip-141-95-33.eu"
}
```
- `blockNetwork` Pflicht (CIDR, nur IPv4).  
- `serviceName` optional (Fallback `OVH_SERVER_NAME`).

### Ablauf
1. Prüft Credentials per `/me`.
2. Berechnet IPs aus Block (`.0` & Broadcast > /24 werden übersprungen).
3. Ruft `client.createVirtualMac` pro IP auf.  
   - Task-IDs werden zwischengespeichert; bei Bedarf später via GET `taskId` prüfbar.
4. Aktualisiert `OVHCacheService.updateAssignmentAfterAction`.

### Antwort
```json
{
  "success": true,
  "results": [
    { "ip": "5.175.214.1", "macAddress": "XX:XX:..." },
    { "ip": "5.175.214.2", "taskId": 123456 }
  ],
  "debugInfo": { "connectionStatus": { "success": true, "user": {...} } }
}
```
Fehler (z. B. fehlendes Recht) enthalten `debugInfo.error` und ggf. neuen Consumer Key.

---

## DELETE `/api/admin/ovh`

### Query-Parameter
- `macAddress` (Pflicht) – darf codiert sein, wird intern bereinigt.
- `ipAddress` (optional) – löscht spezifische IP aus MAC; ohne Parameter entfernt komplette MAC.
- `serviceName` (optional, Fallback `OVH_SERVER_NAME`).

### Verhalten
- Ruft `/dedicated/server/{service}/virtualMac/{mac}/virtualAddress/{ip}` auf.
- Aktualisiert Cache (`OVHCacheService.updateAssignmentAfterAction`).
- Bei `405` (fehlende Berechtigung) generiert automatisch neuen Consumer Key und liefert Validierungs-Link + Hinweis auf erforderliche Access Rule `DELETE /dedicated/server/*/virtualMac/*`.

### Erfolg
```json
{ "success": true, "message": "MAC-Adresse 00:11:22:33:44:55 wurde erfolgreich gelöscht" }
```

---

## PUT `/api/admin/ovh`

### Zweck
Setzt oder löscht Reverse-DNS (PTR) für IPv4-/IPv6-Adressen oder ganze Blöcke.

### Request-Body
```json
{
  "action": "set",               // oder "delete"
  "ipAddress": "5.175.214.0/29", // Block oder einzelne IP
  "reverse": "srv.example.com",  // Pflicht bei action=set
  "ipReverse": "5.175.214.2",    // Pflicht bei Blöcken, IPv6
  "serviceName": "ns320...",
  "notes": "... (optional)"
}
```
- `ipAddress` Pflicht.  
- Bei `action=set`:
  - IPv4: `reverse` muss enden mit `.`, wird automatisch ergänzt.
  - IPv6 oder Block: `ipReverse` erforderlich (konkrete IP).
- Bei `action=delete`: `reverse` optional; räumt DB-Cache auf.

### Antwort
```json
{
  "success": true,
  "message": "Reverse DNS für 5.175.214.2 wurde erfolgreich gesetzt",
  "debugInfo": { ... }
}
```

Fehler enthalten `debugInfo.error` sowie Statuscode. Cache wird entsprechend aktualisiert (`RDNS_SET`, `RDNS_DELETE`).

---

## Hinweise & Sicherheit
- Umgehende Credential-Erstellung über `createCredential`-Flag (liefert Consumer Key & Validation URL).
- `OVHCacheService` minimiert API-Last; `forceRefresh=true` zwingt Live-Daten.
- Fehlende Rechte → ausführliche Anleitung + optional auto-generierter Key.
- Aktionen schreiben in Serverlogs (`console.log`) und liefern debugbare Strukturen (nur im Admin-Bereich verfügbar).


