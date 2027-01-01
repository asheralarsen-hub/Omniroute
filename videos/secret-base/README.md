# Secret base (9:16 short)

34-second vertical 3D video: the low-poly gator shows how to build a cozy secret base under the lawn.
Everything is code: Three.js for the picture, edge-tts for the voice, numpy for the music and effects.

```bash
./build.sh               # voice, frames, mix, out/secret-base.mp4 (1080x1920, 30 fps)
./build.sh --keep-voice  # same, reusing the recorded voice
```

Needs Node 22+, Playwright with Chromium, FFmpeg and Python with `edge-tts numpy scipy soundfile`.

| Want to change | Edit |
| --- | --- |
| What he says, the voice | `LINES`, `VOICE` in `audio/voice.py` |
| Shots, jokes, camera, captions | `src/film.js` |
| The character, the duck | `src/gator.js` |
| The base, the props, the lawn | `src/world.js` |
| Music and sound effects | `audio/mix.py` |

Most cuts follow the measured word times in `build/timeline.json`; a few gags use fixed seconds in `src/film.js`,
so check those after changing the script. Preview: serve this folder and open `index.html`.
Check single frames: `node render.mjs --out /tmp/check --scale .5 --times 0,2.6,15.3`.

Font: Lilita One (SIL Open Font License, `vendor/lilita-one-LICENSE.txt`).
