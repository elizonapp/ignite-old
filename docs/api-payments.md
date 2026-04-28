## Überblick

Die Zahlungs-API deckt Checkout-Prozesse (Mollie), Guthaben-Aufladungen sowie Balance-Zahlungen ab. Sie besteht aus mehreren Endpunkten, die jeweils bestimmte Schritte im Zahlungs- oder Fulfillment-Workflow abbilden.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| POST | `/api/payments/mollie/create` | Startet regulären Checkout bei Mollie. |
| POST | `/api/payments/mollie/balance` | Startet Guthaben-Aufladung über Mollie. |
| GET | `/api/payments/mollie/status` | Prüft Zahlungsstatus (authentifiziert). |
| POST | `/api/payments/mollie/process-balance` | Erzwingt Balance-Aufladung nach erfolgreicher Mollie-Zahlung. |
| POST | `/api/payments/mollie/webhook` | Mollie-Webhooks (Zahlungsstatus & Fulfillment). |
| GET | `/api/payments/public-status` | Öffentlicher Status-Endpunkt für Checkout/Sucess-Seiten. |
| POST | `/api/payments/balance/create` | Bezahlung per internem Guthaben (kein PSP). |
| POST | `/api/payments/webhook` | Generischer Webhook (derzeit für Mollie, legacy). |

Alle Endpunkte validieren Benutzer bzw. Signaturen und interagieren mit Prisma-Tabellen (`transaction`, `service`, `order`, `invoice`, `user`, …).

---

## Checkout mit Mollie

### POST `/api/payments/mollie/create`
- **Auth**: `getUserFromSession`.
- **Body**: `{ cart, billingInfo, discountCode?, returnUrl?, cancelUrl? }`.
- Validiert:
  - Dedizierte Produkte nur einmal (`quantity === 1`).
  - Rechnungsinformationen via `InputValidator.validateBillingInfo`.
- Erstellung:
  1. Berechnet Betrag (`cart.totalWithSetup`).
  2. Baut `metadata` (`userId`, `orderType: 'checkout'`).
  3. Erstellt Mollie-Payment (`mollieService.createPayment`, optionale Webhook-URL).
  4. Aktualisiert Redirect-URL (`?paymentId=`).
  5. Persistiert `transaction` (status `PENDING`, `reference` = Mollie `id`).
  6. Legt pro Cart-Item `service` mit Status `PENDING` an (exkl. Proxmox Provisioning; dedicated bleibt pending).

**Response**
```json
{
  "success": true,
  "payment": {
    "id": "tr_123",
    "checkoutUrl": "https://www.mollie.com/checkout/...",
    "status": "open",
    "amount": { "value": "199.99", "currency": "EUR" }
  },
  "paymentId": "tr_123"
}
```

### POST `/api/payments/mollie/balance`
- Für Guthaben-Aufladungen (`orderType: 'balance_topup'`).
- **Body**: `{ amount, description?, returnUrl?, cancelUrl? }`.
- Betrag 5–250 € (wird clientseitig geprüft, Status-Route validiert erneut).
- Speichert `transaction` (PENDING) mit Beschreibung `Guthaben-Aufladung`.

### GET `/api/payments/mollie/status`
- Authentifiziert.
- **Query**: `paymentId`.
- Rate-Limit: maximal 10 Statusabfragen/5 Minuten pro User.
- Holt `transaction`, ermittelt Services (`status: PENDING`).
- Lädt vom Mollie-API die aktuelle Zahlung; mappt Mollie-Status → interne (`COMPLETED`, `FAILED`, …).
- *Spezialfall Guthaben-Aufladung*: Validiert `metadata.orderType`, Beschreibung, Betrag, Besitzer, nutzt DB-Transaktion um Balance zu erhöhen und `transaction.status = COMPLETED`.
- Antwort enthält Services & Payment-Details.

### POST `/api/payments/mollie/process-balance`
- Authentifiziert.
- **Body**: `{ paymentId }`.
- Dient als manuelles Reprocessing einer bezahlten Guthaben-Aufladung.
- Rate-Limit: höchstens 5 Anfragen/10 Minuten.
- Prüft auf `metadata.orderType === 'balance_topup'`, `transaction.description` etc.
- Fügt Guthaben hinzu und verschickt Bestätigungs-E-Mail.

