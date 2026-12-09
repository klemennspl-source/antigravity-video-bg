$ErrorActionPreference = "Stop"

$resourcesDir = "$env:LOCALAPPDATA\Programs\antigravity\resources"
$appExe = "$env:LOCALAPPDATA\Programs\antigravity\Antigravity.exe"
$asarPath = Join-Path $resourcesDir "app.asar"
$backupPath = Join-Path $resourcesDir "app.asar.bak"
$unpackedPath = Join-Path $resourcesDir "app.asar.unpacked"
$workDir = Join-Path $env:TEMP "agy_bg_patch"
$extractDir = Join-Path $workDir "extracted"
$patchScript = Join-Path $PSScriptRoot "patch.js"

Write-Host "=== Google Antigravity Video Background Injector ===" -ForegroundColor Cyan

if (-not (Test-Path $asarPath)) {
    throw "Antigravity app.asar not found at: $asarPath"
}

$filmDesktop = Join-Path ([Environment]::GetFolderPath("Desktop")) "film.mp4"
$filmHome = Join-Path $env:USERPROFILE "AntigravityBG\film.mp4"
$filmLocal = Join-Path $PSScriptRoot "film.mp4"
if (-not (Test-Path $filmDesktop) -and -not (Test-Path $filmHome) -and -not (Test-Path $filmLocal)) {
    Write-Host "WARNING: film.mp4 not found yet!" -ForegroundColor Yellow
    Write-Host "Place your video as 'film.mp4' on Desktop or in: $PSScriptRoot" -ForegroundColor Yellow
}

Write-Host "[1/5] Stopping Google Antigravity..."
Get-Process -Name "Antigravity" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

if (-not (Test-Path $backupPath)) {
    Write-Host "[2/5] Creating backup app.asar.bak..."
    Copy-Item -Path $asarPath -Destination $backupPath -Force
} else {
    Write-Host "[2/5] Using existing app.asar.bak as clean base."
}

Write-Host "[3/5] Extracting app.asar..."
if (Test-Path $workDir) {
    Remove-Item -Path $workDir -Recurse -Force
}
New-Item -ItemType Directory -Path $workDir -Force | Out-Null

$tempAsar = Join-Path $workDir "app.asar"
$tempUnpacked = Join-Path $workDir "app.asar.unpacked"
Copy-Item -Path $backupPath -Destination $tempAsar -Force
if (Test-Path $unpackedPath) {
    Copy-Item -Path $unpackedPath -Destination $tempUnpacked -Recurse -Force
}

npx --yes @electron/asar extract $tempAsar $extractDir
if ($LASTEXITCODE -ne 0) {
    throw "Failed to extract app.asar"
}

Write-Host "[4/5] Patching customScheme.js and preload.js..."
node $patchScript $extractDir $PSScriptRoot
if ($LASTEXITCODE -ne 0) {
    throw "Failed to patch files"
}

Write-Host "[5/5] Repacking app.asar..."
$newAsar = Join-Path $workDir "app_patched.asar"
npx --yes @electron/asar pack $extractDir $newAsar --unpack "**/node_modules/chrome-devtools-mcp/**"
if ($LASTEXITCODE -ne 0) {
    throw "Failed to pack app.asar"
}

Copy-Item -Path $newAsar -Destination $asarPath -Force
Remove-Item -Path $workDir -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "Done! Starting Google Antigravity..." -ForegroundColor Green
Start-Process $appExe
