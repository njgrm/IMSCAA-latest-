param(
  [string]$Apk = '',
  [string]$SdkRoot = 'C:\Android\Sdk'
)

$ErrorActionPreference = 'Stop'
$adb = Join-Path $SdkRoot 'platform-tools\adb.exe'
if (!(Test-Path $adb)) {
  $cmd = Get-Command adb -ErrorAction SilentlyContinue
  if ($cmd) { $adb = $cmd.Source } else { throw "adb was not found. Install the Android platform tools or connect the phone with USB debugging enabled." }
}

if ($Apk -eq '') {
  $repo = Split-Path $PSScriptRoot -Parent
  $Apk = Get-ChildItem (Join-Path $repo 'IMSCCA-mobile-v*.apk') -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1 -ExpandProperty FullName
}
if (!$Apk -or !(Test-Path $Apk)) { throw 'No IMSCCA APK was found. Build one with scripts\build-apk.ps1 first.' }

Write-Output "APK : $Apk"
Write-Output "Size: $([math]::Round((Get-Item $Apk).Length / 1MB, 1)) MB"
Write-Output "SHA : $((Get-FileHash $Apk -Algorithm SHA256).Hash)"
Write-Output ''

$devices = & $adb devices | Select-Object -Skip 1 | Where-Object { $_ -match '\S' }
if (!$devices) {
  Write-Output 'No Android device is connected.'
  Write-Output ''
  Write-Output 'On the phone:'
  Write-Output '  1. Settings -> About phone -> tap Build number 7 times.'
  Write-Output '  2. Settings -> System -> Developer options -> enable USB debugging.'
  Write-Output '  3. Connect the USB cable and tap "Allow" on the phone prompt.'
  Write-Output '  4. Run this script again.'
  exit 1
}

Write-Output 'Connected device:'
& $adb shell getprop ro.product.model
& $adb shell getprop ro.build.version.release
& $adb shell getprop ro.product.cpu.abi
Write-Output ''

& $adb install -r $Apk
$code = $LASTEXITCODE
if ($code -ne 0) {
  Write-Output ''
  Write-Output "adb install failed with exit code $code."
  Write-Output 'If the message mentions a parse error, the phone may be older than Android 7.0 (API 24) or the APK may be corrupted.'
  exit $code
}

Write-Output ''
Write-Output 'Installed. Open the IMSCCA app on the phone.'