### POST `/api/payments/mollie/webhook`
- Von Mollie aufgerufen.
- Body: `{ id: <paymentId> }`.
- Holt Payment, findet `transaction`, setzt Status entsprechend.
- Aufteilung nach `orderType`:
  - `balance_topup`: ruft `handleBalanceTopupSuccess/Failure/Cancellation`; erhöht Guthaben, informiert Nutzer.
  - Sonstige (`checkout`): Aktiviert Services, provisioniert VPS (Proxmox), erstellt Orders für Dedicated Server, sendet Mails.
- Dedizierte Server → Produktstatus `SOLD_OUT`, Order `PENDING`.

---

## Öffentlicher Zahlungsstatus

### GET `/api/payments/public-status`
- **Query**: `paymentId`, optional `provider=mollie`.
- Sucht `transaction` (über `reference` oder `id`).
- Versucht externen Status (Mollie) nur, wenn Referenz `tr_`.
- Aktualisiert `transaction.status` bei Änderungen.
- Bei `COMPLETED`: sorgt dafür, dass Services aktiviert / Orders erstellt werden (ähnlich Webhook).
- Antwort enthält Payment + zugehörige Services.

---

## Guthaben-Zahlung (ohne PSP)

### POST `/api/payments/balance/create`
- Authentifiziert.
- **Body**: `{ cart, billingInfo, discountCode? }`.
- Ablauf:
  1. Prüft dedizierte Mengen = 1, Produktverfügbarkeit.
  2. Prüft Benutzer-Guthaben (min. Gesamtbetrag).
  3. Reduziert `user.balance`, legt `transaction` (PAYMENT, `COMPLETED`), erstellt Services (DEDICATED: markiert Produkt SOLD_OUT & Order PENDING, sendet Mails).
  4. Erstellt Invoice via `BillingService.createInvoiceForService`, markiert sofort `PAID`.
  5. Loggt Aktivitäten & sendet Bestätigungen.
- Antwort enthält Paymentdaten und neue Services.

---

## Generischer Webhook (Legacy)

### POST `/api/payments/webhook?provider=mollie`
- Erwartet `mollie-signature` Header (nur Format-Check).
- Body wird als Text geparst; ruft `handleMollieWebhook`.
- **Hinweis**: Der dedizierte `mollie/webhook` Endpoint ist umfassender. Dieser Endpoint ist legacy und sollte entsprechend abgesichert werden (TODO: Signaturprüfung).

---

## Sicherheitsaspekte

- Authentifizierung über `getUserFromSession`/`withAuth`.
- Dedizierte Validierungen:
  - Dedizierte Server nur quantity 1.
  - Rechnungsdaten & Dateitypen.
  - Balance-Aufladungen: Betrag 5–250€, Abgleich `metadata` vs. `transaction`.
- Webhooks prüfen:
  - Besitzer des `transaction`.
  - OrderType Abgleich, Impact (Balance, Services).
- Rate-Limit: Status/Process-Balance begrenzen per Datenbankabfrage.
- Proxmox-Bereitstellung nur bei konfigurierten Datacentern; Fehler führen zu Status `FAILED`.

---

## Frontend-Verbraucher & Flows

- **Checkout**: `app/checkout/page.tsx` → `mollie/create` → Redirect to Mollie → `public-status` / `success`.
- **Balance-Aufladung**: `app/cp/account/addfund/page.tsx` → `mollie/balance`, `mollie/status`, `mollie/process-balance`.
- **Guthaben-Zahlung**: `app/api/payments/balance/create` über Checkout bei vorhandenen Funds.
- **Webhook**: Mollie ruft `/api/payments/mollie/webhook`; Proxmox/Orders werden automatisiert verwaltet.

Weitere Services (Invoices, Services, Orders) reagieren auf Zahlungsstatus (siehe `docs/api-invoices.md`, `BillingService`, `ActivityLogger`).


