#!/bin/sh
# Subsets Eczar ExtraBold (OFL-1.1) to the glyphs the display face is used for:
# the hero numerals in both scripts and the पात्रो wordmark. (Rozha One, used
# before, draws ०-९ as Latin 0-9.) The full Devanagari file is ~47 KB; the subsets are a few KB, which is what the page budget allows
# (.arch/0001 §3b). Body text uses the reader's system Devanagari font.
#
# Needs fonttools + brotli:  pip install fonttools brotli
# Usage:  tools/fonts/subset.sh <dir holding @fontsource/eczar's files/>
set -eu
src=${1:?usage: subset.sh <eczar files dir>}
out="$(dirname "$0")/../../apps/web/public/fonts"
mkdir -p "$out"
pyftsubset "$src/eczar-devanagari-800-normal.woff2" \
  --text="०१२३४५६७८९पात्रो" --layout-features='*' --flavor=woff2 \
  --output-file="$out/patro-display-deva.woff2"
pyftsubset "$src/eczar-latin-800-normal.woff2" \
  --text="0123456789" --layout-features='*' --flavor=woff2 \
  --output-file="$out/patro-display-latin.woff2"
ls -l "$out"

# The app (apps/mobile) gets one TTF holding both sets: Android loads neither
# woff2 nor CSS unicode-range, so the two subsets are merged into one face.
app="$(dirname "$0")/../../apps/mobile/assets/fonts"
mkdir -p "$app"
tmp=$(mktemp -d)
pyftsubset "$src/eczar-devanagari-800-normal.woff2" \
  --text="०१२३४५६७८९पात्रो" --layout-features='*' --output-file="$tmp/deva.ttf"
pyftsubset "$src/eczar-latin-800-normal.woff2" \
  --text="0123456789" --layout-features='*' --output-file="$tmp/latin.ttf"
fonttools merge --output-file="$app/PatroDisplay.ttf" "$tmp/deva.ttf" "$tmp/latin.ttf"
rm -r "$tmp"
ls -l "$app"
