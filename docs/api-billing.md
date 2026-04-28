## Überblick

Der Namensraum `/api/billing` enthält aktuell einen zentralen Cron-Endpunkt, der zyklisch die gesamte Abrechnung orchestriert. Er wird nicht vom regulären Frontend aufgerufen, sondern von einem geplanten Job (z. B. GitHub Actions, Vercel Cron, Systemd Timer). Für interne Entwickler ist wichtig:

- Zugriff ausschließlich über einen Secret Header (`Authorization: Bearer <CRON_SECRET>`).
- Verarbeitet Rechnungs-Queues, generiert wiederkehrende Rechnungen, überwacht Mahnläufe und aktualisiert Service-Status.
- Greift auf `BillingService` und `InvoiceQueueService` aus `lib/` zu.

### Sicherheitsanforderungen
- Setze `CRON_SECRET` als Umgebungsvariable; in Entwicklung fallback `dev-secret`.
- Cron-Aufrufe sollten aus vertrauenswürdigen Netzwerken erfolgen; keine öffentliche Dokumentation des Secrets.

---

## Endpoint-Katalog

| Methode | Pfad | Beschreibung | Authentifizierung |
|---------|------|--------------|--------------------|
| POST | `/api/billing/cron` | Führt Abrechnungs-Job aus (Invoice-Queue, Mahnungen, Wiederkehrende Rechnungen). | `Authorization: Bearer ${CRON_SECRET}` |

---

## Detailbeschreibung & Beispiel-Request

### `POST /api/billing/cron`

1. **Auth-Check**  
   Vergleicht HTTP-Header `Authorization` mit `Bearer ${CRON_SECRET}`; bei Nichtübereinstimmung `401`.
2. **Invoice Queue**  
   `InvoiceQueueService.processQueue()` holt aus `invoiceQueue`-Tabelle offene Einträge und versucht, diese in SevDesk (sofern konfiguriert) sowie in der lokalen DB als Rechnungen anzulegen. Rückgabewerte: `processed`, `failed`.
3. **Überfällige Rechnungen**  
   `BillingService.checkOverdueInvoices()` markiert alte Rechnungen als `CANCELLED` oder `OVERDUE`, sperrt/abläuft Services und sendet Mahnungen.
4. **Wiederkehrende Rechnungen**  
   `BillingService.generateRecurringInvoices()` erzeugt Folge-Rechnungen für Services mit `autoRenew = true` und aktualisiert `expiresAt`.
5. **Antwort**  
   Bei Erfolg: `{ success: true, message, queueResult, timestamp }`; bei Fehler: `{ error, details }` + HTTP 500.

```json
{
  "method": "POST",
  "url": "/api/billing/cron",
  "headers": {
    "Authorization": "Bearer <CRON_SECRET>",
    "Content-Type": "application/json"
  },
  "body": {}
}
```

---

## Interne Services

- `lib/billing.ts` (`BillingService`):
  - `createInvoiceForService`: Erstellt Rechnungen inkl. optionalem SevDesk-Sync und Versand per Mail.
  - `processInvoicePayment`: Markiert Rechnungen als bezahlt, aktiviert Services.
  - `checkOverdueInvoices`: Setzt Statuswechsel, storniert Services, verschickt Mahnungen.
  - `generateRecurringInvoices`: Automatische Fakturierung für laufende Services.
  - `canCancelService`: Prüft Storno-Fristen (z. B. Dedicated Server ≥ 7 Tage vorher).

- `lib/invoiceQueue.ts` (`InvoiceQueueService`):
  - `queueInvoice`: Schreibt Rechnungsdaten in Warteschlange (wenn externe Systeme down sind).
  - `processQueue`: Holt bis zu 10 Pending-Einträge, erstellt SevDesk-/lokale Rechnungen, setzt Status.
  - `testSevDeskConnection`, `retryQueueItem`, `cancelQueuedInvoice`, `getQueueStats`.

---

## Einsatz / Operations

- **Cron-Frequenz**: Empfohlen stündlich (`0 * * * *`). Muss mit Service-Verlängerung und Mahnlogik abgestimmt werden.
- **Monitoring**: Logs prüfen (z. B. CloudWatch, Vercel Logs). Fehlerausgaben enthalten `queueResult.failed` sowie interne Errors.
- **SevDesk-Abhängigkeit**: Falls `sevdeskService.isConfigured()` `false`, werden Queue-Einträge übersprungen; Cron kann trotzdem sinnvoll weiterlaufen (z. B. für Mahnlogik).
- **Retry-Mechanismus**: Queue-Items besitzen `maxRetries` (Standard: 5). Nach Erreichen wird Status `FAILED` → manuelles `retryQueueItem` erforderlich.

---

## Fehlerbilder

- `401 Nicht autorisiert`: Falsches oder fehlendes `CRON_SECRET`.
- `500 Abrechnungs-Cron-Job fehlgeschlagen`: Unerwarteter Fehler in Queue-/Billing-Service; Details stehen im `details`-Feld sowie Server-Logs.
- `queueResult.failed > 0`: Einige Rechnungen konnten nicht erstellt werden; `invoiceQueue`-Tabelle prüfen.

---

## Weiterführende Ressourcen

- `docs/prisma.md` – Datenbank-Setup (Rechnungen, Services).
- `docs/middleware-auth.md` – Allgemeine Sicherheit (Rate Limiting, CSRF).
- Quellcode: `app/api/billing/cron/route.ts`, `lib/billing.ts`, `lib/invoiceQueue.ts`.


