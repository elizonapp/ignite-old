## Überblick

Die Rabatt-API stellt eine Validierung für Rabattcodes bereit. Aktuell existiert ein Endpunkt:

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| POST | `/api/discounts/validate` | Prüft einen Rabattcode und berechnet den anwendbaren Nachlass. |

Die Funktion wird z. B. im Checkout genutzt, bevor ein Rabatt auf den Warenkorb angewendet wird. Sie setzt auf Prisma-Daten (`discount`-Tabelle) und führt Sicherheitsprüfungen durch (Wertgrenzen, Nutzungslimits).

---

## `POST /api/discounts/validate`

### Eingabedaten
- `code` *(Pflicht)*: Rabattcode; Groß-/Kleinschreibung wird serverseitig vereinheitlicht (`toUpperCase()`).
- `orderAmount` *(optional)*: Aktueller Bestellwert zur Prüfung von Mindestbeträgen und zur Berechnung prozentualer Rabatte.
- `userId` *(Pflicht)*: Stellt sicher, dass der Aufrufer authentifiziert ist (wird durch vorgelagerte Logik bereitgestellt).

### Ablauf
1. Pflichtfelder prüfen (`code`, `userId`).
2. Rabattdatensatz laden (`prisma.discount.findUnique`).
3. Status und Zeitfenster validieren (`isActive`, `validFrom`, `validUntil`).
4. Nutzungslimits prüfen (`maxUses`, `usedCount`).
5. Mindestbestellwert validieren (`minAmount`).
6. Konfigurationsgrenzen absichern:
   - Prozentrabatte ≤ 100 %.
   - Fixe Rabatte ≥ 0.
7. Betrag berechnen:
   - Prozentrabatt: `orderAmount * (value / 100)` plus Deckelung durch `maxDiscount`.
   - Fixbetrag: maximal Bestellwert.
8. Ergebnis zurückgeben (`valid: true` + Metadaten).

### Beispiel-Request

```json
{
  "method": "POST",
  "url": "/api/discounts/validate",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "code": "WELCOME10",
    "orderAmount": 120.0,
    "userId": "user_123"
  }
}
```

### Beispiel-Antwort

```json
{
  "valid": true,
  "discount": {
    "id": "disc_abc123",
    "code": "WELCOME10",
    "type": "PERCENTAGE",
    "value": 10,
    "description": "10 % für Neukunden",
    "discountAmount": 12
  }
}
```

---

## Fehlerfälle

| Status | Nachricht | Grund |
|--------|-----------|-------|
| 400 | `Rabattcode ist erforderlich` | `code` fehlt. |
| 401 | `Benutzerauthentifizierung … erforderlich` | `userId` fehlt. |
| 404 | `Ungültiger Rabattcode` | Rabatt nicht gefunden. |
| 400 | `… nicht mehr aktiv / abgelaufen / noch nicht gültig` | Zeitspezifische Prüfungen. |
| 400 | `… Nutzungslimit erreicht` | `usedCount >= maxUses`. |
| 400 | `Minimum order amount of €… required` | Bestellwert < Mindestbetrag. |
| 400 | `Ungültige Rabattkonfiguration` | Werte außerhalb erlaubter Grenzen (z. B. > 100 %). |
| 500 | `Interner Serverfehler` | Unerwartete Exceptions. |

---

## Hinweise & Einschränkungen

- Derzeit keine per-User Limitierung (`discount` speichert nur Gesamtnutzung).
- `usedCount` wird hier nicht inkrementiert; das erfolgt im Bestellabschluss.
- Integration in Warenkorb sollte zusätzlich prüfen, ob Rabatt bereits angewendet wurde.

---

## Weiterführende Ressourcen

- `docs/api-cart.md` – beschreibt Warenkorb-Endpunkte inkl. geplanter Rabattaktionen.
- Admin-Oberfläche (`/cp/admin/discounts`) – verwaltet Rabatte (nicht hier dokumentiert).
- Prisma-Schema (`discount`-Modell) – Referenz für Felder wie `type`, `value`, `minAmount`.


