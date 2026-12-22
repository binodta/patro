#!/bin/sh
# Subsets Rozha One (OFL-1.1) to the glyphs the display face is used for: the
# hero numerals in both scripts and the पात्रो wordmark. The full Devanagari
# file is ~73 KB; the subsets are a few KB, which is what the page budget allows
# (.arch/0001 §3b). Body text uses the reader's system Devanagari font.
#
# Needs fonttools + brotli:  pip install fonttools brotli
# Usage:  tools/fonts/subset.sh <dir holding @fontsource/rozha-one's files/>
set -eu
src=${1:?usage: subset.sh <rozha-one files dir>}
out="$(dirname "$0")/../../apps/web/public/fonts"
mkdir -p "$out"
pyftsubset "$src/rozha-one-devanagari-400-normal.woff2" \
  --text="०१२३४५६७८९पात्रो" --layout-features='*' --flavor=woff2 \
  --output-file="$out/patro-display-deva.woff2"
pyftsubset "$src/rozha-one-latin-400-normal.woff2" \
  --text="0123456789" --layout-features='*' --flavor=woff2 \
  --output-file="$out/patro-display-latin.woff2"
ls -l "$out"
