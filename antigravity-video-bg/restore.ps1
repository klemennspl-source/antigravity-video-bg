$ErrorActionPreference = "Stop"

$resourcesDir = "$env:LOCALAPPDATA\Programs\antigravity\resources"
$appExe = "$env:LOCALAPPDATA\Programs\antigravity\Antigravity.exe"
$asarPath = Join-Path $resourcesDir "app.asar"
$backupPath = Join-Path $resourcesDir "app.asar.bak"

Write-Host "=== Restoring Original Google Antigravity ===" -ForegroundColor Yellow

if (-not (Test-Path $backupPath)) {
    Write-Host "ERROR: Backup file app.asar.bak not found!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "[1/3] Stopping Google Antigravity..."
Get-Process -Name "Antigravity" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

Write-Host "[2/3] Restoring app.asar from backup..."
Copy-Item -Path $backupPath -Destination $asarPath -Force

Write-Host "[3/3] Starting Google Antigravity..." -ForegroundColor Green
Start-Process $appExe
