param(
  [string]$OutDir = (Join-Path $PSScriptRoot '..\mobile\assets')
)

Add-Type -AssemblyName System.Drawing

$OutDir = [System.IO.Path]::GetFullPath($OutDir)
$primary = [System.Drawing.ColorTranslator]::FromHtml('#0E3A23')
$primaryMid = [System.Drawing.ColorTranslator]::FromHtml('#238354')
$accent = [System.Drawing.ColorTranslator]::FromHtml('#F45D05')
$white = [System.Drawing.Color]::White

function New-Canvas([int]$size, [bool]$transparent) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  if ($transparent) {
    $g.Clear([System.Drawing.Color]::Transparent)
  } else {
    $g.Clear($primary)
  }
  return @($bmp, $g)
}

function Draw-Monogram($g, [int]$size, [bool]$withWordmark, [bool]$whiteOnDark) {
  $fg = if ($whiteOnDark) { $white } else { $primary }
  $disc = if ($whiteOnDark) { $primaryMid } else { $white }
  $pad = if ($withWordmark) { [int]($size * 0.17) } else { [int]($size * 0.24) }
  $discSize = $size - ($pad * 2)
  $brush = New-Object System.Drawing.SolidBrush($disc)
  $g.FillEllipse($brush, $pad, $pad + [int]($size * 0.02), $discSize, $discSize)

  $fontSize = [int]($discSize * 0.52)
  $font = New-Object System.Drawing.Font('Segoe UI', $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $textBrush = New-Object System.Drawing.SolidBrush($fg)
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = [System.Drawing.StringAlignment]::Center
  $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
  $rect = New-Object System.Drawing.RectangleF(0, ($pad + [int]($size * 0.02)), $size, $discSize)
  $g.DrawString('I', $font, $textBrush, $rect, $fmt)

  $dotSize = [int]($size * 0.035)
  $dotBrush = New-Object System.Drawing.SolidBrush($accent)
  $g.FillEllipse($dotBrush, [int]($size * 0.655), [int]($size * 0.58), $dotSize, $dotSize)

  if ($withWordmark) {
    $wordSize = [int]($size * 0.085)
    $wordFont = New-Object System.Drawing.Font('Segoe UI', $wordSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $wordRect = New-Object System.Drawing.RectangleF(0, [int]($size * 0.78), $size, $wordSize * 1.4)
    $g.DrawString('IMSCCA', $wordFont, $textBrush, $wordRect, $fmt)
    $wordFont.Dispose()
  }

  $font.Dispose(); $brush.Dispose(); $textBrush.Dispose(); $dotBrush.Dispose(); $fmt.Dispose()
}

function Save-Png($bmp, [string]$name) {
  $path = Join-Path $OutDir $name
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  Write-Output "WROTE $path"
}

# Main app icon: dark green field, green disc, white monogram + wordmark.
$icon = New-Canvas 1024 $false
Draw-Monogram $icon[1] 1024 $true $true
Save-Png $icon[0] 'icon.png'
$icon[1].Dispose(); $icon[0].Dispose()

# Android adaptive background: solid brand green.
$bg = New-Canvas 1024 $false
Save-Png $bg[0] 'android-icon-background.png'
$bg[1].Dispose(); $bg[0].Dispose()

# Android adaptive foreground: transparent with a centred white monogram.
$fg = New-Canvas 1024 $true
Draw-Monogram $fg[1] 1024 $false $true
Save-Png $fg[0] 'android-icon-foreground.png'
$fg[1].Dispose(); $fg[0].Dispose()

# Monochrome notification/adaptive icon: white shapes on transparent.
$mono = New-Canvas 1024 $true
$g = $mono[1]
$brush = New-Object System.Drawing.SolidBrush($white)
$g.FillEllipse($brush, 250, 250, 524, 524)
$font = New-Object System.Drawing.Font('Segoe UI', 300, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$textBrush = New-Object System.Drawing.SolidBrush($primary)
$fmt = New-Object System.Drawing.StringFormat
$fmt.Alignment = [System.Drawing.StringAlignment]::Center
$fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
$rect = New-Object System.Drawing.RectangleF(0, 250, 1024, 524)
$g.DrawString('I', $font, $textBrush, $rect, $fmt)
$mono[1].Dispose(); Save-Png $mono[0] 'android-icon-monochrome.png'; $mono[0].Dispose()

# Splash: transparent logo used by expo-splash-screen on the dark green field.
$splash = New-Canvas 512 $true
Draw-Monogram $splash[1] 512 $false $true
Save-Png $splash[0] 'splash-icon.png'
$splash[1].Dispose(); $splash[0].Dispose()

# Browser favicon.
$fav = New-Canvas 64 $false
Draw-Monogram $fav[1] 64 $false $true
Save-Png $fav[0] 'favicon.png'
$fav[1].Dispose(); $fav[0].Dispose()

$g.Dispose(); $brush.Dispose(); $font.Dispose(); $textBrush.Dispose(); $fmt.Dispose()
Write-Output 'Brand assets generated.'
