## Überblick

Der Endpoint `/api/admin/alerts/dismiss` ermöglicht Admins, System-Alerts zentral zu verwalten (als „zur Kenntnis genommen“ markieren). Zugriff ausschließlich via `withAdmin`.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| POST | `/api/admin/alerts/dismiss` | Markiert einen Alert als dismissed (Upsert). |
| GET | `/api/admin/alerts/dismiss` | Listet bereits dismissed Alerts. |

---

## POST `/api/admin/alerts/dismiss`

- **Body**:
  ```json
  {
    "alertId": "alert_123",
    "alertType": "PAYMENT_OVERDUE"
  }
  ```
- Validiert `alertId` und `alertType`.
- Upsert in `dismissedAlert` (Composite-Key `alertId_alertType`):
  - Wenn vorhanden: Aktualisiert `dismissedAt`, `dismissedBy`.
  - Sonst: erstellt neuen Eintrag.
- Erfolgsantwort: `{ success: true, message: 'Alert dismissed successfully' }`.
- Fehler: `400` (Pflichtfelder), `500` (Serverfehler).

---

## GET `/api/admin/alerts/dismiss`

- Liefert Liste aller dismissed Alerts:
```json
{
  "dismissedAlerts": [
    { "alertId": "alert_123", "alertType": "PAYMENT_OVERDUE", "dismissedAt": "2024-01-15T10:00:00.000Z" }
  ]
}
```
- Sortiert nach `dismissedAt desc`.
- Fehler: `500` bei unerwarteten Problemen.

---

## Sicherheit & Hinweise

- `withAdmin`: alle Requests müssen von Admins stammen.
- Alerts werden dauerhaft in `dismissedAlert` gespeichert; parallel können Cronjobs/Monitoring diese Tabelle nutzen.
- `alertType` ist freitextlich; Frontend/Monitoring sollte konsistente Typen verwenden.


