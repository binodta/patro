#!/bin/sh
# Draws the installed web app's icons in apps/tools/public/icons/, served at /icons (.arch/0022): the
# 400bc eyes (brand/icon-square.svg) on sindoor, as the Android app's
# apps/mobile/scripts/icons.sh draws them. A maskable icon may be cropped to
# a circle of 80% of its width, so its eyes are drawn 68% wide.
# Needs ImageMagick. Run from the repo root.
set -e
OUT=apps/tools/public/icons
RED='#d0201a'
CREAM='#fafaf8'

# eyes <units across the canvas>: brand/icon-square.svg's circles, centred,
# in a canvas that many of its units wide. Drawn at 4096, then reduced.
eyes() {
  awk -v u="$1" -v w="$CREAM" -v p="$RED" 'BEGIN {
    s = 4096 / u; c = 2048
    split("18.8 45.2", x, " ")
    for (i = 1; i <= 2; i++) { circle(w, x[i], 32, 12.6); circle(p, x[i] + 3.8, 35, 6) }
  }
  function circle(f, x, y, r) {
    printf "fill %s circle %.1f,%.1f %.1f,%.1f ", f, c + (x-32)*s, c + (y-32)*s, c + (x-32+r)*s, c + (y-32)*s
  }'
}
draw() { # <units> <size> <file>
  convert -size 4096x4096 "xc:$RED" -draw "$(eyes "$1")" -resize "$2x$2" -strip "PNG32:$OUT/$3"
}

draw 64 192 icon-192.png
draw 64 512 icon-512.png
draw 76 512 maskable-512.png
draw 64 180 apple-touch-icon.png
