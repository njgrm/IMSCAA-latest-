param(
  [int]$HttpPort = 80,
  [int]$SocketPort = 3001
)

# USB fallback for when the phone and PC cannot reach each other over Wi-Fi
# (guest Wi-Fi with client isolation, or a VPN on the phone that swallows LAN
# traffic). `adb reverse` forwards a port on the phone back to this PC, so the
# app talks to http://localhost/my-app-server over the USB cable.
#
# Requirements on the phone: Developer options -> USB debugging enabled, and
# "Allow USB debugging" accepted for this PC.

$ErrorActionPreference = 'Stop'
$adb = 'C:\Android\Sdk\platform-tools\adb.exe'

if (!(Test-Path $adb)) {
  throw "adb was not found at $adb"
}

$devices = & $adb devices | Select-Object -Skip 1 | Where-Object { $_ -match '\S' }
if (!$devices) {
  Write-Output 'No phone detected over USB.'
  Write-Output ''
  Write-Output 'On the phone:'
  Write-Output '  1. Settings -> About phone -> tap Build number 7 times (enables Developer options)'
  Write-Output '  2. Settings -> Developer options -> enable USB debugging'
  Write-Output '  3. Connect the USB cable, then tap "Allow" on the debugging prompt'
  Write-Output ''
  Write-Output 'Then run this script again.'
  exit 1
}

Write-Output 'Phone detected:'
& $adb devices -l | Select-Object -Skip 1 | Where-Object { $_ -match '\S' } | ForEach-Object { "  $_" }
Write-Output ''

foreach ($port in $HttpPort, $SocketPort) {
  & $adb reverse "tcp:$port" "tcp:$port" | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Write-Output "Failed to reverse port $port."
    exit 1
  }
}

Write-Output 'Port forwarding is active:'
& $adb reverse --list
Write-Output ''
Write-Output 'In the IMSCCA app:'
Write-Output '  Server settings -> API BASE URL -> http://localhost/my-app-server -> Save -> Test'
Write-Output ''
Write-Output 'The forward lasts until the cable is unplugged or the phone reboots.'
