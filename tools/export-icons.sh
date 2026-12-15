#!/bin/sh
# Exports the PNG icons from tools/icon.html with headless Chrome (macOS path).
# Headless Chrome has a minimum window size, so render at 512 px and scale down with sips.
set -e
cd "$(dirname "$0")/.."
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
shot() { "$CHROME" --headless --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --window-size=512,512 --screenshot="$1" "file://$PWD/tools/icon.html$2" 2>/dev/null; }
shot icons/icon-512.png ""
shot icons/icon-maskable-512.png "#maskable"
shot /tmp/my-day-square.png "#square"
sips -z 192 192 icons/icon-512.png --out icons/icon-192.png >/dev/null
sips -z 180 180 /tmp/my-day-square.png --out icons/icon-180.png >/dev/null
rm /tmp/my-day-square.png
