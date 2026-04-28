## Überblick

Der Endpoint `/api/admin/tickets` erlaubt Administrator*innen und Support-Mitarbeitenden, Supporttickets im Namen von Nutzer*innen zu erstellen. Authentifizierung: `withAuth`, Rollencheck (nur `ADMIN`/`SUPPORT`).

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| POST | `/api/admin/tickets` | Erstellt ein Ticket für einen bestimmten Nutzer. |

---

## POST `/api/admin/tickets`

- **Body** (Pflicht: `userId`, `title`, `description`):
```json
{
  "userId": "user_123",
  "title": "Server-Upgrade anstoßen",
  "description": "Bitte dedizierten Server #42 auf 128 GB RAM hochstufen.",
  "priority": "HIGH",
  "category": "Service",
  "assignedTo": "support_001"
}
```
- Validierung:
  - `userId` muss existieren.
  - `assignedTo` optional; falls gesetzt, muss Rolle `ADMIN` oder `SUPPORT` haben.
  - `priority`/`category` optional; Default `MEDIUM`/`General`.
- Speichert Ticket (`status: OPEN`, `assignedTo` falls übergeben) und liefert inklusive `user`-/`assignee`-Infos zurück.

### Antwort
```json
{
  "message": "Ticket created successfully for user",
  "ticket": {
    "id": "tick_456",
    "userId": "user_123",
    "title": "Server-Upgrade anstoßen",
    "status": "OPEN",
    "priority": "HIGH",
    "category": "Service",
    "assignedTo": "support_001",
    "user": { "email": "kunde@example.com", "...": "..." },
    "assignee": { "email": "staff@example.com" }
  }
}
```

---

## Sicherheit & Hinweise

- Fehlende/ungültige Rechte → `403`.
- Nicht vorhandener `userId` → `404`.
- Falscher Assignee → `400`.
- Endpoint erweitert die Standard-Ticket-API (`/api/support/tickets`), indem er Admins/SUPPORT die Erstellung im Namen von Kund*innen erlaubt.

