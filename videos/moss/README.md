# Moss: a 55-second vertical 3D short

Everything on screen is built in code and path traced with Blender's Cycles engine. The score and sound effects are synthesised, so there is no licensed audio.

| File | What it does |
|---|---|
| `narration.py` | Records the voice lines (Edge neural voices) with word timings |
| `timeline.py` | Turns the word timings into the cut; every shot is timed from here |
| `lib.py` | Moss, his friends, wind-blown grass, flowers, sky, lights, materials |
| `sets.py` | Meadow, cottage, tea room, underground |
| `shots.py` | The 14 shots: staging, acting, camera |
| `render.py` | Renders one shot and resumes where it stopped |
| `audio.py` | Score, sound design, voice mix |
| `finish.py` | Motion smoothing, glow, grade, captions, MP4 |
| `YOUTUBE.md` | Title, description, upload settings |

## Rebuild

```bash
pip install bpy edge-tts numpy scipy opencv-python-headless pillow
export MOSS_WORK=/path/to/work MOSS_FONT=/path/to/Fredoka-Bold.ttf

python narration.py $MOSS_WORK/tts
python timeline.py                                   # prints the shot list
for s in s01_hook s02_pip s03_gone s04_yellow s05_rosie s06_red s07_row \
         s08_field s09_cups s10_knock s11_door s12_smile s13_under s14_white; do
  python render.py $MOSS_WORK/frames $s --size 612x1088 --spp 8
done
python audio.py $MOSS_WORK/mix.wav --check
python finish.py $MOSS_WORK/frames $MOSS_WORK/mix.wav moss.mp4
```

Preview a single moment with `python render.py out s12_smile --still .5,.95 --size 360x640`.
