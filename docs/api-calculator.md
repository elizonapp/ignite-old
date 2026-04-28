## Überblick

Der Endpunkt `/api/calculator` ist veraltet und dient nur noch als Hinweis auf den neuen, gesicherten Pricing-Service unter `/api/pricing/calculate`. Eingehende Anfragen werden mit HTTP-Status `410 Gone` beantwortet und enthalten eine JSON-Migrationsanleitung.

### Historie
- **Alt**: `/api/calculator` berechnete VPS/Dedicated-Preise direkt.
- **Neu**: `/api/pricing/calculate` übernimmt die Kalkulation, erweitert um zusätzliche Validierung und Sicherheitsmaßnahmen.

---

## Verhalten des Endpunkts

| Methode | Pfad | Status | Antwort |
|---------|------|--------|---------|
| POST | `/api/calculator` | `410 Gone` | `{ error, migration }` mit Hinweis auf `/api/pricing/calculate`. |

### Beispiel-Request

```json
{
  "method": "POST",
  "url": "/api/calculator",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "type": "VPS",
    "configuration": {
      "cpuFamily": "EPYC",
      "ram": 16,
      "cpu": 4,
      "storage": 200
    }
  }
}
```

### Beispiel-Antwort (410)

```json
{
  "error": "This endpoint has been deprecated. Please use /api/pricing/calculate instead.",
  "migration": {
    "endpoint": "/api/pricing/calculate",
    "method": "POST",
    "body": {
      "type": "VPS",
      "configuration": {
        "cpuFamily": "cpu_family_name",
        "ram": "ram_in_gb",
        "cpu": "cpu_cores",
        "storage": "storage_in_gb",
        "duration": "months (optional, default 1)",
        "ipv4Count": "number (optional, default 1)",
        "virtualization": "LXC or KVM (optional, default LXC)"
      }
    }
  }
}
```

---

## Migrationsempfehlung

1. **Anfragepfad ändern**: Verwende `/api/pricing/calculate` anstelle von `/api/calculator`.
2. **Payload anpassen**: Übernimm das `migration.body`-Schema (Typ + Konfiguration).  
3. **Antwort auswerten**: Der neue Endpunkt liefert strukturierte Preisdetails und Validierungsfehler.

Weitere Details zu `/api/pricing/calculate` siehe entsprechende Dokumentation (falls vorhanden).


