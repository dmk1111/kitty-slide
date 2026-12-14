#!/bin/sh
# Renders the launcher icon from scripts/icon/icon.ts into the Android resources and store/.
# Needs the Vite dev server on port 5179 (npx vite --port 5179) and Google Chrome.
set -e
cd "$(dirname "$0")"
RES=../../android/app/src/main/res
for pair in mdpi:1 hdpi:1.5 xhdpi:2 xxhdpi:3 xxxhdpi:4; do
  d=${pair%%:*}
  f=${pair##*:}
  big=$(awk "BEGIN { print int(108 * $f + 0.5) }")
  small=$(awk "BEGIN { print int(48 * $f + 0.5) }")
  ./shot.sh fg "$big" "$RES/mipmap-$d/ic_launcher_foreground.png"
  ./shot.sh bg "$big" "$RES/mipmap-$d/ic_launcher_background.png"
  ./shot.sh legacy "$small" "$RES/mipmap-$d/ic_launcher.png"
  ./shot.sh legacy-round "$small" "$RES/mipmap-$d/ic_launcher_round.png"
done
mkdir -p ../../store
./shot.sh store 512 ../../store/icon-512.png
./shot.sh preview 300 ../../store/icon-preview.png 900
