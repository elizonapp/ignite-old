## Überblick

Der Endpoint `/api/admin/statistics` liefert Kennzahlen zur Plattform (Nutzer, Services, Umsatz, Tickets) sowie optional Proxmox-Ressourcendaten. Zugriff nur für Admins (via `withAdmin`).

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/statistics` | Aggregierte Plattform-KPIs + optionale Proxmox-Auslastung. |

---

## GET `/api/admin/statistics`

- Ablauf:
  1. Prüft Datenbankzugriff (`SELECT 1`). Bei Fehler → Mock-Datensatz (alle Werte 0/null).
  2. Parallel (`Promise.all`) werden u. a. gezählt:
     - `totalUsers`
     - `activeServices` (`status: ACTIVE`)
     - `totalProducts`
     - `transactions` (PAYMENT, COMPLETED, seit Monatsbeginn → `monthlyRevenue`)
     - `pendingTickets` (`status: OPEN`)
     - `pendingInvoices` (`UNPAID` oder `OVERDUE`)
  3. Berechnet Kennzahlen:
     - `monthlyRevenue` (Summe `transactions.amount`)
     - `recentTransactions` (Top 10)
     - Dummy-Werte (`systemHealth: 98.5`, `userGrowth`)
  4. Proxmox-Stats (optional):
     - Liest `SettingsService.getProxmoxConfig()`.
     - Wenn `enableStatistics: true`, ruft `getProxmoxStatistics()` auf:
       - Schleife über Datacenter → Nodes (`/cluster/status`, `/nodes`, `/nodes/{node}/status`).
       - Aggregiert CPU-Kerne, RAM (GB), Storage (GB), Uptime, Online-Nodes.
       - `resources` (total/used), `performance` (avgUptime, Response/Resolution Zeit), `datacenters`, `onlineNodes`.
     - Bei Fehlern: Log WARN, `proxmox` bleibt `null`.

### Beispielantwort
```json
{
  "statistics": {
    "totalUsers": 120,
    "activeServices": 85,
    "totalProducts": 42,
    "monthlyRevenue": 1589.5,
    "pendingTickets": 4,
    "pendingInvoices": 6,
    "systemHealth": 98.5,
    "recentTransactions": [{ "amount": 49.99 }, "..."],
    "userGrowth": { "thisMonth": 120, "lastMonth": 105 },
    "proxmox": {
      "resources": {
        "totalCPUCores": 128,
        "usedCPUCores": 73,
        "totalRAM": 512,
        "usedRAM": 244,
        "totalStorage": 12000,
        "usedStorage": 3500
      },
      "performance": {
        "avgUptime": 99,
        "avgResponseTime": 145,
        "avgResolutionTime": 4.2
      },
      "datacenters": 2,
      "onlineNodes": 5
    }
  }
}
```

---

## Fehlerbehandlung

- DB nicht erreichbar → Rückgabe mit Null-Werten (HTTP 200).
- Einzelne Queries/Proxmox-Calls schlagen fehl → WARN-Log, aber Endpoint liefert weiter.
- Gesamtfehler → HTTP 500.

---

## Hinweise

- Proxmox-Abfragen benötigen gültige Token (`tokenId/tokenSecret`), Timeout 5 s (`AbortSignal.timeout(5000)`).
- KPI-Berechnungen können erweitert werden (z. B. Services nach Typ, Tickets nach Priorität).
- Mock-Werte (`systemHealth`, `avgResponseTime`, etc.) sind Platzhalter bis Monitoringdaten angebunden werden.

