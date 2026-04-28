## Überblick

Der Health-Check-Endpunkt `/api/health` liefert einen einfachen JSON-Status, der z. B. für Monitoring oder Load-Balancer-Probes verwendet werden kann. Er vermeidet bewusst sensible Informationen und unterscheidet lediglich zwischen `healthy` (`200 OK`) und `unhealthy` (`503 Service Unavailable`).

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/health` | Minimaler Gesundheitszustand der Anwendung. |

---

## Antwortformat

### Erfolgsfall (`200 OK`)

```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T12:00:00.000Z",
  "environment": "production"
}
```

- `timestamp`: Zeitpunkt der Response in ISO-8601.
- `environment`: Gibt `production` oder `development` an (`process.env.NODE_ENV`); weitere Details werden aus Sicherheitsgründen nicht bereitgestellt.

### Fehlerfall (`503 Service Unavailable`)

```json
{
  "status": "unhealthy",
  "timestamp": "2024-01-15T12:00:01.000Z"
}
```

- Keine technischen Fehlermeldungen, um Informationen über interne Fehler zu verbergen.

---

## Hinweise

- Kein Authentifizierungsschutz – der Endpunkt kann öffentlich erreichbar sein.
- Keine Versions- oder Uptime-Angaben (bewusster Sicherheitsentscheid).
- Für erweitertes Monitoring (z. B. Datenbank-/Queue-Status) sollten separate, geschützte Endpunkte genutzt werden.
- Empfohlen als Liveness-Probe in Container-Orchestrierungen (Docker, Kubernetes, Vercel Cron Checks etc.).


