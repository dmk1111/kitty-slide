#!/bin/sh
# usage: shot.sh <url-path-and-query> <width> <height> <out.png> [scale]
# Screenshots a page of the running dev server (npx vite --port 5179) in a fresh headless Chrome profile.
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PROFILE=$(mktemp -d)
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$PROFILE" \
  --force-device-scale-factor="${5:-1}" --window-size="$2,$3" --virtual-time-budget=4000 \
  --screenshot="$4" "http://localhost:5179/$1" >/dev/null 2>&1
