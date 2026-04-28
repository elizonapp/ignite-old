## Überblick

Die Pricing-API berechnet Preise für VPS- und Dedicated-Konfigurationen. Es existieren zwei Endpunkte:

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| POST | `/api/pricing/calculate` | Öffentlicher Rechner (Rate-Limit, Validierung). |
| POST | `/api/pricing/calculate-with-adjustment` | Authentifizierter Rechner mit kundenspezifischen Anpassungen. |

Beide greifen auf `pricingService` zurück und validieren Konfigurationen serverseitig.

---

## POST `/api/pricing/calculate`

- **Rate-Limit**: `pricingRateLimit(request)` → max. 30 Requests (Header `X-RateLimit-*`).
- **Body**:
  ```json
  {
    "type": "VPS" | "DEDICATED",
    "configuration": { ... }
  }
  ```
- Validierung:
  - `type` muss `VPS` oder `DEDICATED` sein.
  - `configuration` muss Objekt sein.
  - Aufruf `pricingService.validateConfiguration(type, configuration)` sowie zusätzliche Grenzprüfungen:
    - VPS: `ram 1–128`, `cpu 1–32`, `storage 10–5000`.
    - Dedicated: `ipv4Count 1–10`, `internetSpeed 100–10000 (Mbps)`.
  - Ergebnis wird geprüft (`monthlyPrice ≥ 0`, ≤ 10 000; `setupFee ≥ 0`).
- Erfolgsantwort:
  ```json
  {
    "success": true,
    "pricing": {
      "monthlyPrice": 19.99,
      "setupFee": 0,
      "breakdown": { ... }
    }
  }
  ```
- Fehler:
  - `400`: Ungültige Konfiguration (ValidationError).
  - `429`: Rate-Limit überschritten.
  - `500`: Interner Fehler.

---

## POST `/api/pricing/calculate-with-adjustment`

- **Auth**: `withAuth`; nutzt `user.accountType` als Default.
- **Body**:
  ```json
  {
    "type": "VPS" | "DEDICATED",
    "configuration": { ... },
    "accountType": "PERSONAL" | "BUSINESS" (optional)
  }
  ```
- Bei `type = VPS`: `pricingService.calculatePricingWithAdjustment(configuration, accountType)`.
- Bei `type = DEDICATED`: `pricingService.calculateDedicatedPricingWithAdjustment(...)`.
- Kein Rate-Limit Header; Fehlerbehandlung: `400` bei fehlenden Feldern, `500` für sonstige Fehler.

---

## Sicherheiten & Hinweise

- Öffentlicher Endpunkt begrenzt Missbrauch über Rate-Limit und Validierung.
- Authentifizierter Endpoint erlaubt kundenspezifische Rabatte/Adjustments (Details in `pricingService`).
- Logging: Fehler werden mit Konfiguration in `console.error` ausgegeben (Achtung auf sensible Daten).
- Integration:
  - Frontend-Calculatoren verwenden `/api/pricing/calculate`.
  - Checkout/Backoffice kann mit `/calculate-with-adjustment` differenzierte Preise abrufen.

Weitere Infos zu verwendeten Services siehe `@/lib/services/pricing` und `@/lib/validation`.


