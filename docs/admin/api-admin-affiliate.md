## Überblick

Der Endpoint `/api/admin/affiliate/codes` ermöglicht es Administrator:innen, Affiliate-Codes zentral einzusehen und für Nutzer zu erstellen. Hinzugefügte Validierungen verhindern Missbrauch (z. B. Code-Länge, Prozentsätze).

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/affiliate/codes` | Listet alle Affiliate-Codes inkl. Nutzung/Erträgen. |
| POST | `/api/admin/affiliate/codes` | Erstellt einen neuen Affiliate-Code für einen Nutzer. |

> Zugriff nur für Admin (`user.role === 'ADMIN'`). Andere Rollen erhalten `403`.

---

## GET `/api/admin/affiliate/codes`

- Antwort enthält:
  - Nutzerinformationen (`id`, `email`, Name)
  - `earnings`, `codeUsages`
  - `_count` (Anzahl Earnings/Nutzungen)
- Sortiert nach `createdAt desc`.

```json
{
  "success": true,
  "affiliateCodes": [
    {
      "id": "code_123",
      "code": "PROMO25",
      "user": { "email": "kunde@example.com", "firstName": "Max", "lastName": "Mustermann" },
      "singleTimePercentage": 15,
      "recurringPercentage": 5,
      "_count": { "earnings": 4, "codeUsages": 10 },
      "earnings": [...],
      "codeUsages": [...]
    }
  ]
}
```

---

## POST `/api/admin/affiliate/codes`

- **Body** (alle Pflichtparameter):
  ```json
  {
    "code": "promo-2024",
    "userId": "user_123",
    "singleTimePercentage": 15,
    "recurringPercentage": 5,
    "description": "Sommeraktion",
    "maxUses": 100,
    "productCategories": ["VPS", "DEDICATED"]
  }
  ```
- Validierungen:
  - `code` wird getrimmt, in Großbuchstaben konvertiert, nur `[A-Z0-9-_]`, Länge 3–20.
  - `userId` muss existieren.
  - Prozentwerte 1–75 (einmalig & wiederkehrend).
  - `maxUses` (optional) in Bereich 1–10000.
  - Code muss global einzigartig sein, Nutzer darf nur einen aktiven Code besitzen.
- Erfolgsantwort (201 Created):
```json
{
  "success": true,
  "message": "Affiliate-Code erfolgreich erstellt",
  "affiliateCode": {
    "code": "PROMO-2024",
    "user": { "id": "user_123", "email": "kunde@example.com" },
    "singleTimePercentage": 15,
    "recurringPercentage": 5,
    "maxUses": 100,
    "description": "Sommeraktion"
  }
}
```

---

## Sicherheit & Hinweise

- Endpunkt wird durch `withAuth` geschützt; Zugriff wird für Nicht-Admin direkt mit `403` blockiert.
- Eingaben werden serverseitig saniert (Code, Prozentsätze, Trim/Max-Länge).
- `productCategories` werden als JSON gespeichert (optional).
- Admin-Panel kann diesen Endpunkt verwenden, um Affiliate-Codes für Nutzer anzulegen (z. B. nach genehmigter Anfrage).


