# Renders the app icons (three rhythm bars, one full and warm) with System.Drawing.
# Run from the repo root:  powershell -ExecutionPolicy Bypass -File tools/make-icons.ps1
Add-Type -AssemblyName System.Drawing

$out = Join-Path $PSScriptRoot '..\icons'
New-Item -ItemType Directory -Force $out | Out-Null

function New-RoundRect([float]$x, [float]$y, [float]$w, [float]$h) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $h
  $p.AddArc($x, $y, $d, $d, 90, 180)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 180)
  $p.CloseFigure()
  return $p
}

function New-Icon([int]$size, [string]$name) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::FromArgb(255, 27, 32, 39))      # night bg #1b2027

  $track = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 42, 50, 60))   # #2a323c
  $cool  = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 127, 166, 189)) # #7fa6bd
  $warm  = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 224, 180, 124)) # #e0b47c
  $u = $size / 32.0
  $x = 7 * $u; $w = 18 * $u; $h = 3.2 * $u
  $rows = @(@(10, 1.0, $warm), @(15.4, 0.62, $cool), @(20.8, 0.34, $cool))
  foreach ($r in $rows) {
    $y = $r[0] * $u
    $g.FillPath($track, (New-RoundRect $x $y $w $h))
    $g.FillPath($r[2], (New-RoundRect $x $y ([Math]::Max($h, $w * $r[1])) $h))
  }

  $path = Join-Path $out $name
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Write-Output "wrote $path"
}

New-Icon 192 'icon-192.png'
New-Icon 512 'icon-512.png'
New-Icon 180 'apple-touch-icon.png'
