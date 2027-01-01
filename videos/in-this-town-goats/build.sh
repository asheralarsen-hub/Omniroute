#!/bin/bash
# ./build.sh [--voice]   frames -> sound -> in_this_town_goats.mp4      (--voice records the lines again first)
# needs: node 22 + npm install, playwright with chromium, python3 (numpy scipy soundfile edge-tts), ffmpeg
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p build
[[ "${1:-}" == --voice || ! -f build/voice.wav ]] && python3 audio/voice.py .
[[ "${KEEP:-}" ]] || rm -rf build/frames          # KEEP=1 only renders the frames that are missing
node render.mjs --workers "${WORKERS:-4}"; python3 audio/mix.py .
n=$(ls build/frames/*.jpg | wc -l); title=$(python3 -c "import json;print(json.load(open('story.json'))['title'])")
ffmpeg -y -loglevel error -framerate 30 -i build/frames/%05d.jpg -i build/master.wav -frames:v "$n" -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -preset medium -crf "${CRF:-20}" -maxrate 11M -bufsize 22M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 256k -movflags +faststart -metadata title="$title" in_this_town_goats.mp4
ls -la in_this_town_goats.mp4
