$desktop = [Environment]::GetFolderPath("Desktop")
$ws = New-Object -ComObject WScript.Shell

$injectScript = Join-Path $PSScriptRoot "inject.ps1"
$restoreScript = Join-Path $PSScriptRoot "restore.ps1"

$s1 = $ws.CreateShortcut((Join-Path $desktop "Inject Antigravity Video BG.lnk"))
$s1.TargetPath = "powershell.exe"
$s1.Arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$injectScript`""
$s1.WorkingDirectory = $PSScriptRoot
$s1.Description = "Inject Antigravity Studio (Video BG, Effects, Colors & Fonts) into Google Antigravity"
$s1.Save()

$s2 = $ws.CreateShortcut((Join-Path $desktop "Restore Antigravity Original.lnk"))
$s2.TargetPath = "powershell.exe"
$s2.Arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$restoreScript`""
$s2.WorkingDirectory = $PSScriptRoot
$s2.Description = "Restore original Google Antigravity app.asar from backup"
$s2.Save()

Write-Host "Desktop shortcuts created!" -ForegroundColor Green
