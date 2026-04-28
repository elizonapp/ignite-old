## Überblick

Der Endpoint `/api/admin/price-adjustments` verwaltet globale Preisaufschläge/-abschläge je nach Kundentyp (Privat vs. Business). Die Logik stützt sich auf `lib/price-adjustment` und ist nur für Admins verfügbar (`withAdmin`).

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/price-adjustments` | Aktuelle Einstellungen + Historie der Anpassungen. |
| PUT | `/api/admin/price-adjustments` | Aktualisiert die Anpassungswerte. |

---

## GET `/api/admin/price-adjustments`

- Antwort liefert:
  - `settings`: aktueller Stand (`personalAdjustment`, `businessAdjustment`, `updatedAt`, `updatedBy`, …).
  - `history`: letzte 20 Anpassungen (`reason`, `changedBy`, Zeitstempel).
- Nutzt `getPriceAdjustmentSettings()` und `getPriceAdjustmentHistory(20)`.

```json
{
  "settings": {
    "personalAdjustment": 10,
    "businessAdjustment": -5,
    "updatedAt": "2024-01-15T10:00:00.000Z",
    "updatedBy": "admin_123"
  },
  "history": [
    {
      "id": "adj_001",
      "personalAdjustment": 10,
      "businessAdjustment": -5,
      "reason": "Aktion Q1",
      "changedBy": "admin_123",
      "changedAt": "2024-01-15T10:00:00.000Z"
    }
  ]
}
```

---

## PUT `/api/admin/price-adjustments`

- **Body**:
  ```json
  {
    "personalAdjustment": 15,
    "businessAdjustment": 0,
    "reason": "Inflationsausgleich"
  }
  ```
- Validierung:
  - Beide Werte Pflicht, numerisch.
  - Bereich jeweils `-100` bis `1000` Prozent.
- Speichert via `updatePriceAdjustmentSettings(personal, business, adminId, reason)`.
- Antwort:
```json
{
  "message": "Preisanpassungen erfolgreich aktualisiert",
  "settings": {
    "personalAdjustment": 15,
    "businessAdjustment": 0
  }
}
```

---

## Hinweise

- Änderungen werden protokolliert (`history`), inklusive Admin-ID und optionalem Grund.
- Anpassungen beeinflussen z. B. Endpreise in `pricingService` oder speziellen APIs (`/api/pricing/calculate-with-adjustment`).
- Vorsicht bei hohen Werten: `1000` entspricht Faktor 10 (1000 %), negative Werte rabattieren.


