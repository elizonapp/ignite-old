## Überblick

Der Endpunkt `/api/tickets` ist eine vereinfachte Schnittstelle für Endkund:innen, um eigene Support-Tickets aufzulisten und neue Tickets zu erstellen. Er ist authentifizierungspflichtig (`withAuth`) und bietet keine Admin-Funktionalitäten (diese liegen unter `/api/support`). 

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/tickets` | Listet eigene Tickets (chronologisch absteigend). |
| POST | `/api/tickets` | Erstellt ein neues Support-Ticket. |

---

## GET `/api/tickets`

- Gibt alle Tickets zurück, deren `userId` dem aktuellen Benutzer entspricht.
- Sortierung: `createdAt desc`.
- Antwortformat:
```json
{
  "tickets": [
    {
      "id": "tick_123",
      "title": "Problem mit VPS",
      "status": "OPEN",
      "priority": "MEDIUM",
      "category": "Technical",
      "createdAt": "2024-01-15T10:00:00.000Z",
      "...": "..."
    }
  ]
}
```

---

## POST `/api/tickets`

- **Body**:
  ```json
  {
    "title": "Kurze Problembeschreibung",
    "description": "Ausführliche Beschreibung des Problems",
    "category": "Technical"
  }
  ```
- Validierungen & Sicherheitsmaßnahmen:
  - `title` & `description` sind Pflicht.
  - Maximale Länge: `title ≤ 200`, `description ≤ 5000`.
  - Whitespace wird entfernt (`trim`), Strings werden begrenzt.
  - Kategorie wird gegen Whitelist geprüft (`General`, `Technical`, `Billing`, `Account`, `Service`), sonst `General`.
- Ticket wird mit Standardwerten erstellt:
  - `priority: MEDIUM`
  - `status: OPEN`
- Antwort:
  ```json
  {
    "message": "Ticket erfolgreich erstellt",
    "ticket": { ... }
  }
  ```

---

## Hinweise

- Erweiterte Ticketfunktionen (Kommentare, Anhänge, Statusänderung, Admin-Ansicht) stehen unter `/api/support/tickets/...` zur Verfügung (siehe `docs/api-support.md`).
- Eignet sich für Frontend-Formulare, die lediglich Ticket-Erstellung und Liste benötigen.


