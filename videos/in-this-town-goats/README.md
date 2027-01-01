# In This Town, Goats Make You Fast

A 53-second glossy low-poly short (1080x1920, 30 fps). In this town you gain a speed level every time you eat a goat. The dinosaur is level zero.

`in_this_town_goats.mp4` is the finished video. Title, description and tags to paste are in `story.json` under `post`.

## Build it again

```
npm install
./build.sh            # frames, sound, MP4
./build.sh --voice    # record the voice again first (edge-tts, needs internet)
```

Look at single moments without rendering the whole film: `node render.mjs --stills 2.5,25.9,40` writes to `build/stills`.

## What is where

| File | What it does |
| --- | --- |
| `story.json` | the spoken lines and the post text |
| `src/film.js` | every shot, the speed meter, captions and sound cues |
| `src/cast.js` | dinosaur, goats, snail, townsfolk, car |
| `src/town.js` | street, bakery, meadow, night house, brick wall, little planet |
| `src/kit.js` | glossy materials, studio reflections, mirror floor, bloom and focus |
| `audio/voice.py` | records the lines and the word timings |
| `audio/sound.py`, `audio/mix.py` | every effect and the music, made in code, mixed to -14 LUFS |

Every frame depends only on the time `t`, and every cue hangs off a spoken word. Change a line in `story.json`, run `./build.sh --voice`, and the picture follows the new timing. A few cues point at a word by its position in the line, so check those shots after a rewrite.
