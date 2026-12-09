param(
  [string]$OutDir = (Join-Path $PSScriptRoot '..\mobile\assets'),
  [string]$BrandDir = (Join-Path $PSScriptRoot '..\src\assets')
)

# Generates the Android icon/splash set from the real IMSCCA logo (not a monogram).
# Usage: powershell -ExecutionPolicy Bypass -File scripts\make-brand-assets.ps1
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$OutDir = [System.IO.Path]::GetFullPath($OutDir)
$BrandDir = [System.IO.Path]::GetFullPath($BrandDir)
$lightLogo = Join-Path $BrandDir 'logo.png'
$darkLogo = Join-Path $BrandDir 'logo_dark.png'
if (!(Test-Path $lightLogo)) { throw "Logo not found: $lightLogo" }
if (!(Test-Path $darkLogo)) { throw "Dark logo not found: $darkLogo" }

function Get-ContentBounds([System.Drawing.Bitmap]$bmp) {
  $minX = $bmp.Width; $minY = $bmp.Height; $maxX = -1; $maxY = -1
  for ($y = 0; $y -lt $bmp.Height; $y++) {
    for ($x = 0; $x -lt $bmp.Width; $x++) {
      if ($bmp.GetPixel($x, $y).A -gt 12) {
        if ($x -lt $minX) { $minX = $x }
        if ($x -gt $maxX) { $maxX = $x }
        if ($y -lt $minY) { $minY = $y }
        if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }
  return @{ X = $minX; Y = $minY; W = ($maxX - $minX + 1); H = ($maxY - $minY + 1) }
}

function New-Canvas([int]$size, [System.Drawing.Color]$bg) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear($bg)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  return @{ Bitmap = $bmp; Graphics = $g }
}

function Draw-Logo([string]$srcPath, [string]$fileName, [int]$size, [System.Drawing.Color]$bg, [double]$fraction) {
  $src = [System.Drawing.Bitmap]::FromFile($srcPath)
  try {
    $b = Get-ContentBounds $src
    $canvas = New-Canvas $size $bg
    try {
      $box = [int]($size * $fraction)
      $scale = [Math]::Min($box / $b.W, $box / $b.H)
      $w = [int]($b.W * $scale); $h = [int]($b.H * $scale)
      $dest = New-Object System.Drawing.Rectangle([int](($size - $w) / 2), [int](($size - $h) / 2), $w, $h)
      $srcRect = New-Object System.Drawing.Rectangle($b.X, $b.Y, $b.W, $b.H)
      $canvas.Graphics.DrawImage($src, $dest, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
      $canvas.Bitmap.Save((Join-Path $OutDir $fileName), [System.Drawing.Imaging.ImageFormat]::Png)
      Write-Output "WROTE $fileName"
    } finally {
      $canvas.Graphics.Dispose(); $canvas.Bitmap.Dispose()
    }
  } finally {
    $src.Dispose()
  }
}

function Draw-Monochrome([string]$srcPath, [string]$fileName, [int]$size, [double]$fraction) {
  $src = [System.Drawing.Bitmap]::FromFile($srcPath)
  try {
    $b = Get-ContentBounds $src
    $box = [int]($size * $fraction)
    $scale = [Math]::Min($box / $b.W, $box / $b.H)
    $w = [int]($b.W * $scale); $h = [int]($b.H * $scale)
    $out = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $x0 = [int](($size - $w) / 2); $y0 = [int](($size - $h) / 2)
    for ($y = 0; $y -lt $h; $y++) {
      for ($x = 0; $x -lt $w; $x++) {
        $sx = [int]($b.X + $x / $scale); $sy = [int]($b.Y + $y / $scale)
        if ($sx -ge 0 -and $sy -ge 0 -and $sx -lt $src.Width -and $sy -lt $src.Height) {
          if ($src.GetPixel($sx, $sy).A -gt 24) {
            $out.SetPixel($x0 + $x, $y0 + $y, [System.Drawing.Color]::White)
          }
        }
      }
    }
    $out.Save((Join-Path $OutDir $fileName), [System.Drawing.Imaging.ImageFormat]::Png)
    $out.Dispose()
    Write-Output "WROTE $fileName"
  } finally {
    $src.Dispose()
  }
}

$white = [System.Drawing.Color]::FromArgb(255, 255, 255, 255)
$clear = [System.Drawing.Color]::FromArgb(0, 0, 0, 0)

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

Draw-Logo $lightLogo 'icon.png' 1024 $white 0.88
Draw-Logo $lightLogo 'splash-icon.png' 512 $clear 0.90
Draw-Logo $darkLogo 'splash-icon-dark.png' 512 $clear 0.90
Draw-Logo $lightLogo 'android-icon-foreground.png' 512 $clear 0.62
Draw-Logo $lightLogo 'android-icon-background.png' 512 $white 1.0
Draw-Monochrome $lightLogo 'android-icon-monochrome.png' 512 0.62
Draw-Logo $lightLogo 'favicon.png' 64 $white 0.90

Write-Output ''
Write-Output 'Brand assets regenerated from src\assets\logo.png and logo_dark.png.'
Write-Output 'Rebuild the APK with expo prebuild --clean so Android picks up the new icons.'
