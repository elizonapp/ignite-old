#!/bin/bash
# Crontab Setup Script für Elizon Jobs
# Erstellt Crontab-Einträge für alle geplanten Jobs

set -e

# Projekt-Verzeichnis ermitteln
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
JOBS_DIR="$PROJECT_DIR/jobs"

echo "=========================================="
echo "Elizon Crontab Setup"
echo "=========================================="
echo "Projekt-Verzeichnis: $PROJECT_DIR"
echo "Jobs-Verzeichnis: $JOBS_DIR"
echo ""

# Prüfe ob Node.js und npm verfügbar sind
if ! command -v node &> /dev/null; then
    echo "❌ Fehler: Node.js nicht gefunden"
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo "❌ Fehler: npm nicht gefunden"
    exit 1
fi

# Prüfe ob tsx installiert ist
if ! npm list -g tsx &> /dev/null && ! npm list tsx &> /dev/null; then
    echo "⚠️  tsx nicht gefunden, installiere es..."
    npm install -g tsx
fi

# Erstelle temporäre Crontab-Datei
TEMP_CRONTAB=$(mktemp)
crontab -l > "$TEMP_CRONTAB" 2>/dev/null || true

# Entferne alte Elizon-Einträge
sed -i '/# Elizon Jobs/d' "$TEMP_CRONTAB"
sed -i '/jobs\/cleanup-unactivated-users.ts/d' "$TEMP_CRONTAB"
sed -i '/jobs\/billing-tasks.ts/d' "$TEMP_CRONTAB"
sed -i '/jobs\/ovh-sync.ts/d' "$TEMP_CRONTAB"
sed -i '/jobs\/ovh-action-sync.ts/d' "$TEMP_CRONTAB"

# Füge neue Einträge hinzu
echo "" >> "$TEMP_CRONTAB"
echo "# Elizon Jobs" >> "$TEMP_CRONTAB"
echo "# Cleanup inaktivierter Benutzer - täglich um 2:00 Uhr" >> "$TEMP_CRONTAB"
echo "0 2 * * * cd \"$PROJECT_DIR\" && npm run job:cleanup >> \"$PROJECT_DIR/logs/cleanup.log\" 2>&1" >> "$TEMP_CRONTAB"
echo "" >> "$TEMP_CRONTAB"
echo "# Billing Tasks - stündlich" >> "$TEMP_CRONTAB"
echo "0 * * * * cd \"$PROJECT_DIR\" && npm run job:billing >> \"$PROJECT_DIR/logs/billing.log\" 2>&1" >> "$TEMP_CRONTAB"
echo "" >> "$TEMP_CRONTAB"
echo "# OVH Sync - täglich um 3:00 Uhr" >> "$TEMP_CRONTAB"
echo "0 3 * * * cd \"$PROJECT_DIR\" && npm run job:ovh-sync >> \"$PROJECT_DIR/logs/ovh-sync.log\" 2>&1" >> "$TEMP_CRONTAB"
echo "" >> "$TEMP_CRONTAB"
echo "# OVH Action Sync - alle 30 Sekunden" >> "$TEMP_CRONTAB"
echo "* * * * * cd \"$PROJECT_DIR\" && npm run job:ovh-action-sync >> \"$PROJECT_DIR/logs/ovh-action-sync.log\" 2>&1" >> "$TEMP_CRONTAB"
echo "* * * * * sleep 30; cd \"$PROJECT_DIR\" && npm run job:ovh-action-sync >> \"$PROJECT_DIR/logs/ovh-action-sync.log\" 2>&1" >> "$TEMP_CRONTAB"

# Erstelle Logs-Verzeichnis
mkdir -p "$PROJECT_DIR/logs"

# Installiere neue Crontab
crontab "$TEMP_CRONTAB"
rm "$TEMP_CRONTAB"

echo "✅ Crontab erfolgreich konfiguriert!"
echo ""
echo "Aktive Crontab-Einträge:"
echo "----------------------------------------"
crontab -l | grep -A 1 "# Elizon Jobs" || echo "Keine Einträge gefunden"
echo ""
echo "Logs werden in $PROJECT_DIR/logs/ gespeichert"

