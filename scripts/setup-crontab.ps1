# Crontab Setup Script für Elizon Jobs (Windows)
# Für Windows mit Task Scheduler

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir
$JobsDir = Join-Path $ProjectDir "jobs"
$LogsDir = Join-Path $ProjectDir "logs"

Write-Host "=========================================="
Write-Host "Elizon Task Scheduler Setup (Windows)"
Write-Host "=========================================="
Write-Host "Projekt-Verzeichnis: $ProjectDir"
Write-Host "Jobs-Verzeichnis: $JobsDir"
Write-Host ""

# Prüfe ob Node.js verfügbar ist
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Fehler: Node.js nicht gefunden" -ForegroundColor Red
    exit 1
}

# Prüfe ob npm verfügbar ist
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Fehler: npm nicht gefunden" -ForegroundColor Red
    exit 1
}

# Erstelle Logs-Verzeichnis
New-Item -ItemType Directory -Force -Path $LogsDir | Out-Null

Write-Host "Erstelle geplante Tasks..."
Write-Host ""

# Funktion zum Erstellen von Tasks
function Register-ElizonTask {
    param(
        [string]$TaskName,
        [string]$JobScript,
        [object]$Trigger,
        [string]$Description
    )
    
    # Entferne existierenden Task falls vorhanden
    $existingTask = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
    if ($existingTask) {
        Write-Host "⚠️  Entferne existierenden Task: $TaskName"
        Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
    }
    
    # Erstelle Task-Action mit npm run
    $npmPath = (Get-Command npm).Source
    if (-not $npmPath) {
        $npmPath = "npm"
    }
    
    $Action = New-ScheduledTaskAction -Execute $npmPath -Argument "run $JobScript" -WorkingDirectory $ProjectDir
    
    # Erstelle Task-Settings
    $Settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
    
    # Erstelle Principal
    $Principal = New-ScheduledTaskPrincipal -UserId "$env:USERNAME" -LogonType Interactive -RunLevel Highest
    
    # Registriere Task
    try {
        Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Principal $Principal -Settings $Settings -Description $Description | Out-Null
        Write-Host "✅ Task erstellt: $TaskName"
        return $true
    } catch {
        Write-Host "❌ Fehler beim Erstellen von $TaskName : $_" -ForegroundColor Red
        return $false
    }
}

# Cleanup inaktivierter Benutzer (täglich um 2:00 Uhr)
$cleanupTrigger = New-ScheduledTaskTrigger -Daily -At 2am
Register-ElizonTask -TaskName "Elizon-Cleanup" -JobScript "job:cleanup" -Trigger $cleanupTrigger -Description "Cleanup inaktivierter Benutzer - täglich um 2:00 Uhr"

# Billing Tasks (stündlich)
$billingTrigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(5) -RepetitionInterval (New-TimeSpan -Hours 1) -RepetitionDuration (New-TimeSpan -Days 9999)
Register-ElizonTask -TaskName "Elizon-Billing" -JobScript "job:billing" -Trigger $billingTrigger -Description "Billing Tasks - stündlich"

# OVH Sync (täglich um 3:00 Uhr)
$ovhSyncTrigger = New-ScheduledTaskTrigger -Daily -At 3am
Register-ElizonTask -TaskName "Elizon-OVH-Sync" -JobScript "job:ovh-sync" -Trigger $ovhSyncTrigger -Description "OVH Sync - täglich um 3:00 Uhr"

# OVH Action Sync (alle 30 Sekunden)
$ovhActionTrigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddSeconds(30) -RepetitionInterval (New-TimeSpan -Seconds 30) -RepetitionDuration (New-TimeSpan -Days 9999)
Register-ElizonTask -TaskName "Elizon-OVH-Action-Sync" -JobScript "job:ovh-action-sync" -Trigger $ovhActionTrigger -Description "OVH Action Sync - alle 30 Sekunden"

Write-Host ""
Write-Host "✅ Task Scheduler Setup abgeschlossen!"
Write-Host ""
Write-Host "Aktive Tasks:"
Write-Host "----------------------------------------"
Get-ScheduledTask -TaskName "Elizon-*" | Format-Table TaskName, State, @{Name="NextRunTime";Expression={$_.NextRunTime}} -AutoSize
Write-Host ""
Write-Host "Logs werden in $LogsDir gespeichert"

