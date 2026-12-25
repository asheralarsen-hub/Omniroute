# Moss: vertical 3D horror shorts

A set of Shorts about a very polite dinosaur. Everything on screen is built in code and path traced with Blender's Cycles engine; episode 4 adds open (CC0) scans and human base meshes. The scores and sound effects are synthesised, so there is no licensed audio.

| Episode | Length | Idea |
|---|---|---|
| `ep1_garden` | 0:55 | Every friend who leaves Moss gets a flower. Then you find out why. |
| `ep2_rules` | 0:46 | Five rules for surviving a visit, told by someone who broke the first one. |
| `ep3_trailcam` | 0:49 | A trail camera is hidden in his garden for six nights. |
| `ep4_bodycam` | 0:52 | **Graphic.** A police body camera follows a 911 call to his door. |

## Files

Each episode folder holds `script.py` (voices and lines), `timeline.py` (the cut, derived from the word timings), `shots.py`, `score.py`, `style.py` (grade, captions, overlays) and `YOUTUBE.md` (title, description, upload settings).

| Shared file | What it does |
|---|---|
| `lib.py` | Moss, his friends, wind-blown grass, flowers, sky, lights, materials |
| `sets.py` | Meadow, cottage, tea room, rain, glowing eyes, roots, dust |
| `synth.py` | Instruments, sound effects, voice chain, mix |
| `narration.py` | Records the voice lines (Edge neural voices) with word timings |
| `render.py` | Renders one shot and resumes where it stopped |
| `finish.py` | Motion smoothing, glow, grade, captions, MP4 |
| `run.sh` | Runs any of these for one episode |

## Rebuild an episode

```bash
pip install bpy edge-tts numpy scipy opencv-python-headless pillow
export MOSS_WORK=/path/to/work        # one work folder per episode
export MOSS_FONTS=/path/to/fonts      # zilla.ttf (Zilla Slab 700), oswald.ttf (Oswald 700), vt.ttf (VT323)
EP=ep2_rules

python narration.py $EP $MOSS_WORK/tts
./run.sh $EP $EP/timeline.py                          # prints the shot list
./run.sh $EP render.py $MOSS_WORK/frames r01_invite --size 612x1088 --spp 6 --fps 12    # once per shot
./run.sh $EP $EP/score.py $MOSS_WORK/mix.wav
./run.sh $EP finish.py $MOSS_WORK/frames $MOSS_WORK/mix.wav out.mp4
```

Shots render at 12 fps and are smoothed to 24. Exceptions are listed in `RATES` in each `style.py`, and their frames go in a folder with the rate added to the name:

- Episode 2: `r01_invite`, `r03_portraits` and `r04_window` are a true 24 fps (`frames_24`), because rain and fast pans don't smooth cleanly.
- Episode 3: 8 fps on purpose, like a real trail camera. Its last shot, `c09_door`, is a true 24 fps (`frames_24`).

- Episode 4: `c07_turn` and `c10_grin` are a true 24 fps (`frames_24`). Use `--spp 3`; the body-camera grain hides the difference.

Episode 4 also needs its assets:

```bash
pip install scikit-image numba
git clone --depth 1 https://github.com/makehumancommunity/makehuman
python ep4_bodycam/fetch_assets.py assets
export MH_REPO=$PWD/makehuman MH_ASSETS=$PWD/assets/mh PH_ASSETS=$PWD/assets/ph
```

Its own files are `human.py` (posable people), `sculpt.py` (sculpting kit), `real.py` (realistic materials), `gore.py` (blood, wounds) and `stage.py` (house, victims, stomach). It also needs `cap.ttf` (Fredoka) in the fonts folder for the door sign.

Preview a single moment with `./run.sh $EP render.py out r07_listen --still .5,.95 --size 360x640`.
