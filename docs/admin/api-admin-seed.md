## Überblick

Der Seed-Endpunkt `/api/admin/seed` erstellt Entwicklungs-/Demo-Startdaten (Settings, Admin-Account, Beispielprodukte). Er ist NICHT für den Produktivbetrieb vorgesehen. Kein `withAdmin`-Guard: Autorisierung erfolgt implizit über Deploy-Kontext (funktioniert nur in lokalen/Datei-basierten DB-Umgebungen).

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| POST | `/api/admin/seed` | Seedet Standarddaten, falls noch nicht vorhanden. |

---

## Nutzung & Sicherheitsmechanismen

- Im Produktionsbau (`NODE_ENV === 'production'`) deaktiviert, sofern `DATABASE_URL` nicht auf `file:` basiert (z. B. Prisma SQLite).
- Prüft zunächst, ob `admin@elizon.com` bereits existiert – falls ja: Antwort `{"message": "Default values already exist"}`.
- Nur für einmalige Initialisierung; mehrfaches Aufrufen nach erfolgreichem Seed bewirkt nichts.

---

## Ablauf im Detail

1. **Imports** (lazy):
   - `hashPassword` aus `@/lib/auth`
   - `prisma` aus `@/lib/prisma`
   - Node `crypto` für clientseitigen SHA-256 Hash (imitiert Frontend-Verhalten).
2. **Seed Default Settings**:
   - Über `seedDefaultSettings(prisma)` werden ~35 Settings (VPS-Limits, IPv4-Preise, Produkt-/Service-/Billing-Defaults etc.) via `upsert` in Batches (Größe 10) geschrieben.
   - Bei Fehlern in einzelnen Settings wird geloggt, Prozess läuft weiter.
3. **Accounts**:
   - Erstellt Admin `admin@elizon.com` (Rolle `ADMIN`, Balance 1000, verifiziert).
   - Erstellt Demo-User `user@example.com` (Rolle `USER`, Balance 50).
   - Passwörter: `admin123` bzw. `user123` (zuerst SHA-256, dann serverseitiges Hashing).
4. **Produkte**:
   - Legt drei VPS- und drei Dedicated-Beispiele an (inkl. Konfiguration & Features).

---

## Response

- Erfolgsfall:
```json
{
  "message": "Default values created successfully",
  "data": {
    "admin": { "id": "...", "email": "admin@elizon.com" },
    "user": { "id": "...", "email": "user@example.com" },
    "products": 6,
    "settings": "All default settings seeded"
  }
}
```
- Fehlerszenarien: HTTP 503 (Production), 500 (DB/Seed-Fehler), 503 (DB nicht verfügbar).
- Response enthält `details` bei Exceptions.

---

## Cleanup

- Im `finally`-Block wird `prisma.$disconnect()` aufgerufen, um offene Verbindungen zu schließen (wichtig für Edge/Serverless).

---

## Hinweise

- Endpunkt sollte nur in kontrollierten Dev/CI-Umgebungen aufgerufen werden.
- Nach Seed können Apps auf konsistente Defaults, Admin-Login und Beispielprodukte zugreifen.
- Falls zusätzliche Defaults benötigt werden (z. B. Services, Invoices), lässt sich `seedDefaultSettings` erweitern oder weitere Seeder ergänzen.

