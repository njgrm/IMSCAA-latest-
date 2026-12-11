param(
  [string]$Target = 'C:\xampp\htdocs\my-app-server',
  [switch]$Seed
)

$ErrorActionPreference = 'Stop'
$xampp = 'C:\xampp'
$apache = Join-Path $xampp 'apache\bin\httpd.exe'
$mysqld = Join-Path $xampp 'mysql\bin\mysqld.exe'
$php = Join-Path $xampp 'php\php.exe'

if (!(Test-Path $apache) -or !(Test-Path $mysqld)) {
  throw "XAMPP was not found at $xampp. Install it with: winget install -e --id ApacheFriends.Xampp.8.2"
}

function Test-Port([int]$port) {
  # Get-NetTCPConnection sees both IPv4 and IPv6 listeners. MariaDB binds to
  # '::', which a 127.0.0.1-only probe can miss while the server is booting —
  # that used to make this script launch a second mysqld and crash InnoDB.
  if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
    return $true
  }
  try {
    $client = New-Object System.Net.Sockets.TcpClient
    $async = $client.BeginConnect('127.0.0.1', $port, $null, $null)
    $ready = $async.AsyncWaitHandle.WaitOne(700)
    $open = $ready -and $client.Connected
    $client.Close()
    return $open
  } catch {
    return $false
  }
}

if (!(Test-Port 3306)) {
  Write-Output 'Starting MySQL...'
  Start-Process -FilePath $mysqld -ArgumentList '--defaults-file=C:\xampp\mysql\bin\my.ini', '--standalone' -WindowStyle Hidden
}

if (!(Test-Port 80)) {
  Write-Output 'Starting Apache...'
  Start-Process -FilePath $apache -WorkingDirectory (Split-Path $apache) -WindowStyle Hidden
}

for ($i = 0; $i -lt 40; $i++) {
  if ((Test-Port 80) -and (Test-Port 3306)) { break }
  Start-Sleep -Milliseconds 500
}

if (!(Test-Port 80)) { throw 'Apache did not start on port 80.' }
if (!(Test-Port 3306)) { throw 'MySQL did not start on port 3306.' }

Write-Output 'Deploying the PHP backend...'
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'deploy-backend.ps1') -Target $Target

if ($Seed) {
  Write-Output 'Seeding demo data...'
  & $php (Join-Path $PSScriptRoot 'seed-demo.php')
}

$addresses = Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.PrefixOrigin -ne 'WellKnown' }

# Prefer a real Wi-Fi / Ethernet adapter; Tailscale works only when the phone is on the same tailnet.
$lan = $addresses |
  Where-Object { $_.InterfaceAlias -notmatch 'Tailscale|Loopback|vEthernet|Bluetooth' } |
  Sort-Object InterfaceMetric
$ip = ($lan | Where-Object { $_.InterfaceAlias -match 'Wi-Fi|Ethernet' } | Select-Object -First 1).IPAddress
if (!$ip) { $ip = ($lan | Select-Object -First 1).IPAddress }
$tailscale = ($addresses | Where-Object { $_.InterfaceAlias -match 'Tailscale' } | Select-Object -First 1).IPAddress

Write-Output ''
Write-Output 'IMSCCA backend is running.'
Write-Output "  Local web app : http://localhost:5173 (npm run dev:all)"
Write-Output "  PHP API       : http://localhost/my-app-server"
if ($ip) {
  Write-Output "  Phone API URL : http://$ip/my-app-server   (same Wi-Fi)"
  Write-Output "  Set this in the app: Settings -> API BASE URL (or on the sign-in screen)."
}
if ($tailscale) {
  Write-Output "  Tailscale URL : http://$tailscale/my-app-server   (phone must be on the tailnet)"
}
Write-Output ''
Write-Output 'If the phone cannot connect, allow Apache through Windows Firewall as Administrator:'
Write-Output '  New-NetFirewallRule -DisplayName "IMSCCA Apache 80" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow'
