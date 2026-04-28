## Überblick

Der Endpoint `/api/admin/settings` ermöglicht Administrator:innen, System-Settings zu lesen, zu bearbeiten und neue Einträge anzulegen. Alle Routen sind mit `withAdmin` abgesichert.

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/api/admin/settings` | Listet sichtbare Settings (optional gefiltert nach Kategorie). |
| PUT | `/api/admin/settings` | Aktualisiert mehrere Settings in einem Request. |
| POST | `/api/admin/settings` | Legt einen neuen Settings-Eintrag an. |

---

## GET `/api/admin/settings`

- Query-Parameter:
  - `category` (optional): Filter nach Kategorienamen.
- Liest `visible: true`-Settings aus `prisma.setting`.
- Gibt Settings nach Kategorie gruppiert zurück:
```json
{
  "settings": {
    "VPS Configuration": [
      { "key": "vps.min_ram", "value": "1", "type": "NUMBER", "...": "..." }
    ],
    "Billing Configuration": [...]
  },
  "categories": ["Billing Configuration", "VPS Configuration", ...]
}
```
- Fehler → HTTP 500.

---

## PUT `/api/admin/settings`

- **Body**:
```json
{
  "settings": [
    { "key": "vps.max_ram", "value": 64 },
    { "key": "billing.invoice_due_days", "value": 21 }
  ]
}
```
- Validierungsablauf:
  1. Lädt jeden Setting-Datensatz (`prisma.setting.findUnique`).
  2. Prüft Wert gegen Typ (`NUMBER`, `BOOLEAN`, `STRING`, `JSON`, `SELECT`, `MULTISELECT`) und Grenzen `min/max`.
  3. JSON-Werte werden geparst und validiert (z. B. Templates per `isValidTemplateStructure`).
  4. Bei ungültigem Wert → Antwort `400`.
- Erfolgreiche Updates werden gesammelt (`Promise.all`); Antwort enthält Anzahl (`${updates.length} Einstellungen ...`).

---

## POST `/api/admin/settings`

- **Body** (Pflichtfelder `key`, `type`, `category`, `label`):
```json
{
  "key": "system.maintenance_mode",
  "value": "false",
  "type": "BOOLEAN",
  "category": "System Configuration",
  "label": "Maintenance Mode",
  "description": "Enable maintenance mode",
  "min": null,
  "max": null,
  "options": null,
  "required": true,
  "visible": true
}
```
- Verhindert Duplikate (gleicher `key` → HTTP 409).
- Speichert Datensatz (`prisma.setting.create`), `options` werden als JSON gespeichert (falls vorhanden).
- Antwort:
```json
{
  "message": "Einstellung erfolgreich erstellt",
  "setting": { "key": "...", "value": "...", "...": "..." }
}
```

---

## Validierungslogik

- `validateSettingValue(value, setting)`:
  - `NUMBER`: prüft numerisch + min/max.
  - `BOOLEAN`: `Boolean(value)`.
  - `STRING`: length min/max.
  - `JSON`: `JSON.parse`, optional Strukturvalidierung (z. B. bei Template-Settings).
  - `SELECT`/`MULTISELECT`: Value(s) müssen in `setting.options` enthalten sein.
- Fehler bei Validierung führen zu Abbruch (keine teilweisen Updates).

---

## Hinweise

- `visible=false`-Settings werden aus GET-Ergebnissen gefiltert; Admins können sie dennoch über PUT aktualisieren (sofern Schlüssel bekannt).
- Nach Settings-Änderungen sollten abhängige Services (z. B. `pricingService`, `SettingsService` Consumer) einen Reload ausführen, sofern erforderlich.

