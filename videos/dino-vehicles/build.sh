#!/bin/bash
# ./build.sh [--voice] <episode> ...   frames -> sound -> out/<episode>.mp4   (--voice records the lines again first)
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p out; voice=; [[ "${1:-}" == --voice ]] && { voice=1; shift; }
for ep in "$@"; do d=episodes/$ep; [[ $voice ]] && python3 engine/audio/voice.py $d
  rm -rf $d/build/frames; node render.mjs $ep --workers "${WORKERS:-4}"; python3 engine/audio/mix.py $d
  n=$(ls $d/build/frames/*.jpg | wc -l); title=$(python3 -c "import json;print(json.load(open('$d/story.json'))['title'])")
  ffmpeg -y -loglevel error -framerate 30 -i $d/build/frames/%05d.jpg -i $d/build/master.wav -frames:v "$n" -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset medium -crf "${CRF:-20}" -maxrate 11M -bufsize 22M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 256k -movflags +faststart -metadata title="$title" out/$ep.mp4
  ls -la out/$ep.mp4; done
