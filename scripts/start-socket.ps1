param(
  [int]$Port = 3001,
  [string]$SharedDir = 'C:\xampp\tmp',
  [string]$Htdocs = 'C:\xampp\htdocs',
  [switch]$Detached
)

# Starts the Socket.IO service used for live updates.
#
# Why this exists: when Apache runs as a Windows service it starts as SYSTEM, so
# PHP keeps the shared socket secret in C:\Windows\TEMP, which a normal user
# account cannot read. This script copies that secret into a folder both accounts
# can read, then starts Node with the same folder. Without it the browser shows
# "Live updates are disconnected" and joinClub is rejected.
#
# -Detached starts Node in a hidden background process that keeps running after
# this window closes. Without it Node runs in the foreground (Ctrl+C stops it).

$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent

$existing = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($existing) {
  Write-Output "Live updates are already running on port $Port (PID $($existing[0].OwningProcess))."
  exit 0
}

$apache = Get-Service Apache2.4 -ErrorAction SilentlyContinue
if ($apache -and $apache.Status -ne 'Running') {
  Write-Output "Apache2.4 is not running. Start it first: Start-Service Apache2.4 (Administrator)."
  exit 1
}

$probeName = 'imscca-socket-sync-' + [guid]::NewGuid().ToString('N').Substring(0, 10) + '.php'
$probeFile = Join-Path $Htdocs $probeName
$probeUrl = "http://localhost/$probeName"
$probeBody = @'
<?php
header('Content-Type: application/json; charset=utf-8');
$remote = $_SERVER['REMOTE_ADDR'] ?? '';
if (!in_array($remote, ['127.0.0.1', '::1'], true)) {
    http_response_code(403);
    echo json_encode(['ok' => false, 'error' => 'local requests only']);
    exit;
}
$shared = 'C:/xampp/tmp';
$fallback = 'C:/xampp/tmp';
$dir = getenv('IMSCCA_SHARED_DIR');
if (!is_string($dir) || $dir === '') $dir = $fallback;
if (!is_dir($dir)) @mkdir($dir, 0777, true);
$source = (is_dir($dir) && is_writable($dir))
    ? rtrim($dir, '\\/') . '/imscca-socket-secret'
    : rtrim(sys_get_temp_dir(), '\\/') . '/imscca-socket-secret';
$secret = is_file($source) ? trim((string)file_get_contents($source)) : '';
if (strlen($secret) < 32) {
    echo json_encode(['ok' => false, 'error' => 'socket secret not found', 'source' => $source]);
    exit;
}
$target = $shared . '/imscca-socket-secret';
@chmod($shared, 0777);
if (@file_put_contents($target, $secret) === false) {
    echo json_encode(['ok' => false, 'error' => 'could not write shared secret', 'target' => $target]);
    exit;
}
echo json_encode(['ok' => true, 'source' => $source, 'target' => $target]);
'@

try {
  Set-Content -Path $probeFile -Value $probeBody -Encoding ASCII
  $response = Invoke-RestMethod -Uri $probeUrl -TimeoutSec 20
} catch {
  Write-Output "Could not reach the PHP backend at $probeUrl."
  Write-Output "Start Apache first (Start-Service Apache2.4 as Administrator), then run this script again."
  exit 1
} finally {
  Remove-Item $probeFile -Force -ErrorAction SilentlyContinue
}

if (-not $response.ok) {
  Write-Output "Secret sync failed: $($response.error)"
  if ($response.source) { Write-Output "Looked for: $($response.source)" }
  exit 1
}

Write-Output "Socket secret synced from $($response.source)"
$env:IMSCCA_SHARED_DIR = $SharedDir

if ($Detached) {
  $logDir = Join-Path $env:TEMP 'imscca-socket'
  New-Item -ItemType Directory -Force -Path $logDir | Out-Null
  $outLog = Join-Path $logDir 'server.log'
  $errLog = Join-Path $logDir 'server.err.log'
  Start-Process -FilePath 'node' -ArgumentList 'src/server.cjs' -WorkingDirectory $repo -WindowStyle Hidden -RedirectStandardOutput $outLog -RedirectStandardError $errLog
  Start-Sleep -Seconds 3
  $listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  if ($listener) {
    Write-Output "Live updates running in the background on port $Port (PID $($listener[0].OwningProcess))."
    Write-Output "Log: $outLog"
    Write-Output "Stop with: Get-NetTCPConnection -LocalPort $Port -State Listen | ForEach-Object { Stop-Process -Id `$_.OwningProcess -Force }"
  } else {
    Write-Output "Live updates did not start. Check $errLog"
    exit 1
  }
  exit 0
}

Write-Output "Starting live updates on port $Port (Ctrl+C stops it)..."
Push-Location $repo
try {
  & node 'src/server.cjs'
} finally {
  Pop-Location
}
