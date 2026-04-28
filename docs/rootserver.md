## Rootserver Landing Page (`/rootserver`)

Die Route `/rootserver` präsentiert das Angebot für virtuelle Rootserver (VPS). Sie setzt sich analog zur VPS-Landingpage zusammen:

- `Navbar` (`app/components/Navbar`) – globale Navigation.
- `Header` (`app/components/Header`) – hier als `VPSHeader` mit `productName="Rootserver"`.
- `VPSCalculator` (`app/components/vps/Calculator`) – Konfigurator für VPS/Rootserver.
- `Footer` (`app/components/Footer`) – allgemeiner Footer.

### Seitenaufbau

```tsx
export default function VServer() {
  return (
    <div className="transition-all">
      <Navbar />
      <VPSHeader productName="Rootserver" />
      <VPSCalculator SOLD_OUT={false} ONLY_SSD={false} NVME={false} />
      <Footer />
    </div>
  );
}
```

### VPSCalculator

Der Konfigurator (`app/components/vps/Calculator.tsx`):

- Stellt Optionen für CPU-Familie, RAM, Storage, IPv4, Standort, Virtualisierung bereit.
- Parameter:
  - `SOLD_OUT` – deaktiviert Bestellschaltflächen (hier `false`).
  - `ONLY_SSD` / `NVME` – steuert verfügbare Storage-Typen.
- Nutzt Preisberechnungs-APIs (`/api/pricing/calculate`, `/api/pricing/calculate-with-adjustment`) und Warenkorb-Schnittstellen (`/api/cart/v2`).
- Zeigt detaillierte Preisaufschlüsselung (RAM-/CPU-/Storage-Kosten) und Produktverfügbarkeit.

### Daten- & API-Integration

- Produktdaten: `/api/products` (Filter `type=VPS`) liefert Konfigurations- und Feature-Infos.
- Dynamische Optionen: `/api/config/options` für CPU-/Storage-Varianten, IPv4-Zusatzpreise.
- Preisvalidierung: `pricingService` auf Server-Seite (siehe `docs/api-pricing.md`).
- Checkout-Flow: ergänzt Warenkorb (`/api/cart/v2`), leitet zu `/checkout` weiter (siehe `docs/checkout.md`).

### Erweiterungsmöglichkeiten

- Promo-Banner (Rabattcodes, saisonale Angebote).
- Vergleichstabelle VPS vs. Dedicated.
- Load-Balancer/Backup-Optionen direkt im Calculator.

### Weitere Referenzen

- `docs/dedicated.md` – Dedicated-Landingpage & Kalkulator.
- `docs/api-products.md`, `docs/api-cart.md`, `docs/api-pricing.md` – technische APIs.
- `docs/checkout.md` – Bestellprozess nach Konfiguration.

