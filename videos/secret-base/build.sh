#!/usr/bin/env bash
# Whole film from scratch: voice -> frames -> mix -> mp4. Pass --keep-voice to reuse build/voice.wav.
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p build out
[ -d node_modules/three ] || npm install
[ "${1:-}" = "--keep-voice" ] && [ -f build/voice.wav ] || python3 audio/voice.py
rm -rf build/frames; node render.mjs --out build/frames; python3 audio/mix.py
ffmpeg -y -loglevel error -framerate 30 -i build/frames/%05d.jpg -i build/master.wav -map 0:v -map 1:a \
  -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset slow -crf 17 -profile:v high \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 256k -ar 48000 -movflags +faststart -t "$(python3 -c "import json;print(json.load(open('build/timeline.json'))['total'])")" out/secret-base.mp4
echo "out/secret-base.mp4"
