## Überblick

Der Namensraum `/api/dev` enthält Hilfsendpunkte, die ausschließlich in der Entwicklungsumgebung (`NODE_ENV === 'development'`) verfügbar sind. Sie dienen zum Zurücksetzen von Testdaten und vereinfachen manuelle Tests. In Produktion liefern alle Routen `403`.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/dev/reset-product-status` | Listet derzeit `SOLD_OUT` Produkte (nur Development). |
| POST | `/api/dev/reset-product-status` | Setzt einen Produktstatus zurück auf `ACTIVE`. |
| POST | `/api/dev/reset-test-users` | Löscht & erstellt Testnutzer/-rollen neu. |

---

## Authentifizierung & Sicherheit

- Kein Session-Check, aber strikte Umgebungsprüfung:

```ts
if (process.env.NODE_ENV !== 'development') {
  return NextResponse.json({ error: 'Only available in development' }, { status: 403 })
}
```

- Endpunkte sollten niemals in Produktion exposed werden. Deployment-Pipelines müssen `NODE_ENV=production` setzen.

---

## `/api/dev/reset-product-status`

### GET
- Liefert `success`, `count`, `products[]` für alle Produkte mit Status `SOLD_OUT`.
- Beispiel-Response:

```json
{
  "success": true,
  "count": 2,
  "products": [
    { "id": "prod1", "name": "VPS Pro", "type": "VPS", "status": "SOLD_OUT", "basePrice": 29.99 }
  ]
}
```

### POST
- Body: `{ productId: string }`
- Operation:
  - Prüft Pflichtfeld.
  - `prisma.product.update({ status: 'ACTIVE' })`.
  - Gibt Produktdaten + Nachricht zurück.
- Beispiel-Request:

```json
{
  "method": "POST",
  "url": "/api/dev/reset-product-status",
  "headers": { "Content-Type": "application/json" },
  "body": { "productId": "prod_vps_001" }
}
```

- Beispiel-Antwort:

```json
{
  "success": true,
  "message": "Product VPS Basic reset to ACTIVE",
  "product": {
    "id": "prod_vps_001",
    "name": "VPS Basic",
    "status": "ACTIVE"
  }
}
```

Fehlerfälle:
- `400` – fehlende `productId`.
- `403` – nicht Development.
- `500` – Update fehlgeschlagen.

---

## `/api/dev/reset-test-users` (POST)

### Funktion
- Löscht definierte Test-E-Mails (`admin@elizon.com`, `support@test.de`, `user1@test.de`, `…`).
- Entfernt zugehörige Sessions (Foreign-Key).
- Erstellt neu:
  - Admin (`admin@test.de`) mit hohem Guthaben, `BUSINESS`, `VERIFIED`.
  - Support-User.
  - Fünf Testnutzer mit unterschiedlichen `accountType`, `verificationStatus`, `balance`.
- Passwörter: simulieren Client-Hash (`SHA-256`) + erneutes Hashen via `hashPassword`.
- Rückgabe: Liste der neu angelegten Benutzer.

### Beispiel-Request

```json
{
  "method": "POST",
  "url": "/api/dev/reset-test-users",
  "headers": { "Content-Type": "application/json" },
  "body": {}
}
```

### Beispiel-Antwort

```json
{
  "message": "Test users reset successfully",
  "users": [
    { "email": "admin@test.de", "role": "ADMIN", "balance": 10000 },
    { "email": "support@test.de", "role": "SUPPORT", "balance": 0 },
    { "email": "user1@test.de", "role": "USER", "balance": 500 }
  ]
}
```

Fehlerfälle:
- `403` – keine Development-Umgebung.
- `500` – Prisma/Hashing-Bugs; Details im `details`-Feld.

---

## Hinweise für Entwickler*innen

- Diese Endpunkte erleichtern lokale Tests:
  - Nach dem Zurücksetzen von Testusern mit den bekannten Passwörtern einloggen.
  - Ausverkaufte Produkte wieder freigeben, um Kaufprozesse erneut zu testen.
- Niemals automatisiert in Staging/Production einsetzen.


