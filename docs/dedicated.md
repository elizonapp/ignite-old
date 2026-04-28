## Dedicated Server Landing Page (`/dedicated`)

Die Route `/dedicated` zeigt eine Landing Page für Dedicated-Server-Angebote. Sie nutzt drei Hauptkomponenten:

- `Navbar` (`app/components/Navbar`) – globale Navigation.
- `Header` (`app/components/Header`) – generischer Hero-Bereich, hier mit `productName="Dedicated Server"`.
- `Calculator` (`app/components/dedicated/Calculator`) – Konfigurator für dedizierte Server (Preis/Hardware-Auswahl).
- `Footer` (`app/components/Footer`) – Abschlussbereich mit Links/Kontaktinfo.

### Seitenkomponente

```tsx
export default function Dedicated() {
  return (
    <div className="transition-all">
      <Navbar />
      <Header productName="Dedicated Server" />
      <Calculator />
      <Footer />
    </div>
  );
}
```

### Calculator (Überblick)

Der Konfigurator (`app/components/dedicated/Calculator.tsx`) bietet:

- Auswahl von Servervarianten (CPU, RAM, Storage, Standort).
- Anzeige von Preisbestandteilen (Grundpreis, Setup, Zusatzoptionen).
- Anbindung an Pricing-APIs (z. B. `/api/pricing/calculate`, `/api/pricing/calculate-with-adjustment`) zur Validierung.
- Möglichkeit, ausgewählten Server in den Warenkorb zu legen (`/api/cart/v2`, Aktion `POST`).
- Integration mit Affiliate-/Rabattlogik, falls `discountCode` gesetzt.

> Hinweis: Der genaue UI-/State-Aufbau befindet sich in `Calculator.tsx` (Hooks, Zustand, Events).  
  Änderungen am Pricing-Flow erfordern eventuell Anpassungen an `docs/api-cart.md`, `docs/api-pricing.md`, `docs/api-payments.md`.

### Erweiterungsideen

- Produktvergleiche / Benchmark-Daten hinzufügen.
- Verfügbarkeitsanzeige pro Standort (Schnittstelle zu `/api/products` bzw. Inventar).
- CTA-Buttons, die direkt zur Checkout-Seite mit vorkonfiguriertem Produkt weiterleiten.

### Verwandte Dokumentation

- `docs/checkout.md` – Bestellprozess.
- `docs/api-products.md` – Produktdaten-API (inkl. Dedicated).
- `docs/api-admin-pricing.md` – Admin-Management für VPS-/Dedicated-Produkte.

