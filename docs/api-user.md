## Überblick

Der Namespace `/api/user` bündelt authentifizierte Endpunkte, mit denen Kund:innen eigene Ressourcen (Affiliate-Codes, IP-Adressen, IPv4-Zuweisungen) einsehen und teilweise verwalten können. Alle Routen verlangen eine gültige Session (`withAuth` oder `verifySession`/`getSession`).

| Pfad | Beschreibung |
|------|--------------|
| `/api/user/affiliate/codes` | Eigene Affiliate-Codes inkl. Statistiken. |
| `/api/user/ip` | (Legacy) Übersicht aktiver IPv4-Zuweisungen. |
| `/api/user/ipv4` | IPv4-Management (Anzeige + Reverse-DNS/Notizen). |
| `/api/user/ipv4/assignments` | Gefilterte IPv4-Zuweisungen (inkl. MAC/VXLAN). |
| `/api/user/ipv4/{assignmentId}` | Einzelzuweisung aktualisieren (Reverse DNS, Notizen). |
| `/api/user/ipv4/sdn-networks` & `/vxlan` | SDN-/VXLAN-Konfigurationen (nicht im Detail gezeigt). |

> Hinweis: Einige Unterrouten (z. B. `traffic`, `sdn-networks`, `vxlan`) bauen auf den selben Auth-/Prisma-Mustern auf. Dokumentation fokussiert sich auf die primären Routen.

---

## Affiliate-Codes

### GET `/api/user/affiliate/codes`
- Liefert alle Affiliate-Codes, die dem eingeloggten Nutzer gehören.
- Inklusive:
  - `earnings` (Einnahmen)
  - `codeUsages` mit Nutzerinformationen (E-Mail, Name)
  - `_count` (Nutzungen/Einnahmen)
- Sortiert nach `createdAt desc`.
- Response:
```json
{
  "success": true,
  "affiliateCodes": [
    {
      "id": "code_123",
      "code": "PROMO10",
      "earnings": [...],
      "_count": { "earnings": 3, "codeUsages": 5 },
      "...": "..."
    }
  ]
}
```

---

## IP / IPv4-Übersicht

### GET `/api/user/ip`
- Verwendet `verifySession`.
- Sucht aktive `iPv4Assignment`-Einträge (`isActive = true`) des Nutzers.
- Liefert Liste inkl. zugehöriger `ipv4Block` (Netzwerk, Datacenter) und `service`.
- Beispiel:
```json
{
  "assignments": [
    {
      "id": "assign_1",
      "ipAddress": "203.0.113.10",
      "reverseDNS": "server.example.com",
      "block": { "network": "203.0.113.0/24", "datacenter": "fra1" },
      "service": { "id": "svc_1", "name": "VPS 1", "type": "VPS" }
    }
  ]
}
```

---

## IPv4-Management (`/api/user/ipv4`)

### GET `/api/user/ipv4`
- Ähnlich `/api/user/ip`, angereichert um OVH-spezifische Felder (`region`, `router`).
- Nutzt `verifySession`.

### PUT `/api/user/ipv4/{assignmentId}`
- Aktualisiert Reverse DNS und/oder Notizen.
- Payload: `{ reverseDNS?: string, notes?: string }`
- Schritte:
  1. Prüft Zuweisung gehört Nutzer (`id + userId`).
  2. Optional: synchronisiert Reverse DNS mit OVH (`createOVHClient`, `setReverseDNS` / `deleteReverseDNS`).
  3. Aktualisiert DB (`reverseDNS`, `lastOvhSync`, `notes`).
- Response enthält aktualisierte Assignment-Details.
- Fehler: `401` (keine Session), `404` (Assignment nicht gefunden), `500`.

### GET `/api/user/ipv4/assignments`
- Nutzt `getSession`.
- Optionaler Query-Parameter `serviceId` filtert nach Service.
- Inklusive `macBindings`, aktive `vxlanConfigs`.

### Weitere Unterrouten
- `/api/user/ipv4/sdn-networks`, `/vxlan`, `/traffic` (nicht im Auszug) folgen ähnlicher Struktur: Session prüfen, `prisma`-Abfrage, Daten zurückgeben.

---

## Sicherheit & Hinweise

- **Authentifizierung**: Alle Routen verlangen gültige Session; Fehler `401/403`.
- **Besitzprüfung**: IPv4-Operationen überprüfen `userId`.
- **OVH-Integration**: Reverse DNS-Änderungen synchronisieren mit OVH; Fehler blockieren DB-Update nicht.
- **Eingabevalidierung**: Reverse DNS kann `null` sein (löschen), Notizen werden direkt übernommen.

Weitere Details zu Affiliate-Management: `docs/api-affiliate.md`. Für IPv4-Admin-Routen siehe `app/api/admin/...`.


