# Capture one screenshot from the connected Android phone.
#
#   powershell -ExecutionPolicy Bypass -File scripts\capture-phone-screenshot.ps1 -Name 01-login
#
# The PNG is written to docs\screenshots\mobile\<Name>.png and can be embedded in
# PROJECT_DOCUMENTATION.md section 6.2.

param(
    [Parameter(Mandatory = $true)]
    [string]$Name,

    [string]$Adb = "C:\Android\Sdk\platform-tools\adb.exe",

    [string]$OutDir = "docs\screenshots\mobile"
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path $Adb)) {
    throw "adb was not found at $Adb. Set -Adb to your platform-tools path."
}

$state = & $Adb get-state 2>&1
if ($LASTEXITCODE -ne 0 -or $state -notmatch 'device') {
    throw "No device is connected. Enable USB debugging and check 'adb devices'."
}

$root = Split-Path -Parent $PSScriptRoot
if (-not [System.IO.Path]::IsPathRooted($OutDir)) {
    $OutDir = Join-Path $root $OutDir
}
New-Item -ItemType Directory -Force $OutDir | Out-Null

$remote = "/sdcard/imscca-screenshot.png"
$dest = Join-Path $OutDir "$Name.png"

& $Adb shell screencap -p $remote | Out-Null
& $Adb pull $remote $dest | Out-Null
& $Adb shell rm $remote | Out-Null

if (-not (Test-Path $dest)) {
    throw "The screenshot was not saved to $dest."
}

Write-Host "Saved $dest"
Write-Host "Next: reference it in PROJECT_DOCUMENTATION.md section 6.2 as docs/screenshots/mobile/$Name.png"
