#!/bin/sh
# Rebuilds the film from source: sh build.sh   (needs the Lemo-Opuscar library with its core, voice and music tools; set LIB to its path)
set -e
LIB="${LIB:-$HOME/lemo-opuscar}"; export LIB
P="$(cd "$(dirname "$0")" && pwd)"; PY="$LIB/.venv/bin/python"; mkdir -p "$P/out/stems"; cd "$LIB"
node core/render/events.mjs "$P"
for i in 0 1 2 3; do "$PY" "$P/audio/music.py" $i & done; "$PY" "$P/audio/sfx.py" & "$PY" "$P/audio/vo.py" & wait
"$PY" "$P/audio/mix.py"
node core/render/video.mjs "$P" --workers 4
sh core/render/mux.sh "$P/out/video.mp4" "$P/out/mix.wav" "$P/out/master.mp4" 24 0
ffmpeg -v error -y -i "$P/out/master.mp4" -c:v libx264 -preset medium -crf 25 -tune animation \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a copy -movflags +faststart "$P/santa-vs-duskwick.mp4"
