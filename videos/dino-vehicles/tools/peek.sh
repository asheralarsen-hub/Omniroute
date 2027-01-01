#!/bin/bash
# Test frames on one sheet: tools/peek.sh <episode> <times,comma> [scale .3] [columns 8] -> out/peek_<episode>.png
cd "$(dirname "$0")/.."; d=$(mktemp -d); c=${4:-8}; mkdir -p out
node render.mjs "$1" --out "$d" --scale "${3:-.3}" --times "$2" | grep -v "^frames\|^done"
n=$(ls "$d"/*.jpg | wc -l)
ffmpeg -y -loglevel error -pattern_type glob -i "$d/*.jpg" -vf "tile=${c}x$(( (n+c-1)/c )):padding=6" -frames:v 1 "out/peek_$1.png"
rm -rf "$d"; echo "$n frames out/peek_$1.png"
