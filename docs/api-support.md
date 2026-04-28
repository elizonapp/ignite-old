## Überblick

Die Support-API deckt Ticketverwaltung, Kommentare und Anhänge ab. Alle Routen sind authentifizierungspflichtig (`withAuth`). Rollen (`USER`, `SUPPORT`, `ADMIN`) bestimmen Sicht- und Bearbeitungsrechte.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET/POST | `/api/support/tickets` | Tickets auflisten / neues Ticket erstellen. |
| GET/PUT | `/api/support/tickets/{id}` | Ticketdetails abrufen / aktualisieren. |
| GET/POST | `/api/support/tickets/{id}/comments` | Kommentare anzeigen / hinzufügen. |
| (Anhänge) | `/api/support/tickets/attachments` | Dateien zu Tickets (separates API-File). |

---

## Tickets

### GET `/api/support/tickets`
- **Rolle**:
  - `ADMIN`/`SUPPORT`: sehen alle Tickets.
  - `USER`: nur eigene (`where: { userId: user.id }`).
- Response enthält:
  - `user`, `assignee` (Basisdaten)
  - `_count.comments`, `_count.attachments`
- Sortiert nach `createdAt desc`.

### POST `/api/support/tickets`
- **Body**: `{ title, description, priority?, category? }`
- Pflichtfelder: `title`, `description`; Standard: `priority: MEDIUM`, `category: General`, `status: OPEN`.
- Rückgabe: frisch erzeugtes Ticket inkl. Nutzerinfos.

---

## Ticketdetails `/api/support/tickets/{id}`

### GET
- Prüft Besitz oder Rolle (`ADMIN`/`SUPPORT`).
- Enthält:
  - Nutzer + Assignee Details.
  - Kommentare (inkl. Autor & Rolle, sortiert `asc`).
  - Attachments.
- `403` bei fehlenden Rechten, `404` wenn Ticket nicht existiert.

### PUT
- Aktualisiert Ticket (z. B. `status`, `priority`, `assignedTo`).
- Nur Besitzer **oder** Admin/Support dürfen Status/Assignee ändern.
- `assignedTo` darf nur von `ADMIN`/`SUPPORT` gesetzt werden.
- Setzt `closedAt`, wenn `status = CLOSED`.
- Antwort enthält aktualisiertes Ticket + Nutzer/Assignee.

---

## Kommentare `/api/support/tickets/{id}/comments`

### GET
- Gleiche Zugriffsprüfung wie GET Ticket.
- Liefert Liste aller Kommentare mit Autorinformationen (`role`, `name`), `createdAt`.

### POST
- **Body**: `{ content }`
- Validiert auf leeren Inhalt.
- Nur Eigentümer oder Admin/Support können kommentieren.
- Kommentare von Admin/Support setzen Ticketstatus auf `IN_PROGRESS`, wenn vorher `OPEN`.
- `logTicketReplied` protokolliert Antworten von Support/Admìn.
- Antwort enthält `comment` inkl. Nutzerinfos.

---

## Anhänge

- Die Datei `app/api/support/tickets/attachments/route.ts` (nicht hier gezeigt) verwaltet Uploads/Downloads. Sie nutzt die generische Files-API (`docs/api-files.md`).

---

## Sicherheit & Hinweise

- **Rollenprüfung**: Direkt in Queries (`where`) und über bedingte Checks.
- **Validierung**: Pflichtfelder, leere Inhalte, nur definierte Status/Prio werden akzeptiert (implizit durch DB/Frontend).
- **Aktivitätslogs**: `logServiceCreated`, `logTicketReplied` etc. ergänzen Historie.
- **Anhänge**: Sollte nur über abgesicherte Endpunkte erfolgen (siehe Files-API).

---

## Frontend-Verbraucher

- Control Panel `/cp/support`:
  - Ticketübersicht → GET `/api/support/tickets`.
  - Ticketdetails / Kommentare → GET `/api/support/tickets/{id}` + `/comments`.
  - Neue Kommentare, Statusupdates.
- Admin-/Support-Interfaces nutzen PUT (Statusänderung, Assignments).

Weitere Informationen zu Datei-Uploads in `docs/api-files.md`.


