# Gator shorts (ten 9:16 stories)

Ten vertical 3D shorts, 25 to 36 seconds each, with the same low-poly gator and a different story every time.
Everything is code: Three.js for the picture, edge-tts for the voices, numpy for the music and effects.

| Episode | Opening line |
| --- | --- |
| `01-donut-heist` | I have thirty seconds to steal this donut. |
| `02-island-blinked` | Day three on this island. Today, it blinked. |
| `03-future-machine` | This vending machine sells the future. |
| `04-one-inch-tall` | I'm one inch tall, and the vacuum just turned on. |
| `05-under-the-bed` | Something under my bed keeps knocking. |
| `06-moon-in-my-yard` | Last night the moon fell in my yard. |
| `07-sold-my-shadow` | I sold my shadow for five dollars. |
| `08-button-six` | My elevator has five floors. So why is there a button for six? |
| `09-high-noon` | At high noon, one of us leaves this town. |
| `10-turbo` | I bet my house on a snail. |

```bash
npm ci                              # three.js
./build.sh 01-donut-heist --voice   # voices, frames, mix, out/01-donut-heist.mp4 (1080x1920, 30 fps)
./build.sh 01-donut-heist           # same, reusing the recorded voices in build/
```

`--voice` is needed on a fresh clone, because recordings are not in git. A new recording can shift word times a little;
the scenes follow the measured times. Needs Node 22+, Playwright with Chromium, FFmpeg and Python with
`edge-tts numpy scipy soundfile`.

| Want to change | Edit |
| --- | --- |
| Lines, voices, title, description, tags | `episodes/<name>/story.json` |
| Shots, jokes, camera, sound cues, music sections | `episodes/<name>/scene.js` |
| The gator, the duck, their clothes | `engine/actors.js` |
| Houses, trees, rooms, clouds | `engine/props.js` |
| Captions, lights, particles, the shot timeline | `engine/stage.js` |
| Voice cast, sound effects, music styles, levels | `engine/voice.py`, `engine/sound.py`, `engine/mix.py` |

Scenes cut on words: `w('hook', 3)` is the start of the fourth word of the line `hook`, `at(id)` and `till(id)` are
the line's start and end. A frame depends only on its time, so any frame can be drawn alone:
`node render.mjs --ep 10-turbo --out /tmp/check --scale .3 --times 0,2.6,15.3`.

Font: Lilita One (SIL Open Font License, licence in `vendor/`).
