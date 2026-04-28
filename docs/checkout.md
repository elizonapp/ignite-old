## Checkout Flow Übersicht

Die Seite `/checkout` ist eine Client-Komponente (React/Next.js) die den mehrstufigen Kaufprozess abbildet. Sie orchestriert den Warenkorb, Rechnungsdaten, Zahlungsart und die finale Bestellung. Der Ablauf ist in fünf Schritte gegliedert:

1. **login** – Nutzer*in meldet sich an oder erstellt ein Konto (`/login?redirect=/checkout` bzw. `/register?...`).
2. **review** – Warenkorbinhalte prüfen und bearbeiten.
3. **billing** – Rechnungsadresse auswählen/erfassen.
4. **payment** – Zahlungsart wählen (Guthaben oder Mollie).
5. **confirmation** – Bestellung final bestätigen und Order auslösen.

Der Fortschritt wird anhand des State `currentStep` (Typ `CheckoutStep`) gesteuert.

---

## Initiale Datenquellen

- **Nutzerprofil**: `GET /api/account/profile`  
  Lädt Nutzerinformationen (Name, E-Mail, Guthaben) und füllt `billingInfo`.
- **Warenkorb**: `GET /api/cart/v2`  
  Liefert `cart` (Items, Subtotal, Setup Fees, Discount). Leerer Warenkorb → Redirect `/`.
- **CSRF**: `useCSRF()` liefert `secureRequest`, das CSRF-Token automatisch setzt.
- **Adressen**: `AddressSelector` lädt/speichert Adressen über `/api/addresses`, `/api/addresses/{id}/default`.

---

## Warenkorb-Logik

- `PUT /api/cart/v2` – Item-Anzahl aktualisieren (ausgenommen Dedicated-Produkte).
- `DELETE /api/cart/v2` (implizit über Menge 0) – Produkt entfernen.
- Preise: `pricingBreakdown` (RAM/CPU/Storage/IPv4-Kosten) wird angezeigt, falls vorhanden.

---

## Rechnungsadresse

- `AddressSelector` ermöglicht Auswahl/Neuanlage von Adressen.
- Falls keine Standardadresse existiert, setzt der Checkout die gewählte Adresse als Default (`POST /api/addresses/{id}/default`).

---

## Zahlungsarten

1. **Guthaben (`balance`)**  
   - Voraussetzung: Guthaben ≥ `cart.totalWithSetup`.  
   - API: `POST /api/payments/balance/create`  
   - Request-Body:
     ```json
     {
       "cart": { "...": "..." },
       "billingInfo": { "...": "..." },
       "discountCode": "SUMMER20"
     }
     ```
   - Erfolgsantwort enthält `redirect` (z. B. `/checkout/success?paymentId=...`).

2. **Externe Zahlungen (Mollie)**  
   - API: `POST /api/payments/mollie/create`  
   - Request-Body analog zu obigem, ergänzt um `returnUrl`, `cancelUrl`.
   - Antwort liefert `payment.checkoutUrl`; Browser wird dorthin weitergeleitet.

Ausgewählte Zahlungsart wird in `selectedPaymentMethod` gehalten. Bei ausreichendem Guthaben erfolgt Auto-Selection auf `balance`, sonst `mollie`.

---

## Bestellung abschließen

- Button „Bestellung aufgeben“ ruft je nach Zahlungsart einen der oben genannten Endpoints im `handlePlaceOrder()` auf.
- Erfolgreiche Zahlungen speichern optional `paymentId` in `localStorage` (genutzt in `/checkout/success` für Statusanzeige).
- Fehlgeschlagene Zahlungen → `alert()` mit Fehlermeldung.

---

## Begleitseiten

- `/checkout/success` – Erfolgsansicht, liest `paymentId` aus Query/Storage.
- `/checkout/cancel` – Abbruchseite für ungültige/abgebrochene Mollie-Sessions.
- `/checkout/confirm` – (sofern vorhanden) zusätzliche Bestätigung/Redirect-Logik.

---

## Sicherheit & Hinweise

- `useCSRF` schützt POST-Anfragen vor CSRF-Angriffen.
- Kritische Preise werden Server-seitig validiert (`/api/cart/v2`, Payment-APIs).
- Debug-Infos (Balance, Cart Total) sind nur in `NODE_ENV=development` sichtbar.
- Dedicated-Produkte können nicht mehrfach bestellt werden (Quantity-Buttons disabled).

---

## Erweiterungsideen

- Validierung/Anzeige von Discount-Codes direkt im Checkout (aktuell nur `discountCode`-State, Backend-Validation via Payment-API).
- Integration weiterer Zahlungsmethoden (z. B. `POST /api/payments/...`).
- Anzeige von Lieferzeiten/Setup-Hinweisen je Produkt.


