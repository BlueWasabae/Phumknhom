Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'

$combatDir = 'e:\ភូមិខ្ញុំ\client\public\assets\khmer\combat_vfx'
$mapDir    = 'e:\ភូមិខ្ញុំ\client\public\assets\khmer\map_props'
$bossDir   = 'e:\ភូមិខ្ញុំ\client\public\assets\khmer\boss_vfx'
New-Item -ItemType Directory -Force -Path $combatDir | Out-Null
New-Item -ItemType Directory -Force -Path $mapDir | Out-Null
New-Item -ItemType Directory -Force -Path $bossDir | Out-Null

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

function Save-Sheet($sh, [string]$dir, [string]$name) {
  $sh.g.Dispose()
  $p = Join-Path $dir $name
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

function DrawArc($g, [int]$ox, [int]$cx, [int]$cy, [double]$rIn, [double]$rOut, [double]$aStart, [double]$aEnd, $c, [int]$dot = 3) {
  $br = [System.Drawing.SolidBrush]::new($c)
  $steps = 40
  for ($i = 0; $i -le $steps; $i++) {
    $t = $i / [double]$steps
    $ang = $aStart + ($aEnd - $aStart) * $t
    $taper = [Math]::Sin($t * [Math]::PI)
    $rMid = ($rIn + $rOut) * 0.5
    $half = (($rOut - $rIn) * 0.5) * (0.18 + 0.82 * $taper)
    $ca = [Math]::Cos($ang); $sa = [Math]::Sin($ang)
    for ($r = ($rMid - $half); $r -le ($rMid + $half); $r += 2) {
      $px = $ox + [int][Math]::Round($cx + $ca * $r)
      $py = [int][Math]::Round($cy + $sa * $r)
      $g.FillRectangle($br, $px - 1, $py - 1, $dot, $dot)
    }
  }
  $br.Dispose()
}

# ==============================================================================
# 1. player_fx_sword_slash_1.png — 7 frames x 80x64 (Downward-Forward Golden Slash)
# ==============================================================================
$sh = New-Sheet 80 64 7; $g = $sh.g
for ($f = 0; $f -lt 7; $f++) {
  $ox = $f * 80; $cx = 24; $cy = 34
  if ($f -eq 0) {
    Px $g ($ox + 26) 8 3 10 (Col 255 255 255 255)
    Px $g ($ox + 22) 11 11 3 (Col 254 240 138 240)
  } elseif ($f -le 4) {
    $p = ($f - 1) / 3.0
    $aHead = -1.55 + $p * 2.85
    $aTail = [Math]::Max(-1.7, $aHead - (1.45 - $p * 0.35))
    $al = if ($f -le 3) { 250 } else { 185 }
    DrawArc $g $ox $cx $cy 20 44 $aTail $aHead (Col 245 158 11 ([int]($al * 0.75))) 3
    DrawArc $g $ox $cx $cy 28 43 ($aTail + 0.15) $aHead (Col 254 240 138 $al) 3
    DrawArc $g $ox $cx $cy 35 42 ($aTail + 0.35) $aHead (Col 255 255 255 $al) 2
    for ($s = 0; $s -lt 5; $s++) {
      $sa = $aTail + ($aHead - $aTail) * ($s / 4.0)
      $sr = 43 + (($f + $s) % 3) * 3
      Px $g ($ox + [int]($cx + [Math]::Cos($sa) * $sr)) ([int]($cy + [Math]::Sin($sa) * $sr)) 3 2 (Col 255 251 235 $al)
    }
  } else {
    $al = if ($f -eq 5) { 140 } else { 70 }
    for ($s = 0; $s -lt 8; $s++) {
      $sa = -0.3 + $s * 0.22
      $sr = 30 + ($f - 4) * 8 + ($s % 3) * 3
      Px $g ($ox + [int]($cx + [Math]::Cos($sa) * $sr)) ([int]($cy + [Math]::Sin($sa) * $sr)) 3 3 (Col 253 224 71 $al)
    }
  }
}
Save-Sheet $sh $combatDir 'player_fx_sword_slash_1.png'

# ==============================================================================
# 2. player_fx_sword_slash_2.png — 7 frames x 80x64 (Upward Reverse Jade-Gold Combo)
# ==============================================================================
$sh = New-Sheet 80 64 7; $g = $sh.g
for ($f = 0; $f -lt 7; $f++) {
  $ox = $f * 80; $cx = 24; $cy = 30
  if ($f -eq 0) {
    Px $g ($ox + 26) 46 3 10 (Col 255 255 255 255)
    Px $g ($ox + 22) 49 11 3 (Col 52 211 153 240)
  } elseif ($f -le 4) {
    $p = ($f - 1) / 3.0
    $aHead = 1.45 - $p * 2.85
    $aTail = [Math]::Min(1.65, $aHead + (1.45 - $p * 0.35))
    $al = if ($f -le 3) { 250 } else { 180 }
    DrawArc $g $ox $cx $cy 20 44 $aHead $aTail (Col 16 185 129 ([int]($al * 0.78))) 3
    DrawArc $g $ox $cx $cy 28 43 $aHead ($aTail - 0.15) (Col 167 243 208 $al) 3
    DrawArc $g $ox $cx $cy 35 42 $aHead ($aTail - 0.35) (Col 255 255 255 $al) 2
  } else {
    $al = if ($f -eq 5) { 130 } else { 65 }
    for ($s = 0; $s -lt 8; $s++) {
      $sa = 0.2 - $s * 0.22
      $sr = 32 + ($f - 4) * 7 + ($s % 3) * 3
      Px $g ($ox + [int]($cx + [Math]::Cos($sa) * $sr)) ([int]($cy + [Math]::Sin($sa) * $sr)) 3 3 (Col 52 211 153 $al)
    }
  }
}
Save-Sheet $sh $combatDir 'player_fx_sword_slash_2.png'

# ==============================================================================
# 3. player_fx_sword_spin_3.png — 8 frames x 96x72 (Combo 3 Finisher 360 Angkor Whirl)
# ==============================================================================
$sh = New-Sheet 96 72 8; $g = $sh.g
for ($f = 0; $f -lt 8; $f++) {
  $ox = $f * 96; $cx = 48; $cy = 36
  $baseA = $f * 0.85
  $al = if ($f -lt 5) { 250 } elseif ($f -eq 5) { 200 } elseif ($f -eq 6) { 130 } else { 70 }
  for ($arm = 0; $arm -lt 2; $arm++) {
    $a0 = $baseA + $arm * [Math]::PI
    $a1 = $a0 + 2.25
    DrawArc $g $ox $cx $cy 18 42 $a0 $a1 (Col 234 88 12 ([int]($al * 0.75))) 3
    DrawArc $g $ox $cx $cy 26 40 ($a0 + 0.2) $a1 (Col 250 204 21 $al) 3
    DrawArc $g $ox $cx $cy 33 39 ($a0 + 0.45) $a1 (Col 255 255 255 $al) 2
  }
  for ($s = 0; $s -lt 6; $s++) {
    $sa = $baseA + $s * 1.05
    $sr = 36 + ($f % 3) * 4
    Px $g ($ox + [int]($cx + [Math]::Cos($sa) * $sr)) ([int]($cy + [Math]::Sin($sa) * ($sr * 0.68))) 4 3 (Col 254 240 138 $al)
  }
}
Save-Sheet $sh $combatDir 'player_fx_sword_spin_3.png'

# ==============================================================================
# 4. player_fx_jump_dust.png — 6 frames x 64x32 (Crisp Takeoff & Landing Dust Ring)
# ==============================================================================
$sh = New-Sheet 64 32 6; $g = $sh.g
for ($f = 0; $f -lt 6; $f++) {
  $ox = $f * 64
  $spread = 8 + $f * 4.5
  $al = [int](245 - $f * 36)
  $puffSize = if ($f -le 2) { 7 + $f * 2 } else { 11 - ($f - 2) * 2 }
  # Left & Right billowing dust puffs
  foreach ($side in @(-1, 1)) {
    $px1 = $ox + 32 + [int]($side * $spread)
    $py1 = 22 - $f * 2
    Px $g ($px1 - [int]($puffSize/2)) ($py1 - [int]($puffSize/2)) $puffSize ([Math]::Max(3, $puffSize - 2)) (Col 214 211 209 $al)
    Px $g ($px1 - [int]($puffSize/2) + 1) ($py1 - [int]($puffSize/2) + 1) ([Math]::Max(2, $puffSize - 3)) ([Math]::Max(2, $puffSize - 4)) (Col 250 250 249 $al)
    $px2 = $ox + 32 + [int]($side * ($spread * 0.55))
    $py2 = 25 - $f
    Px $g ($px2 - 3) ($py2 - 2) 6 4 (Col 231 229 228 ([int]($al * 0.85)))
  }
  # Expanding ground ring streak
  $ringW = [int](18 + $f * 8)
  Px $g ($ox + 32 - [int]($ringW/2)) 26 $ringW 2 (Col 254 243 199 ([int]($al * 0.8)))
}
Save-Sheet $sh $combatDir 'player_fx_jump_dust.png'

# ==============================================================================
# 5. player_fx_double_jump_lotus.png — 7 frames x 64x40 (Blooming Lotus Air-Ring)
# ==============================================================================
$sh = New-Sheet 64 40 7; $g = $sh.g
for ($f = 0; $f -lt 7; $f++) {
  $ox = $f * 64; $cx = 32; $cy = 24
  $r = 8 + $f * 4
  $al = [int](250 - $f * 32)
  # Elliptical golden lotus halo
  for ($i = 0; $i -lt 16; $i++) {
    $a = ($i / 16.0) * [Math]::PI * 2 + $f * 0.18
    $px = $ox + [int]($cx + [Math]::Cos($a) * $r)
    $py = [int]($cy + [Math]::Sin($a) * ($r * 0.42))
    $col = if ($i % 2 -eq 0) { Col 244 114 182 $al } else { Col 254 240 138 $al }
    Px $g ($px - 2) ($py - 1) 4 3 $col
  }
  # 6 outward petals drifting downward
  for ($p = 0; $p -lt 6; $p++) {
    $a = ($p / 6.0) * [Math]::PI * 2 + $f * 0.25
    $pr = 6 + $f * 4.2
    $px = $ox + [int]($cx + [Math]::Cos($a) * $pr)
    $py = [int]($cy - 2 + [Math]::Sin($a) * ($pr * 0.45) + $f * 1.4)
    Px $g ($px - 2) ($py - 1) 5 3 (Col 251 207 232 $al)
  }
}
Save-Sheet $sh $combatDir 'player_fx_double_jump_lotus.png'

# ==============================================================================
# 6. player_fx_dash_burst.png — 6 frames x 72x48 (Horizontal Speed-Line Wind Burst)
# ==============================================================================
$sh = New-Sheet 72 48 6; $g = $sh.g
for ($f = 0; $f -lt 6; $f++) {
  $ox = $f * 72
  $al = [int](250 - $f * 38)
  $len = [int](46 - $f * 5)
  $shift = $f * 4
  Px $g ($ox + 8 + $shift) 12 ([Math]::Max(6, $len - 8)) 3 (Col 254 240 138 $al)
  Px $g ($ox + 4 + $shift) 20 $len 5 (Col 255 255 255 $al)
  Px $g ($ox + 10 + $shift) 28 ([Math]::Max(6, $len - 6)) 3 (Col 56 189 248 $al)
  Px $g ($ox + 16 + $shift) 35 ([Math]::Max(4, $len - 16)) 2 (Col 253 186 116 $al)
  # Forward cone ring
  if ($f -le 3) {
    $rx = $ox + 50 + $f * 4
    Px $g $rx (14 - $f * 2) 3 (20 + $f * 4) (Col 254 249 195 $al)
  }
}
Save-Sheet $sh $combatDir 'player_fx_dash_burst.png'

# ==============================================================================
# 7. player_fx_hit_impact.png — 6 frames x 56x56 (Star-Burst Hit Impact Spark)
# ==============================================================================
$sh = New-Sheet 56 56 6; $g = $sh.g
for ($f = 0; $f -lt 6; $f++) {
  $ox = $f * 56; $cx = 28; $cy = 28
  $al = [int](255 - $f * 38)
  if ($f -le 2) {
    $arm = 10 + $f * 7
    Px $g ($ox + $cx - $arm) ($cy - 2) ($arm * 2) 4 (Col 255 255 255 $al)
    Px $g ($ox + $cx - 2) ($cy - $arm) 4 ($arm * 2) (Col 254 240 138 $al)
    Px $g ($ox + $cx - 5) ($cy - 5) 10 10 (Col 255 255 255 $al)
  }
  for ($i = 0; $i -lt 8; $i++) {
    $a = ($i / 8.0) * [Math]::PI * 2 + 0.35
    $r = 7 + $f * 4.5
    $sx = $ox + [int]($cx + [Math]::Cos($a) * $r)
    $sy = [int]($cy + [Math]::Sin($a) * $r)
    $col = if ($i % 2 -eq 0) { Col 250 204 21 $al } else { Col 251 146 60 $al }
    Px $g ($sx - 2) ($sy - 2) 4 4 $col
  }
}
Save-Sheet $sh $combatDir 'player_fx_hit_impact.png'

# ==============================================================================
# 8. player_fx_magic_cast.png — 7 frames x 64x64 (Spinning Khmer Yant Spell Circle)
# ==============================================================================
$sh = New-Sheet 64 64 7; $g = $sh.g
for ($f = 0; $f -lt 7; $f++) {
  $ox = $f * 64; $cx = 32; $cy = 32
  $r = 10 + $f * 3
  $al = if ($f -le 4) { 245 } elseif ($f -eq 5) { 170 } else { 90 }
  for ($i = 0; $i -lt 24; $i++) {
    $a = ($i / 24.0) * [Math]::PI * 2 + $f * 0.25
    $px = $ox + [int]($cx + [Math]::Cos($a) * $r)
    $py = [int]($cy + [Math]::Sin($a) * $r)
    $col = if ($i % 3 -eq 0) { Col 255 255 255 $al } else { Col 250 204 21 $al }
    Px $g ($px - 1) ($py - 1) 3 3 $col
  }
  # Inner 4-point diamond rune
  for ($i = 0; $i -lt 4; $i++) {
    $a = ($i / 4.0) * [Math]::PI * 2 + $f * 0.4
    $px = $ox + [int]($cx + [Math]::Cos($a) * ($r * 0.58))
    $py = [int]($cy + [Math]::Sin($a) * ($r * 0.58))
    Px $g ($px - 2) ($py - 2) 4 4 (Col 56 189 248 $al)
  }
}
Save-Sheet $sh $combatDir 'player_fx_magic_cast.png'

# ==============================================================================
# 9. map_fx_campfire_animated.png — 6 frames x 48x56 (Khmer Wilderness Campfire)
# ==============================================================================
$sh = New-Sheet 48 56 6; $g = $sh.g
for ($f = 0; $f -lt 6; $f++) {
  $ox = $f * 48
  # Dark ground ash oval
  Px $g ($ox + 8) 38 32 10 (Col 28 25 23 190)
  Px $g ($ox + 12) 36 24 12 (Col 68 64 60 220)
  # Stone ring (8 carved laterite/granite stones)
  $stones = @(@(8,40),@(14,44),@(22,46),@(30,44),@(36,40),@(32,34),@(16,34),@(24,33))
  foreach ($st in $stones) {
    Px $g ($ox + $st[0] - 2) ($st[1] - 2) 7 6 (Col 41 37 36 255)
    Px $g ($ox + $st[0] - 1) ($st[1] - 1) 5 4 (Col 120 113 108 255)
    Px $g ($ox + $st[0] - 1) ($st[1] - 1) 3 2 (Col 168 162 158 255)
  }
  # Crossed teak firewood logs
  Px $g ($ox + 13) 36 22 5 (Col 69 26 3 255)
  Px $g ($ox + 15) 37 18 3 (Col 146 64 14 255)
  Px $g ($ox + 16) 33 16 5 (Col 120 53 15 255)
  # Animated layered pixel flames
  $sway = [int]([Math]::Sin($f * 1.05) * 3)
  $hBoost = [int]([Math]::Cos($f * 1.3) * 3)
  # Outer crimson-orange flame
  Px $g ($ox + 15 + [int]($sway/2)) (22 - $hBoost) 18 (16 + $hBoost) (Col 234 88 12 245)
  Px $g ($ox + 18 + $sway) (15 - $hBoost) 12 10 (Col 249 115 22 245)
  Px $g ($ox + 21 + $sway) (10 - $hBoost) 6 7 (Col 239 68 68 230)
  # Mid amber flame
  Px $g ($ox + 18 + [int]($sway/2)) (24 - $hBoost) 12 (13 + $hBoost) (Col 250 204 21 255)
  Px $g ($ox + 20 + $sway) (18 - $hBoost) 8 8 (Col 253 224 71 255)
  # White-hot core
  Px $g ($ox + 21) 29 6 7 (Col 255 251 235 255)
  # Rising glowing pixel embers
  $ey1 = 12 - (($f * 3) % 10)
  $ey2 = 16 - ((($f + 3) * 3) % 12)
  Px $g ($ox + 16 + ($f % 3) * 2) $ey1 2 2 (Col 254 240 138 230)
  Px $g ($ox + 29 - ($f % 3) * 2) $ey2 2 2 (Col 251 146 60 220)
}
Save-Sheet $sh $mapDir 'map_fx_campfire_animated.png'

# ==============================================================================
# 10. map_prop_pottery_stump.png — 64x64 (Kampong Chhnang Andong Russei Stump)
# ==============================================================================
$sh = New-Sheet 64 64 1; $g = $sh.g
Px $g 8 46 48 12 (Col 28 25 23 120)
# Carved hardwood stump pedestal
Px $g 20 28 24 24 (Col 69 26 3 255)
Px $g 22 30 20 20 (Col 146 64 14 255)
Px $g 24 30 6 20 (Col 180 83 9 255)
Px $g 18 26 28 6 (Col 92 45 12 255)
Px $g 20 27 24 4 (Col 217 119 6 255)
# Hand-paddled wet clay jar on top of stump
Px $g 24 14 16 14 (Col 124 45 18 255)
Px $g 26 15 12 12 (Col 194 65 12 255)
Px $g 28 16 4 8 (Col 234 88 12 255)
Px $g 26 11 12 4 (Col 154 52 18 255)
# Wooden Khmer paddle resting at side
Px $g 42 18 6 18 (Col 120 53 15 255)
Px $g 43 19 4 12 (Col 217 119 6 255)
# Finished terracotta water jars beside stump
Px $g 8 36 12 14 (Col 124 45 18 255)
Px $g 10 38 8 10 (Col 217 119 6 255)
Px $g 10 34 8 4 (Col 154 52 18 255)
Px $g 46 38 11 12 (Col 124 45 18 255)
Px $g 48 40 7 8 (Col 234 88 12 255)
Save-Sheet $sh $mapDir 'map_prop_pottery_stump.png'

# ==============================================================================
# 11. map_prop_weaving_loom.png — 72x64 (Traditional Khmer Silk Weaving Loom)
# ==============================================================================
$sh = New-Sheet 72 64 1; $g = $sh.g
Px $g 6 48 60 10 (Col 28 25 23 120)
# Teakwood loom frame posts & crossbeams
Px $g 10 12 6 40 (Col 69 26 3 255)
Px $g 11 13 4 38 (Col 146 64 14 255)
Px $g 56 12 6 40 (Col 69 26 3 255)
Px $g 57 13 4 38 (Col 146 64 14 255)
Px $g 8 12 56 6 (Col 92 45 12 255)
Px $g 10 13 52 3 (Col 180 83 9 255)
Px $g 8 42 56 6 (Col 92 45 12 255)
# Crimson & Gold woven Krama / Royal Silk tapestry on the loom!
Px $g 18 18 36 24 (Col 159 18 57 255)
for ($y = 20; $y -lt 40; $y += 4) {
  Px $g 18 $y 36 2 (Col 250 204 21 255)
}
for ($x = 20; $x -lt 52; $x += 6) {
  Px $g $x 18 2 24 (Col 254 240 138 220)
}
# Hanging shuttle & silk spools
Px $g 26 28 20 4 (Col 254 243 199 255)
Px $g 4 34 6 10 (Col 225 29 72 255)
Px $g 62 34 6 10 (Col 250 204 21 255)
Save-Sheet $sh $mapDir 'map_prop_weaving_loom.png'

# ==============================================================================
# 12. map_prop_dairy_churn.png — 64x64 (Khmer Village Dairy & Dessert Churn)
# ==============================================================================
$sh = New-Sheet 64 64 1; $g = $sh.g
Px $g 8 46 48 12 (Col 28 25 23 120)
# Wooden creamery table
Px $g 10 30 44 8 (Col 92 45 12 255)
Px $g 12 31 40 5 (Col 180 83 9 255)
Px $g 14 38 6 14 (Col 69 26 3 255)
Px $g 44 38 6 14 (Col 69 26 3 255)
# Brass/Teak butter churn barrel + plunger handle
Px $g 24 16 16 18 (Col 120 53 15 255)
Px $g 26 17 12 16 (Col 217 119 6 255)
Px $g 26 21 12 2 (Col 254 240 138 255)
Px $g 26 28 12 2 (Col 254 240 138 255)
Px $g 30 6 4 12 (Col 254 243 199 255)
# Fresh Milk Jug + Golden Pumpkin Custard (Sankya Lapov)
Px $g 12 20 10 11 (Col 226 232 240 255)
Px $g 14 22 6 7 (Col 255 255 255 255)
Px $g 42 21 12 10 (Col 234 88 12 255)
Px $g 44 20 8 4 (Col 250 204 21 255)
Save-Sheet $sh $mapDir 'map_prop_dairy_churn.png'

# ==============================================================================
# 13. boss_fx_claw_swipe.png — 7 frames x 96x72 (Triple-Rake Beast Claw Swipe)
# ==============================================================================
$sh = New-Sheet 96 72 7; $g = $sh.g
for ($f = 0; $f -lt 7; $f++) {
  $ox = $f * 96; $cx = 26; $cy = 38
  $p = [Math]::Min(1.0, $f / 4.0)
  $aHead = -1.45 + $p * 2.7
  $aTail = [Math]::Max(-1.6, $aHead - 1.3)
  $al = if ($f -le 4) { 250 } elseif ($f -eq 5) { 170 } else { 90 }
  foreach ($off in @(-10, 0, 10)) {
    DrawArc $g $ox $cx ($cy + $off) 24 44 $aTail $aHead (Col 192 38 211 ([int]($al * 0.78))) 3
    DrawArc $g $ox $cx ($cy + $off) 31 41 ($aTail + 0.2) $aHead (Col 244 114 182 $al) 2
    DrawArc $g $ox $cx ($cy + $off) 35 39 ($aTail + 0.4) $aHead (Col 255 255 255 $al) 2
  }
}
Save-Sheet $sh $bossDir 'boss_fx_claw_swipe.png'

# ==============================================================================
# 14. boss_fx_leap_shockwave.png — 7 frames x 112x48 (Boss Leap Landing Shockwave)
# ==============================================================================
$sh = New-Sheet 112 48 7; $g = $sh.g
for ($f = 0; $f -lt 7; $f++) {
  $ox = $f * 112; $cx = 56; $cy = 34
  $r = 16 + $f * 6.5
  $al = [int](255 - $f * 32)
  # Elliptical expanding seismic shock ring
  for ($i = 0; $i -lt 28; $i++) {
    $a = ($i / 28.0) * [Math]::PI * 2
    $px = $ox + [int]($cx + [Math]::Cos($a) * $r)
    $py = [int]($cy + [Math]::Sin($a) * ($r * 0.26))
    Px $g ($px - 2) ($py - 2) 5 4 (Col 234 88 12 $al)
    Px $g ($px - 1) ($py - 1) 3 2 (Col 254 240 138 $al)
  }
  # Erupting stone debris chunks arcing outward
  for ($d = 0; $d -lt 8; $d++) {
    $dir = if ($d % 2 -eq 0) { -1 } else { 1 }
    $dx = $ox + $cx + [int]($dir * (10 + $f * 6 + ($d * 3)))
    $dy = 32 - [int]([Math]::Sin(($f / 6.0) * [Math]::PI) * (18 + ($d % 3) * 6))
    Px $g $dx $dy 4 4 (Col 168 162 158 $al)
  }
}
Save-Sheet $sh $bossDir 'boss_fx_leap_shockwave.png'
