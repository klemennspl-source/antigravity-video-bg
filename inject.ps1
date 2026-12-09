$ErrorActionPreference = "Stop"

$resourcesDir = "$env:LOCALAPPDATA\Programs\antigravity\resources"
$appExe = "$env:LOCALAPPDATA\Programs\antigravity\Antigravity.exe"
$asarPath = Join-Path $resourcesDir "app.asar"
$backupPath = Join-Path $resourcesDir "app.asar.bak"
$hashFile = Join-Path $resourcesDir "app.asar.patched.sha256"
$unpackedPath = Join-Path $resourcesDir "app.asar.unpacked"
$workDir = Join-Path $env:TEMP "agy_bg_patch"
$extractDir = Join-Path $workDir "extracted"
$patchScript = Join-Path $PSScriptRoot "patch.js"

Write-Host "=== Google Antigravity Studio v6 Injector ===" -ForegroundColor Cyan

if (-not (Test-Path $asarPath)) {
    throw "Antigravity app.asar not found at: $asarPath"
}

Write-Host "[1/5] Stopping Google Antigravity..."
Get-Process -Name "Antigravity" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

# SHA-256 Update Guard: detect if Antigravity auto-updated app.asar since last patch
$curHash = (Get-FileHash -Path $asarPath -Algorithm SHA256).Hash
if (-not (Test-Path $backupPath)) {
    Write-Host "[2/5] Creating clean backup app.asar.bak..."
    Copy-Item -Path $asarPath -Destination $backupPath -Force
} elseif (Test-Path $hashFile) {
    $lastPatchedHash = (Get-Content -Path $hashFile -Raw).Trim()
    if ($lastPatchedHash -and ($lastPatchedHash -ne $curHash)) {
        Write-Host "[2/5] Antigravity update detected! Refreshing app.asar.bak from new version..." -ForegroundColor Yellow
        Copy-Item -Path $asarPath -Destination $backupPath -Force
    } else {
        Write-Host "[2/5] Using existing clean app.asar.bak as base."
    }
} else {
    Write-Host "[2/5] Using existing app.asar.bak as base."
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

Write-Host "[4/5] Building & injecting Antigravity Studio v6..."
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
$patchedHash = (Get-FileHash -Path $asarPath -Algorithm SHA256).Hash
Set-Content -Path $hashFile -Value $patchedHash -NoNewline -Encoding ASCII

Remove-Item -Path $workDir -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "Done! Starting Google Antigravity..." -ForegroundColor Green
Start-Process $appExe
