## Überblick

Der Namespace `/api/admin/ipv4` bietet diverse Verwaltungsfunktionen für IPv4-Blöcke, Zuweisungen, MAC-Bindings, VXLAN, Reservierungen etc. Diese Dokumentation konzentriert sich auf die Assignment-Routen; weitere Unterpfade (Blocks, MAC, OVH, Proxmox) folgen ähnlichen Mustern: Authentifizierung (`getSession`/`withAdmin`), Prisma-Abfragen, Validierung via `zod`. Sämtliche Endpunkte erfordern Admin-Rechte (`user.role === 'ADMIN'`).

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/ipv4/assignments` | Listet IPv4-Zuweisungen mit Filtern. |
| POST | `/api/admin/ipv4/assignments` | Erstellt neue IPv4-Zuweisung. |
| GET | `/api/admin/ipv4/assignments/{id}` | Details zu einer spezifischen Zuweisung. |
| PUT | `/api/admin/ipv4/assignments/{id}` | Aktualisiert Zuordnung (Service/User/MAC/Notizen). |
| DELETE | `/api/admin/ipv4/assignments/{id}` | Markiert Zuweisung als freigegeben (`isActive=false`). |

Weitere Unterrouten:
- `blocks`, `reservations`, `mac-bindings`, `ovh-mac`, `ovh-sync`, `proxmox/*`, `vxlan/*`, `traffic/*`: administration von IP-Pools, Reservierungen, Proxmox-SDN, OVH-Sync etc.

---

## GET `/api/admin/ipv4/assignments`

- **Query-Parameter**:
  - `blockId`, `serviceId`, `userId` (Filter nach Block/Service/User).
  - `isActive` (`true`/`false`).
- Antwort enthält:
  - Zuweisung mit Block-/Service-/User-Infos sowie `macBindings`, `vxlanConfigs`.
- Beispiel:
```json
{
  "assignments": [
    {
      "id": "assign_123",
      "ipAddress": "203.0.113.10",
      "isActive": true,
      "ipv4Block": { "name": "Block FRA1", "network": "203.0.113.0/24" },
      "service": { "id": "svc_1", "name": "VPS #1", "status": "ACTIVE" },
      "user": { "email": "kunde@example.com" },
      "macBindings": [...],
      "vxlanConfigs": [...]
    }
  ]
}
```

---

## POST `/api/admin/ipv4/assignments`

- Validiert Body via `zod`:
  ```json
  {
    "ipv4BlockId": "block_1",
    "serviceId": "svc_1",
    "userId": "user_1",
    "ipAddress": "203.0.113.10",
    "subnetMask": "255.255.255.0",
    "gateway": "203.0.113.1",
    "macAddress": "00:11:22:33:44:55",
    "notes": "Testzuweisung"
  }
  ```
- Checkt:
  - IP aktuell nicht aktiv zugewiesen.
  - Zielblock existiert und ist aktiv.
- Erstellt Eintrag (`iPv4Assignment.create`) inkl. Rückgabe von Block/Service/User-Infos.
- Fehler: `400` bei Validierungsproblemen oder doppelter IP; `401/403` bei fehlenden Rechten; `500` bei Serverfehlern.

---

## GET `/api/admin/ipv4/assignments/{id}`

- Ruft spezifische Zuweisung inkl.:
  - `ipv4Block`
  - `service`
  - `user`
  - `macBindings`
  - `vxlanConfigs` (inkl. deren Benutzerinfos)
- 404, falls Zuweisung nicht existiert.

---

## PUT `/api/admin/ipv4/assignments/{id}`

- Body (optional Felder, via `zod`):
  ```json
  {
    "serviceId": "svc_2",
    "userId": "user_2",
    "macAddress": "AA:BB:CC:DD:EE:FF",
    "notes": "Umzug auf neuen Service",
    "isActive": true
  }
  ```
- Aktualisiert Zuweisung (Service/User-Wechsel, MAC, Notizen, Aktiv-Flag).
- Gibt aktualisierten Datensatz zurück (inkl. Block/Service/User).

---

## DELETE `/api/admin/ipv4/assignments/{id}`

- Soft-Delete: setzt `isActive=false`, `releasedAt=now`.
- Hilfreich für Historie, ohne Datensatz physisch zu löschen.
- Antwort: `{ message: 'Assignment released successfully', assignment: { ... } }`.

---

## Hinweise zu weiteren Unterpfaden

- `blocks`: Verwaltung von IPv4-Blöcken (Anlegen/Aktivieren/Netzwerk-Konfig).
- `reservations`: Reservierung einzelner IPs für spätere Zuweisung.
- `mac-bindings`: MAC-Zuweisungen für dedizierte Hardware.
- `ovh-*`: Sync mit OVH (MAC, Reverse DNS).
- `proxmox/*`: SDN-/VXLAN-/Traffic-Integration mit Proxmox.
- `traffic/*`: Abrechnung/Erfassung von IP-Traffic.

Diese Endpunkte verwenden ähnliche Muster (Admin-Auth, `zod`-Validierung, Prisma). Detaillierte Analyse empfiehlt Blick in jeweilige Dateien.


