#!/bin/sh
# Regenerates every picture of the landing page in site/img from the real game renderer.
# Needs the dev server: npx vite --port 5179 --strictPort
set -e
cd "$(dirname "$0")/../.."
OUT=site/img
TMP=$(mktemp -d)
mkdir -p "$OUT"

# Game screens, captured at 1.5x of a 1280x800 tablet and saved as WebP in several widths.
shot() { # <name> <query>
  ./scripts/site/shot.sh "?shot=$2" 1280 800 "$TMP/$1.png" 1.5
  for w in 640 960 1280; do
    cwebp -quiet -q 80 -m 6 -resize "$w" 0 "$TMP/$1.png" -o "$OUT/$1-$w.webp"
  done
}
shot hero 271
shot tricks 480
shot guide 3
shot story story
shot book book

# Share image (1200x630), drawn by scripts/site/og.html around the hero screenshot.
cwebp -quiet -q 90 -resize 960 0 "$TMP/hero.png" -o "$TMP/og-shot.webp"
cp "$TMP/og-shot.webp" site/og-shot.tmp.webp
./scripts/site/shot.sh "scripts/site/og.html" 1200 630 "$TMP/og.png" 1
rm site/og-shot.tmp.webp
# Social sites want PNG or JPEG; JPEG keeps it far smaller than PNG for this gradient art.
ffmpeg -loglevel error -y -i "$TMP/og.png" -q:v 3 "$OUT/og.jpg"

# Favicons from the launcher icon art.
./scripts/icon/shot.sh full 180 "$TMP/apple.png"
./scripts/icon/shot.sh full 64 "$TMP/fav.png"
./scripts/icon/shot.sh full 192 "$TMP/icon192.png"
cp "$TMP/apple.png" "$OUT/apple-touch-icon.png"
cp "$TMP/fav.png" "$OUT/favicon.png"
cwebp -quiet -q 85 "$TMP/icon192.png" -o "$OUT/icon-192.webp"

rm -rf "$TMP"
ls -l "$OUT"
