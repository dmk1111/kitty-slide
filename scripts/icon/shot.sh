#!/bin/sh
# usage: shot.sh <layer> <size> <out.png> [width]
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
W=${4:-$2}
PROFILE=$(mktemp -d)
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$PROFILE" \
  --default-background-color=00000000 --force-device-scale-factor=1 \
  --window-size="$W,$2" --virtual-time-budget=3000 \
  --screenshot="$3" "http://localhost:5179/scripts/icon/index.html?layer=$1&size=$2" >/dev/null 2>&1
