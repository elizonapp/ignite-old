## Überblick

Der Endpoint `/api/admin/discounts` ermöglicht Administrator:innen, Rabattcodes zentral einzusehen und neue Rabatte anzulegen. Zugriff erfolgt via `withAuth` mit Rollenprüfung (`user.role === 'ADMIN'`).

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/discounts` | Listet alle Discount-Einträge. |
| POST | `/api/admin/discounts` | Erstellt neuen Rabattcode. |

---

## GET `/api/admin/discounts`

- Gibt alle `discount`-Datensätze (Prisma) sortiert nach `createdAt desc` zurück.
- Enthält alle Felder: `code`, `type`, `value`, `isActive`, `validFrom/Until`, `maxUses`, `usedCount`, etc.
- Fehler: Nicht-Admin → `403`; Serverfehler → `500`.

Beispiel:
```json
{
  "success": true,
  "discounts": [
    {
      "id": "disc_123",
      "code": "WELCOME10",
      "type": "PERCENTAGE",
      "value": 10,
      "maxUses": 100,
      "usedCount": 15,
      "createdAt": "2024-01-15T10:00:00.000Z",
      "...": "..."
    }
  ]
}
```

---

## POST `/api/admin/discounts`

- **Body**:
  ```json
  {
    "code": "NEWYEAR25",
    "type": "PERCENTAGE",
    "value": 25,
    "description": "25% auf alle VPS",
    "maxUses": 500,
    "minAmount": 50,
    "maxDiscount": 100
  }
  ```
- Validierungen:
  - `code`, `type`, `value` Pflichtfelder.
  - `type` ∈ {`PERCENTAGE`, `FIXED_AMOUNT`}.
  - Prozentwerte 0–100; Fixbetrag ≥ 0.
  - Code uniqueness (`code.toUpperCase()`); Konflikt → `409`.
- Speichert Code in Großbuchstaben; optionale Felder (`description`, `maxUses`, `minAmount`, `maxDiscount`) werden übernommen.
- Erfolgsantwort (`201 Created`) enthält gespeicherten Datensatz.

---

## Sicherheit & Hinweise

- Nicht-Admins erhalten `403`.
- Codes werden nicht automatisch deaktiviert – separate Management-Endpoints notwendig (z. B. `withAdmin` + `prisma.discount.update` anderswo).
- Integration mit Checkout: Codes sollten zusätzlich über `PATCH /api/cart` oder `/api/discounts/validate` geprüft werden.


