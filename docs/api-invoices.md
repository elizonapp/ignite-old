## Überblick

Die Rechnungs-API dient Endkund*innen zum Abrufen, Erstellen und Verwalten ihrer Rechnungen – einschließlich PDF-Download, Anhängen sowie Integration mit SevDesk. Die meisten Routen sind durch `withAuth` geschützt; Admin-spezifische Aktionen prüfen zusätzlich die Rolle.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/invoices` | Listet Rechnungen des eingeloggten Nutzers + Queue-Infos. |
| POST | `/api/invoices` | Erstellt neue Rechnung (inkl. SevDesk-Integration/Queue). |
| GET | `/api/invoices/{id}` | Liefert Details zu einer Rechnung. |
| PUT | `/api/invoices/{id}` | Aktualisiert Rechnung (nur Admin). |
| GET | `/api/invoices/{id}/pdf` | Download/Generieren der PDF-Version. |
| GET | `/api/invoices/{id}/sevdesk` | Prüft SevDesk-Konfiguration. |
| POST | `/api/invoices/{id}/sevdesk` | Synchronisiert Rechnung mit SevDesk (User/Admin, je nach Besitz). |
| GET | `/api/invoices/attachments` | Listet Anhänge einer Rechnung. |
| POST | `/api/invoices/attachments` | Lädt Anhang hoch & verknüpft ihn mit Rechnung. |
| GET | `/api/invoices/queue` | Listet eigene Queue-Einträge (Rechnungen in Warteschlange). |
| POST | `/api/invoices/queue` | Startet Queue-Verarbeitung (Admin). |
| DELETE | `/api/invoices/queue/{id}` | Bricht einen Queue-Eintrag ab (Owner/Admin). |
| POST | `/api/invoices/queue/{id}` | Setzt Queue-Eintrag zurück (nur Admin). |

---

## Rechnungen

### GET `/api/invoices`
- Gibt zwei Arrays zurück:
  - `invoices`: Rechnungen aus `prisma.invoice`, jeweils mit `sevdeskSynced` (boolean) und `sevdeskConfigured`.
  - `queuedInvoices`: Warteschlange (`invoiceQueue`) für den Nutzer, Status in `PENDING/PROCESSING/FAILED`.
- Zusätzlich `sevdeskConfigured` (global).

```json
{
  "method": "GET",
  "url": "/api/invoices",
  "headers": { "Cookie": "session_token=<token>" }
}
```

### POST `/api/invoices`
- Body: `{ amount, description, items?, dueDate? }`
- Validiert Pflichtfelder (`amount`, `description`).
- Bei fehlender SevDesk-Konfiguration oder Connection-Error:
  - fügt Eintrag zur Warteschlange hinzu (`InvoiceQueueService.queueInvoice`), Response `queued: true`.
- Bei erfolgreicher SevDesk-Verbindung:
  - Generiert neue Rechnungsnummer (`INV-YYYY-###`).
  - Erstellt SevDesk-Rechnung (inkl. Items).
  - Speichert `sevdeskId` & Rechnung in DB.
  - Versandt E-Mail via `emailService.sendInvoiceEmail`.

```json
{
  "method": "POST",
  "url": "/api/invoices",
  "headers": { "Content-Type": "application/json", "Cookie": "session_token=<token>" },
  "body": {
    "amount": 199.99,
    "description": "Monatliche Hosting-Gebühr",
    "items": [
      { "name": "Server", "quantity": 1, "price": 199.99 }
    ],
    "dueDate": "2024-02-01"
  }
}
```

---

## Einzelne Rechnung

### GET `/api/invoices/{id}`
- Zugriff nur für Eigentümer oder Admin.
- Antwort: `{ success: true, invoice: {...} }`
- 400: fehlende ID, 404: nicht gefunden.

