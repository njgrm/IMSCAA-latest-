param(
  [int]$HttpPort = 80,
  [int]$SocketPort = 3001,
  [int]$IntervalSeconds = 5
)

# Keeps `adb reverse` alive so the app can keep using http://localhost/my-app-server.
#
# Why this exists: the forward created by scripts\usb-reverse.ps1 is lost every time
# the cable is unplugged, the phone reboots, or adb reconnects. Without it the app
# silently falls back to "Showing saved data" (offline cache) because
# http://localhost/my-app-server can no longer reach the PC.
#
# Leave this running in its own PowerShell window while testing on the phone.
# It is read-only apart from re-creating the two TCP forwards.

$ErrorActionPreference = 'Stop'
$adb = 'C:\Android\Sdk\platform-tools\adb.exe'

if (!(Test-Path $adb)) {
  $cmd = Get-Command adb -ErrorAction SilentlyContinue
  if ($cmd) { $adb = $cmd.Source } else { throw "adb was not found at $adb" }
}

function Get-DeviceSerials {
  & $adb devices | Select-Object -Skip 1 |
    Where-Object { $_ -match '\sdevice\s*$' } |
    ForEach-Object { ($_ -split '\s+')[0] }
}

function Get-ReversedPorts {
  $ports = @()
  & $adb reverse --list 2>$null | ForEach-Object {
    if ($_ -match 'tcp:(\d+)\s+tcp:(\d+)') { $ports += [int]$Matches[1] }
  }
  return $ports
}

Write-Output "Watching USB reverse forwarding every $IntervalSeconds s. Press Ctrl+C to stop."
Write-Output ''

$lastState = ''
while ($true) {
  $serials = @(Get-DeviceSerials)

  if ($serials.Count -eq 0) {
    if ($lastState -ne 'disconnected') {
      Write-Output "$(Get-Date -Format 'HH:mm:ss')  phone disconnected - waiting for USB"
      $lastState = 'disconnected'
    }
  }
  else {
    $active = @(Get-ReversedPorts)
    $wanted = @($HttpPort, $SocketPort)
    $missing = @($wanted | Where-Object { $active -notcontains $_ })

    if ($missing.Count -gt 0) {
      foreach ($port in $missing) { & $adb reverse "tcp:$port" "tcp:$port" | Out-Null }
      $active = @(Get-ReversedPorts)
      $stillMissing = @($wanted | Where-Object { $active -notcontains $_ })
      if ($stillMissing.Count -gt 0) {
        Write-Output "$(Get-Date -Format 'HH:mm:ss')  failed to forward $($stillMissing -join ', ') - is 'Allow USB debugging' accepted?"
        $lastState = 'failed'
      }
      else {
        Write-Output "$(Get-Date -Format 'HH:mm:ss')  phone $($serials[0]) connected - forwarded $($wanted -join ' + ') (app can use http://localhost/my-app-server)"
        $lastState = 'forwarded'
      }
    }
    elseif ($lastState -ne 'forwarded') {
      Write-Output "$(Get-Date -Format 'HH:mm:ss')  phone $($serials[0]) connected - forwards already active"
      $lastState = 'forwarded'
    }
  }

  Start-Sleep -Seconds $IntervalSeconds
}
