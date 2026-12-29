#!/bin/bash
# ./build.sh [--voice]   frames -> sound -> out/b2-bomber.mp4   (--voice records the lines again first)
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p out
[[ "${1:-}" == --voice ]] && python3 audio/voice.py .
rm -rf build/frames; node render.mjs --workers "${WORKERS:-4}"; python3 audio/mix.py .
n=$(ls build/frames/*.jpg | wc -l); title=$(python3 -c "import json;print(json.load(open('story.json'))['title'])")
ffmpeg -y -loglevel error -framerate 30 -i build/frames/%05d.jpg -i build/master.wav -frames:v "$n" -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset medium -crf 17 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 256k -movflags +faststart -metadata title="$title" out/b2-bomber.mp4
ls -la out/b2-bomber.mp4
