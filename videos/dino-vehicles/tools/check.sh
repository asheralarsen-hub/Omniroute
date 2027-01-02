#!/bin/bash
# Check a finished short: tools/check.sh <episode> -> size, length, black/frozen/silent stretches, loudness, out/sheet_<episode>.png
cd "$(dirname "$0")/.."; f=out/$1.mp4
echo "== $1 $(ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration,size -of csv=p=0 "$f" | tr '\n' ' ')"
ffmpeg -hide_banner -nostats -i "$f" -vf "scale=270:-2,blackdetect=d=0.15:pix_th=0.06,freezedetect=n=-55dB:d=0.7" -af "silencedetect=n=-45dB:d=0.4,ebur128=peak=true" -f null - 2>&1 | grep -E 'black_start|freeze_(start|duration)|silence_(start|end)|^ +I:|Peak:'
ffmpeg -v error -i "$f" -vf "fps=2/3,scale=200:-2,tile=8x3:padding=4" -frames:v 1 -y "out/sheet_$1.png"
