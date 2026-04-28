## Überblick

Der Admin-Namespace `/api/admin/users` stellt Management-Funktionen für Benutzerkonten bereit. Alle Routen sind mit `withAdmin` abgesichert.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/users` | Listet Benutzer (optional nach Rolle gefiltert). |
| PUT | `/api/admin/users` | Aktualisiert bestimmte Felder (aktiv, Rolle, Guthaben) für einen Nutzer. |
| GET | `/api/admin/users/{id}` | Detaillierte Benutzerinformationen inkl. Services, Rechnungen, Transaktionen. |
| PUT | `/api/admin/users/{id}` | Aktualisiert Benutzerattribute (mit Sicherheitschecks). |
| DELETE | `/api/admin/users/{id}` | Deaktiviert Nutzerkonto (Soft-Delete), falls keine aktiven Services/Invoices. |

---

## GET `/api/admin/users`

- Query-Parameter: `role` (optional, mehrere Rollen via Komma, z. B. `role=USER,ADMIN`).
- Antwort enthält Kernattribute: `id`, `email`, `firstName`, `role`, `balance`, `isActive`, `isEmailVerified`, `createdAt`, `lastLogin`.
- Beispiel:
```json
{
  "users": [
    {
      "id": "user_123",
      "email": "kunde@example.com",
      "role": "USER",
      "balance": 25.0,
      "isActive": true,
      "createdAt": "2024-01-15T12:00:00.000Z"
    }
  ]
}
```

---

## PUT `/api/admin/users`

- **Body**:
```json
{
  "userId": "user_123",
  "isActive": false,
  "role": "SUPPORT",
  "balance": 100
}
```
- Aktualisiert nur übergebene Felder. Keine zusätzlichen Sicherheitschecks (z. B. Selbständerung) – für Feingranularität `/users/{id}` nutzen.

---

## GET `/api/admin/users/{id}`

- Liefert umfassende View:
  - Benutzerstammdaten.
  - `services` (id, name, type, status, createdAt, expiresAt).
  - `invoices` (letzte 10, inkl. Nummer, Betrag, Status, Fälligkeitsdatum).
  - `transactions` (letzte 10, Typ, Betrag, Beschreibung).
- Nutzbar für Admin-Dashboards/Detailseiten.

---

## PUT `/api/admin/users/{id}`

- **Body** (Beispiele):
```json
{
  "isActive": true,
  "role": "ADMIN",
  "balance": 250,
  "firstName": "Max",
  "lastName": "Mustermann"
}
```
- Sicherheit:
  - Verhindert Änderungen am eigenen Konto (`id === user.id` → Fehler).
  - Erlaubte Rollen: `USER`, `ADMIN`, `SUPPORT`.
  - Guthaben validiert (Zahl 0–10000).
- Antwort: aktualisierte Daten mit Kernfeldern.

---

## DELETE `/api/admin/users/{id}`

- Soft-Delete: setzt `isActive: false`.
- Vorbedingungen:
  - Keine aktiven/pending Services (`status: PENDING/ACTIVE`).
  - Keine offenen Rechnungen (`UNPAID`, `OVERDUE`).
- Fehler:
  - `400` ohne ID / bei aktiven Services / offenen Rechnungen.
  - `404` wenn Nutzer nicht existiert.
- Erfolg:
```json
{
  "success": true,
  "message": "Benutzer erfolgreich deaktiviert",
  "user": { "id": "user_123", "isActive": false, "...": "..." }
}
```

---

## Hinweise

- Balance-Änderungen sollten protokolliert werden (evtl. separate Transaktion erzeugen).
- Für Massenupdates besser den generischen PUT (`/api/admin/users`) nutzen; Detail-Endpoint hat zusätzliche Sicherheitslogik.
- Löschen entfernt Nutzer nicht aus der DB – Daten bleiben zu Audit-Zwecken erhalten. Für DSGVO-konforme Löschung separate Prozesse nutzen.

