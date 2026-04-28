## Control Panel Übersicht (`/cp`)

Der Pfad `/cp` enthält das Kunden- und Admin-Control-Panel der Anwendung. Es handelt sich um eine Next.js-App (Pages im Ordner `app/cp/`) mit clientseitigen Hooks und wiederverwendbaren Komponenten. Die Navigation erfolgt über eine Sidebar/Topbar (`CPNavbar`, `Sidebar` im Komponentenordner).

### Hauptstruktur

- `app/cp/page.tsx` – Entry-Point (Dashboard/Übersicht je nach Rolle).
- Auth-Seiten: `login`, `logout`, `signup`, `password-reset`, `verify-email`.
- Kundenbereiche:
  - `account/*` – Profil, Adressen, Guthaben, Affiliate, Verifizierung.
  - `services/*` – Service-Übersicht, Verwaltung (`manage/[id]`), Neubestellungen.
  - `invoices/*` – Rechnungsübersicht & Einzelansicht.
  - `ip/page.tsx` – IP-Management.
  - `support/*` – Tickets erstellen/ansehen, Versicherungsclaims.
- Adminbereiche (`app/cp/admin/*`):
  - `dashboard` – Kennzahlen & Statistiken.
  - `users`, `services`, `orders`, `invoices`, `products`, `pricing`, `price-adjustments`.
  - `verification`, `insurance-claims`, `deletion-requests`, `affiliate`.
  - `proxmox`, `proxmox-diagnostics`, `ip` – Infrastrukturverwaltung.
  - `settings`, `statistics`, `debug`.

### Wichtige Komponenten & Hooks

- `app/cp/components/*` – UI-Bausteine:
  - `layout/*` (Breadcrumbs, Sidebar, Responsive Layout).
  - `navigation/*` (Suche, Quick-Actions, Dropdowns).
  - `services/*` (Service-Kacheln, Permission-Modal).
  - `AccountBar`, `SystemAlerts`, `PaymentModal`, diverse Modals (z. B. `CreateVPSProductModal`).
- `app/cp/hooks/useApiData.ts` & `usePageData.ts` – Standard-Hooks, um Daten mit Loading/Error-States aus REST-Endpunkten zu laden.
- `app/cp/components/ui/*` – generische UI-Elemente (`Button`, `Card`, `DataTable`, `Modal`, `StatCard` etc.).

### Daten- & API-Anbindung

Die CP-Seiten konsumieren primär die zuvor dokumentierten REST-APIs unter `/api/...`. Beispiele:

- Account-Verwaltung (`/api/account/*`, `/api/addresses`, `/api/account/transactions` …).
- Services (`/api/services`, `/api/services/[id]`, `/api/services/[id]/permissions`).
- Admin-APIs (`/api/admin/users`, `/api/admin/services`, `/api/admin/orders`, …).
- Zahlungen (`/api/payments/mollie/*`, `/api/payments/balance/*`).
- Support (`/api/support/tickets`, `/api/admin/tickets`).

Die meisten Seiten nutzen `fetch`/`useEffect` oder benutzerdefinierte Hooks (`useApiData`) zur Datenbeschaffung. Mutationen laufen über Buttons/Forms, die die entsprechenden API-Endpunkte ansprechen (z. B. Modals in `components`).

### Layout & Navigation

- `CPLayout` (Wrapper) kombiniert Sidebar + Hauptinhalt.
- `CPNavbar` zeigt Nutzerinformationen, Alerts, Suche.
- `SystemAlerts` rendert Benachrichtigungen (z. B. Abmahnungen, Limitwarnungen).
- `AddressSelector`, `ServicePermissions`, `TableList`, `DataTable` sorgen für wiederkehrende Patterns.

### Admin-spezifische Modals

Der Admin-Bereich nutzt zahlreiche Modals zur Bearbeitung, z. B.:

- `CreateVPSProductModal`, `CreateDedicatedProductModal` – erstellen Prox-Produkte (Verknüpfung zu `/api/admin/pricing`, `/api/admin/products`).
- `AdminOrderViewModal`, `AdminServiceViewModal`, `AdminDeletionRequestModal`.
- `InsuranceClaimModal`, `AffiliateRequestModal`, `PaymentModal`.

### Styling & Icons

- TailwindCSS-Klassen für Layout und Farbschema (`bg-gray-800`, `text-indigo-400` etc.).
- Icons: `@heroicons/react`, `CheckCircleIcon`, `ArrowLeftIcon` usw.

### Erweiterung & Tests

- Neue Seiten im CP sollten im passenden Unterordner erstellt und am Sidebar/Navigation registriert werden (`components/navigation`).
- Für API-Änderungen: entsprechende CP-Seite/Hook anpassen, Error-Handling & Loading-States bereitstellen.
- Admin-Bereich hat oft Debug-Komponenten (z. B. `proxmox-diagnostics`), die nur in Dev-Umgebung relevant sind.

Diese Datei dient als Ausgangspunkt; für konkrete Workflows (Checkout, Admin-APIs etc.) existieren spezifische Dokumentationen (`docs/checkout.md`, `docs/admin/api-admin-*.md`, `docs/api-*.md`).

