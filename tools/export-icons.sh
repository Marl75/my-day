#!/bin/sh
# Exports the PNG icons from tools/icon.html with headless Chrome (macOS path).
set -e
cd "$(dirname "$0")/.."
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
# Headless Chrome has a minimum window size, so render at 512 px and scale down with sips.
"$CHROME" --headless --hide-scrollbars --force-device-scale-factor=1 --window-size=512,512 --screenshot="icons/icon-512.png" "file://$PWD/tools/icon.html" 2>/dev/null
for size in 180 192; do sips -z $size $size icons/icon-512.png --out "icons/icon-$size.png" >/dev/null; done
"$CHROME" --headless --hide-scrollbars --force-device-scale-factor=1 --window-size=512,512 --screenshot="icons/icon-maskable-512.png" "file://$PWD/tools/icon.html#maskable" 2>/dev/null
