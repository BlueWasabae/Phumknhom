Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'

$outDir = 'e:\ភូមិខ្ញុំ\client\public\assets\khmer\map_props'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function Col([int]$r, [int]$g, [int]$b, [int]$a = 255) {
  return [System.Drawing.Color]::FromArgb([Math]::Max(0, [Math]::Min(255, $a)), [Math]::Max(0, [Math]::Min(255, $r)), [Math]::Max(0, [Math]::Min(255, $g)), [Math]::Max(0, [Math]::Min(255, $b)))
}

function New-Sheet([int]$fw, [int]$fh, [int]$frames) {
  $bmp = [System.Drawing.Bitmap]::new($fw * $frames, $fh, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::None
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
  $g.Clear([System.Drawing.Color]::Transparent)
  return @{ bmp = $bmp; g = $g; fw = $fw; fh = $fh; frames = $frames }
}

function Save-Sheet($sh, [string]$name) {
  $sh.g.Dispose()
  $p = Join-Path $outDir $name
  $sh.bmp.Save($p, [System.Drawing.Imaging.ImageFormat]::Png)
  Write-Host "Generated ${name}: $($sh.bmp.Width)x$($sh.bmp.Height) ($($sh.frames)x $($sh.fw)x$($sh.fh))"
  $sh.bmp.Dispose()
}

function Px($g, [int]$x, [int]$y, [int]$w, [int]$h, $c) {
  if ($w -le 0 -or $h -le 0) { return }
  $br = [System.Drawing.SolidBrush]::new($c)
  $g.FillRectangle($br, $x, $y, $w, $h)
  $br.Dispose()
}

function Draw-MarketStall([string]$filename, $stripeA, $stripeB, $trimCol, $goodsA, $goodsB, $goodsC) {
  $sh = New-Sheet 96 80 1; $g = $sh.g
  $O = Col 43 27 23
  # Ground drop shadow
  Px $g 8 64 80 12 (Col 22 17 14 110)
  # Back shadow interior
  Px $g 14 34 68 30 (Col 41 26 18 220)
  # Carved teak corner posts
  Px $g 10 24 8 44 $O
  Px $g 11 25 6 42 (Col 120 53 15)
  Px $g 12 25 2 42 (Col 180 83 9)
  Px $g 78 24 8 44 $O
  Px $g 79 25 6 42 (Col 120 53 15)
  Px $g 80 25 2 42 (Col 180 83 9)
  # Front wooden merchant counter with 3/4 vertical face depth
  Px $g 12 46 72 22 $O
  Px $g 14 48 68 6 (Col 180 83 9)
  Px $g 14 48 68 2 (Col 217 119 6)
  Px $g 14 54 68 12 (Col 120 53 15)
  for ($px = 24; $px -lt 78; $px += 12) {
    Px $g $px 54 2 12 (Col 69 26 3)
  }
  # Woven bamboo baskets of Khmer spices, silk & fruit on counter
  Px $g 20 40 16 10 $O
  Px $g 21 41 14 8 (Col 180 120 50)
  Px $g 22 39 12 4 $goodsA
  Px $g 40 40 16 10 $O
  Px $g 41 41 14 8 (Col 180 120 50)
  Px $g 42 39 12 4 $goodsB
  Px $g 60 40 16 10 $O
  Px $g 61 41 14 8 (Col 180 120 50)
  Px $g 62 39 12 4 $goodsC
  # Striped Canvas Khmer Market Awning (CraftPix Village Tileset style!)
  Px $g 6 10 84 22 $O
  for ($i = 0; $i -lt 10; $i++) {
    $sx = 8 + $i * 8
    $c = if ($i % 2 -eq 0) { $stripeA } else { $stripeB }
    Px $g $sx 12 8 14 $c
    Px $g $sx 12 8 3 (Col 255 251 235 90)
    # Scalloped valance hem
    Px $g $sx 26 7 6 $c
    Px $g $sx 31 7 2 $trimCol
  }
  # Ridge beam gold finial ornament
  Px $g 8 8 80 4 $O
  Px $g 10 9 76 2 $trimCol
  Px $g 44 4 8 6 $O
  Px $g 45 5 6 4 $trimCol
  Save-Sheet $sh $filename
}

# 1. Crimson & Gold Striped Khmer Silk/Spice Stall
Draw-MarketStall 'khmer_striped_stall_red.png' (Col 185 28 28) (Col 254 243 199) (Col 234 179 8) (Col 234 88 12) (Col 250 204 21) (Col 225 29 72)

# 2. Jade-Teal & Gold Striped Khmer Tropical Fruit & Lotus Stall
Draw-MarketStall 'khmer_striped_stall_jade.png' (Col 15 118 110) (Col 254 249 195) (Col 212 175 55) (Col 74 222 128) (Col 244 114 182) (Col 251 191 36)

# 3. khmer_sandstone_torch_pillar.png — 4 frames x 48x72 (Animated Angkor Dungeon Torch Pillar!)
$sh = New-Sheet 48 72 4; $g = $sh.g
$O = Col 24 20 28
for ($f = 0; $f -lt 4; $f++) {
  $ox = $f * 48
  # Ground shadow & carved laterite plinth
  Px $g ($ox + 8) 60 32 10 (Col 10 8 14 140)
  Px $g ($ox + 10) 54 28 12 $O
  Px $g ($ox + 12) 56 24 8 (Col 71 85 105)
  Px $g ($ox + 12) 56 24 2 (Col 148 163 184)
  # Fluted Angkor sandstone column shaft
  Px $g ($ox + 15) 26 18 30 $O
  Px $g ($ox + 17) 28 14 26 (Col 51 65 85)
  Px $g ($ox + 18) 28 5 26 (Col 100 116 139)
  # Gold Khmer bandings on column
  Px $g ($ox + 16) 32 16 3 (Col 212 175 55)
  Px $g ($ox + 16) 46 16 3 (Col 212 175 55)
  # Brass brazier bowl atop pillar
  Px $g ($ox + 12) 20 24 8 $O
  Px $g ($ox + 14) 22 20 5 (Col 146 64 14)
  Px $g ($ox + 14) 21 20 2 (Col 247 220 132)
  # Animated warm flame + rising sparks
  $sway = if ($f -eq 1) { 2 } elseif ($f -eq 3) { -2 } else { 0 }
  $hMod = if ($f % 2 -eq 0) { 2 } else { 0 }
  Px $g ($ox + 16 + [int]($sway/2)) (10 - $hMod) 16 (12 + $hMod) (Col 234 88 12 240)
  Px $g ($ox + 19 + $sway) (6 - $hMod) 10 9 (Col 249 115 22 245)
  Px $g ($ox + 20 + [int]($sway/2)) (11 - $hMod) 8 (10 + $hMod) (Col 250 204 21 255)
  Px $g ($ox + 22) 15 4 6 (Col 255 251 235 255)
  Px $g ($ox + 17 + $f * 3) (5 - ($f % 2) * 2) 2 2 (Col 254 240 138 230)
}
Save-Sheet $sh 'khmer_sandstone_torch_pillar.png'

# 4. khmer_laterite_corner_bevel.png — 64x64 (Warm Laterite Sandstone Road Medallion / Bevel)
$sh = New-Sheet 64 64 1; $g = $sh.g
Px $g 4 4 56 56 (Col 92 45 12 175)
Px $g 6 6 52 52 (Col 180 120 68 235)
Px $g 8 8 48 48 (Col 214 162 104 240)
# Carved stone tile bevel seams
Px $g 8 31 48 2 (Col 138 82 38 210)
Px $g 31 8 2 48 (Col 138 82 38 210)
# Center Khmer lotus brass inlay
Px $g 24 24 16 16 (Col 146 64 14 235)
Px $g 26 26 12 12 (Col 212 175 55 250)
Px $g 29 29 6 6 (Col 254 240 138 255)
# Subtle grass tuft edges on outer corners
Px $g 2 2 6 4 (Col 74 124 58 210)
Px $g 56 2 6 4 (Col 74 124 58 210)
Px $g 2 58 6 4 (Col 74 124 58 210)
Px $g 56 58 6 4 (Col 74 124 58 210)
Save-Sheet $sh 'khmer_laterite_corner_bevel.png'
