#!/usr/bin/env bash
# Full build: picture + sound -> out/dino-vs-santa.mp4
#   ./build.sh            everything            ./build.sh mux    only join finished shots and sound
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p out/audio
if [ "${1:-all}" = all ]; then
  node cues.mjs out/cues.json
  node render.mjs --w 1920 --jobs "${JOBS:-3}" --out out/seg --crf 12
  (cd audio && python3 music.py ../out/audio && python3 voices.py ../out/audio && python3 sfx.py ../out/audio)
fi
(cd audio && python3 mix.py ../out/audio ../out/cues.json ../out/audio/mix.wav)
ls out/seg/*.mp4 | sort | sed "s#.*#file '$PWD/&'#" > out/list.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i out/list.txt -i out/audio/mix.wav -map 0:v -map 1:a -c:v libx264 -preset "${PRESET:-medium}" -crf "${CRF:-20}" -maxrate 9M -bufsize 18M -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart -shortest out/dino-vs-santa.mp4
ls -la out/dino-vs-santa.mp4
