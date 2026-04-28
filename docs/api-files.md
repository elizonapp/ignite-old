## Überblick

Die File-API ermöglicht authentifizierten Nutzern das Hochladen, Auflisten, Herunterladen und Löschen eigener Dateien. Sie wird u. a. für Ticket-Anhänge, Rechnungsdokumente und generelle Benutzeruploads verwendet. Zugriffe sind über `withAuth` geschützt; Admins können alle Dateien einsehen bzw. löschen.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| POST | `/api/files` | Lädt eine Datei hoch (FormData). |
| GET | `/api/files` | Listet Dateien des aktuellen Nutzers (mit Pagination). |
| GET | `/api/files/{id}` | Lädt eine Datei oder liefert Metadaten (`?metadata=true`). |
| DELETE | `/api/files/{id}` | Löscht eine Datei (falls nicht referenziert). |

---

## POST `/api/files`

- Erwartet `multipart/form-data` mit Feld `file`.
- Validierungen:
  - Maximalgröße 10 MB (`file.size`).
  - Erlaubte MIME-Typen & Endungen (u. a. `jpg`, `png`, `pdf`, `zip`, `docx`, `xlsx`).
  - Filename-Checks: keine Sonderzeichen, keine Pfad-Traversal.
- Ablauf:
  1. Speichert Datei unter `uploads/<timestamp>_<random>.<ext>` (stellt sicher, dass Ordner existiert).
  2. Konvertiert Upload in Buffer und schreibt über `writeFile`.
  3. Persistiert Metadaten in `prisma.file` (`filename`, `storedName`, `filepath`, `filesize`, `mimetype`, `uploadedBy`).
  4. Antwort enthält `message` und vollständiges `file`-Objekt (inkl. Userdetails).

### Beispiel-Request (cURL)

```bash
curl -X POST http://localhost:3000/api/files \
  -H "Cookie: session_token=<token>" \
  -F "file=@/path/to/document.pdf"
```

### Beispiel-Antwort

```json
{
  "message": "Datei erfolgreich hochgeladen",
  "file": {
    "id": "file_abc123",
    "filename": "document.pdf",
    "storedName": "1700000000000_abc123.pdf",
    "filepath": "1700000000000_abc123.pdf",
    "filesize": 12345,
    "mimetype": "application/pdf",
    "uploadedBy": "user_01",
    "createdAt": "2024-01-01T10:00:00.000Z",
    "user": { "id": "user_01", "email": "user@example.com" }
  }
}
```

Fehlerfälle:
- `400`: Datei fehlt, Dateityp/-größe ungültig, Dateiname problematisch.
- `500`: Unerwarteter Fehler beim Speichern.

---

## GET `/api/files`

- Unterstützt Parameter:
  - `page` (Default 1)
  - `limit` (Default 20)
- Antwort enthält `files` mit Referenzen:
  - `ticketAttachments.ticket` (ID, Titel)
  - `invoiceAttachments.invoice` (ID, Rechnungsnummer)
- Pagination-Objekt liefert `page`, `limit`, `total`, `pages`.

### Beispiel-Request

```json
{
  "method": "GET",
  "url": "/api/files?page=1&limit=10",
  "headers": {
    "Cookie": "session_token=<token>"
  }
}
```

### Beispiel-Antwort (gekürzt)

```json
{
  "files": [
    {
      "id": "file_abc123",
      "filename": "document.pdf",
      "user": { "id": "user_01", "email": "user@example.com" },
      "ticketAttachments": [
        { "ticket": { "id": "ticket_01", "title": "Support-Anfrage" } }
      ]
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 3,
    "pages": 1
  }
}
```

---

## GET `/api/files/{id}`

- Validiert Datei-ID und Berechtigt (Owner oder Admin).
- Optional `?metadata=true`:
  - Liefert nur Metadaten (ID, Filename, Größe, MIME, `createdAt`).
- Ohne Parameter:
  - Lädt Datei aus `uploads/`, konvertiert in `Uint8Array`.
  - Response mit `Content-Type`, `Content-Length`, `Content-Disposition` (Download).
- Fehlerfälle:
  - `404`: Datei nicht in DB oder auf Disk.
  - `403`: Nutzer nicht berechtigt.
  - `500`: Unerwartete Probleme (Logging über `console.error`).

### Beispiel (Metadaten)

```json
{
  "method": "GET",
  "url": "/api/files/file_abc123?metadata=true",
  "headers": {
    "Cookie": "session_token=<token>"
  }
}
```

### Beispiel (Download)

```bash
curl -X GET http://localhost:3000/api/files/file_abc123 \
  -H "Cookie: session_token=<token>" \
  --output document.pdf
```

---

## DELETE `/api/files/{id}`

- Prüft Datei-Existenz, Eigentümer/Admin-Rechte.
- Verhindert Löschung, falls noch Referenzen:
  - `ticketAttachments` oder `invoiceAttachments` vorhanden → `400`.
- Löscht Datenbank-Eintrag (`prisma.file.delete`).
- Versucht physische Datei (`unlink`); Fehler werden geloggt, führen aber nicht zum Abbruch.

### Beispiel-Request

```json
{
  "method": "DELETE",
  "url": "/api/files/file_abc123",
  "headers": {
    "Cookie": "session_token=<token>"
  }
}
```

### Beispiel-Antwort

```json
{ "message": "File deleted successfully" }
```

Fehlerfälle:
- `400`: ID fehlt oder Datei referenziert.
- `403`: Zugriff verweigert.
- `404`: Datei existiert nicht.
- `500`: Allgemeiner Fehler.

---

## Sicherheit & Best Practices

- Validierung auf MIME + Dateiendung + Dateiname schützt vor unsicheren Uploads.
- Speichern nur in zentralem `uploads/` Ordner (kein Pfad aus Request).
- Löschen nur bei Eigentum/Admin und ohne aktive Referenzen.
- Bei Integrationen sollte nach Upload ggf. eine Zuordnung zu Tickets/Rechnungen erfolgen, damit spätere Referenzprüfungen funktionieren.


