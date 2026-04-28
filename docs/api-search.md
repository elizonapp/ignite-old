## Überblick

Der Endpunkt `/api/search` bietet eine universelle Suche (Autocomplete) über Benutzer, Services und Rechnungen. Er ist authentifizierungspflichtig (`withAuth`) und liefert Ergebnisse abhängig von Rolle und Parametern.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/search` | Durchsucht Nutzer, Services, Rechnungen mit optionalen Filtern. |

---

## Request-Parameter

- `q` *(Pflicht)*: Suchbegriff (mind. 2 Zeichen, max. 100); unsichere Zeichen werden herausgefiltert.
- `type` *(optional)*: `users`, `services`, `invoices`, `all` (Standard).
- `limit` *(optional)*: max. 50 Ergebnisse (Default 10).
- `adminOnly` *(optional)*: `true`, um administrative Informationen (fremde Nutzer, Services, Invoices) zu durchsuchen – nur für Admins erlaubt.

Beispiel:
```http
GET /api/search?q=max&type=users&limit=5
```

---

## Antwortformat

```json
{
  "users": [
    {
      "id": "user_123",
      "type": "user",
      "title": "Max Mustermann",
      "subtitle": "max@example.com",
      "description": "User • USER",
      "metadata": { "id": "user_123", "role": "USER", ... }
    }
  ],
  "services": [...],
  "invoices": [...],
  "total": 4
}
```

- `metadata` enthält die Originaldaten (abhängig von Typ und Admin-Modus).
- Ohne `adminOnly` sehen Nutzer nur eigene Datensätze (`user.id`, `service.userId`, `invoice.userId`).
- Admins erhalten Zusatzinfos (z. B. Eigentümer eines Services).

---

## Sicherheitsmaßnahmen

- **Rate-Limit**: nicht explizit im Code, aber Limit (≤50) verhindert große Abfragen.
- **Input-Sanitizing**: entfernt HTML/JS-Injektionen, blockt verbotene Zeichen.
- **Abfrage-Länge**: min. 2, max. 100 Zeichen.
- **Rollenprüfung**: `adminOnly=true` nur bei `user.role === 'ADMIN'`.
- **Datenzugriff**: non-admins sehen nur eigene Nutzer-/Service-/Invoice-Daten.

---

## Fehlercodes

| Status | Grund |
|--------|-------|
| 400 | Query zu kurz/lang oder enthält verbotene Zeichen. |
| 403 | `adminOnly=true` ohne Admin-Rolle. |
| 500 | Unerwarteter Serverfehler. |

---

## Verwendung

- Autocomplete in Control-Panel (`/cp`) für schnelle Navigation.
- Admin-Suche (`adminOnly=true`) für Support-Workflows.
- Feinere Filter (z. B. nach Typ) über `type`-Parameter.


