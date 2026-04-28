## Überblick

Der Endpoint `/api/admin/debug/create-missing-orders` dient als Wartungs-/Debug-Werkzeug, um fehlende Bestellungen für bestehende Dedizierte Services anzulegen. Er ist ausschließlich für Admins zugänglich (`verifySession` + Rollenprüfung) und sollte mit Vorsicht verwendet werden.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| POST | `/api/admin/debug/create-missing-orders` | Erstellt nachträglich Orders für Dedicated-Services ohne zugeordnete Bestellung. |

---

## POST `/api/admin/debug/create-missing-orders`

- Ablauf:
  1. Prüft Session (`verifySession`) und Rolle (`user.role === 'ADMIN'`).
  2. Findet Services mit `type: 'DEDICATED'`, `orderId = null`, `status ∈ {ACTIVE, PENDING}`.
  3. Für jeden Service:
     - Überspringt, wenn bereits Order mit gleichen Parametern (`userId`, `productId`, `serviceName`, `DEDICATED_SERVER`) existiert.
     - Erstellt neue Order (`status: 'PENDING'`, `amount: product.basePrice` oder `0`).
     - Verlinkt Service mit `orderId`.
  4. Protokolliert Zahl erstellter Orders und Details (Service/Order IDs, Kundenmail).

- Antwort (Beispiel):
```json
{
  "message": "Created 3 missing orders",
  "createdOrders": [
    {
      "orderId": "ord_123",
      "serviceId": "svc_456",
      "serviceName": "Dedicated Server #1",
      "customerEmail": "kunde@example.com"
    }
  ],
  "totalServices": 5,
  "debug": {
    "timestamp": "2024-01-15T12:00:00.000Z",
    "adminUserId": "admin_1"
  }
}
```

---

## Sicherheit & Hinweise

- **Nur Admins**: Nicht-Admins bekommen `401` (keine Session) oder `403` (fehlende Rechte).
- **Doppelte Orders vermeiden**: Der Code prüft, ob bereits eine Order für den Service existiert.
- **Log-Ausgaben**: Erfolgreiche und fehlgeschlagene Order-Erstellungen werden geloggt.
- **Einsatzgebiet**: Nur zur Fehlerbereinigung einsetzen, wenn Legacy-Daten oder Importprozesse Orders nicht erzeugt haben.


