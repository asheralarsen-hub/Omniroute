#!/bin/sh
# Rebuilds the film: voices -> mix -> picture -> dino-fight.mp4. Needs the Lemo-Opuscar library with its core, voice and music packages.
set -e
LIB="${LIB:-$HOME/lemo-opuscar}"; export LIB
HERE=$(cd "$(dirname "$0")" && pwd); cd "$LIB"
# new voice takes (optional): .venv/bin/python core/tts/tts.py "$HERE/audio/lines.json" "$HERE/audio/raw"
.venv/bin/python "$HERE/audio/voice.py"
.venv/bin/python "$HERE/audio/mix.py"
node core/render/video.mjs "$HERE" --fps 30 --workers "${WORKERS:-4}" --size 1080x1920 --out "$HERE/out/video.mp4"
LEMO_COLOR=bt709 sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/dino-fight.mp4" 30 0
