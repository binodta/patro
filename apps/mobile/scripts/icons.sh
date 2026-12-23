#!/bin/sh
# Draws the app's icons in assets/: the 400bc eyes (brand/icon-square.svg) on
# sindoor. Android crops an adaptive icon to the middle 72 of its 108 units
# and promises only a circle of 66, so its eyes are drawn 55 wide.
# Needs ImageMagick. Run from the repo root, then `npx expo prebuild`.
set -e
OUT=apps/mobile/assets
RED='#d0201a'
CREAM='#fafaf8'

# eyes <units across the canvas> <white> <pupil>: brand/icon-square.svg's circles,
# centred, in a canvas that many of its units wide. Drawn at 4096, then reduced.
eyes() {
  awk -v u="$1" -v w="$2" -v p="$3" 'BEGIN {
    s = 4096 / u; c = 2048
    split("18.8 45.2", x, " ")
    for (i = 1; i <= 2; i++) {
      if (w != "") circle(w, x[i], 32, 12.6)
      if (p != "") circle(p, x[i] + 3.8, 35, 6)
    }
  }
  function circle(f, x, y, r) {
    printf "fill %s circle %.1f,%.1f %.1f,%.1f ", f, c + (x-32)*s, c + (y-32)*s, c + (x-32+r)*s, c + (y-32)*s
  }'
}
draw() { # <ground> <drawing> <size> <file>
  convert -size 4096x4096 "xc:$1" -draw "$2" -resize "$3x$3" -strip "PNG32:$OUT/$4"
}
ADAPTIVE=$(awk 'BEGIN { print 108 * 51.6 / 55 }')

draw "$RED" "$(eyes 64 "$CREAM" "$RED")" 1024 icon.png
draw "$RED" "$(eyes 58 "$CREAM" "$RED")" 48 favicon.png
draw none "$(eyes "$ADAPTIVE" "$CREAM" "$RED")" 1024 android-icon-foreground.png
convert -size 1024x1024 "xc:$RED" -strip "PNG24:$OUT/android-icon-background.png"
# One colour, for themed icons: the pupils are holes.
convert -size 4096x4096 xc:none -draw "$(eyes "$ADAPTIVE" white '')" \
  \( -size 4096x4096 xc:none -draw "$(eyes "$ADAPTIVE" '' white)" \) \
  -compose DstOut -composite -resize 1024x1024 -strip "PNG32:$OUT/android-icon-monochrome.png"