### PUT `/api/invoices/{id}` (Admin)
- Erwartet JSON mit optionalen Feldern `status`, `amount`, `description`, `dueDate`.
- Setzt bei `status = PAID` automatisch `paidAt`.
- Response enthält aktualisierte Rechnung.

---

## PDF-Generierung

### GET `/api/invoices/{id}/pdf`
- Auth via `getUserFromSession`; prüft Eigentum/Admin.
- Liefert PDF aus Cache (`/invoices/{id}.pdf`) oder generiert neu:
  - bevorzugt via SevDesk (direkt oder `createInvoiceAndGeneratePDF`).
  - Fallback: einfacher PDF-Text (`generateSimplePDF`).
- Speicher der generierten PDFs zur Wiederverwendung.
- Response: `Content-Type: application/pdf`, `Content-Disposition: inline`.

---

## SevDesk-Schnittstelle

### GET `/api/invoices/{id}/sevdesk`
- Antwort: `configured: boolean` + Message.
- Kein ID-Check nötig (kein DB-Zugriff).

### POST `/api/invoices/{id}/sevdesk`
- Läd Rechnung, prüft Eigentum/Admin.
- Wenn SevDesk nicht konfiguriert (`503`).
- Ruft `sevdeskService.createInvoice` und `addInvoiceItems`.
- Setzt `sevdeskId` im DB-Eintrag (Fehler werden geloggt).
- Erfolgsantwort enthält `sevdeskInvoiceId`.

---

## Anhänge

### POST `/api/invoices/attachments`
- FormData mit `invoiceId` + `file`.
- Validiert Dateigröße (≤ 10 MB) & MIME-Typ.
- Prüft Zugriff auf Rechnung.
- Speichert Datei in `uploads/` (analog zur File-API).
- Legt Eintrag in `file` & `invoiceAttachment` an.
- Response enthält Attachment-Metadaten.

### GET `/api/invoices/attachments`
- Query `invoiceId` Pflicht.
- Zugriffsprüfung wie oben.
- Antwort: Liste von `attachments` mit `file`-Infos und Uploader.

---

## Warteschlange (Invoice Queue)

### GET `/api/invoices/queue`
- Liefert `queueItems` (nur für User) und `stats`:
  - `userPending`, `userTotal`
  - `globalStats` (über `InvoiceQueueService.getQueueStats`).

### POST `/api/invoices/queue` (Admin)
- Triggert `processQueue()` manuell.
- Response `result` enthält `processed`, `failed`.

### DELETE `/api/invoices/queue/{id}`
- Entfernt Queue-Item des Users (oder Admin).
- Response: Erfolg oder Fehler (`404`, `403`, `400` für Completed).

### POST `/api/invoices/queue/{id}` (Admin)
- Setzt `FAILED` Item auf `PENDING`.
- Fehler: `Only failed items can be retried`, `Queue item not found`.

---

## Sicherheit & Best Practices

- **Rollen**: `withAuth` liefert User und Rolle; Admins dürfen mehr (PUT, Queue-POST, Retry).
- **SevDesk**: Vor jeder Aktion `sevdeskService.isConfigured()` testen; Fehler führen zu Queueing.
- **Uploads**: reichen die gleichen Sicherheitschecks wie in `/api/files`.
- **PDF**: ID-Format wird geprüft (Regex), um Pfadmanipulation zu verhindern.
- **Email**: Versandfehler verhindern nicht den Rechnungseintrag.

---

## Frontend-Verbraucher

- `app/cp/invoices/page.tsx`: Listet Rechnungen, holt Queue-Infos.
- `app/cp/invoices/view/[id]/page.tsx`: Details, PDF-Embed (`/api/invoices/{id}/pdf`), SevDesk-Sync-Buttons.
- `app/cp/components/services/IntegratedManagementSite.tsx`: Zeigt Rechnungsübersicht im Service-Panel.
- Admin-Oberflächen verarbeiten Queue & Rechnungsstatus (nicht vollständig gezeigt).


