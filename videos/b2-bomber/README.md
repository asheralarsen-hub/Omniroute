# I built a B-2 bomber to hide from a duck (9:16 short)

44-second vertical 3D video. The low-poly gator has to hide a bomber wider than a football field from a duck with a
radar: he eats the tail, buries the engines, cools the exhaust, tiles the skin, x-rays the cockpit and, by mistake,
himself. The last word leads back into the first line, so it loops.

Everything is code: Three.js for the picture, edge-tts for the voices, numpy for the music and effects.

```bash
npm ci              # three.js
./build.sh --voice  # voices, frames, mix, out/b2-bomber.mp4 (1080x1920, 30 fps)
./build.sh          # same, reusing the recorded voices in build/
```

`--voice` is needed on a fresh clone, because recordings are not in git. A new recording can shift word times a little;
the shots follow the measured times. Needs Node 22+, Playwright with Chromium, FFmpeg and Python with
`edge-tts numpy scipy soundfile`.

| Want to change | Edit |
| --- | --- |
| Lines, title, description, tags | `story.json` |
| Shots, jokes, camera, sound cues | `src/film.js` |
| The bomber, what is inside it, the x-ray look | `src/plane.js` |
| The gator, the duck, their clothes | `src/actors.js` |
| Captions, radar scope, heat vision, lights | `src/stage.js` |
| Voice cast, effects, the beat, levels | `audio/voice.py`, `audio/sound.py`, `audio/mix.py` |

Check single frames: `node render.mjs --out /tmp/check --scale .4 --times 0,8.9,38.5`.

## What is real and what is a joke

Real: the 172 ft wingspan against a 160 ft wide football field, about $2.1 billion per aircraft with development
included, no tail, computer-controlled flight because a flying wing is unstable, engines buried in the wing behind
curved intakes, exhaust mixed with cool air and let out on top, radar-absorbing skin, a crew of two, a toilet, and a
44-hour mission in 2001. Sources:
[Northrop Grumman](https://www.northropgrumman.com/what-we-do/aircraft/b-2-stealth-bomber/10-fast-facts) (wingspan,
44 hours), [Wikipedia](https://en.wikipedia.org/wiki/Northrop_B-2_Spirit) (cost, engines, exhaust mixing, skin, crew,
toilet) and [BoltFlight](https://boltflight.com/how-the-b-2-spirit-uses-s-shaped-engine-ducts-to-outsmart-radar-and-heat-seeking-missiles/)
(curved intakes, exhaust on top). The field width is the standard American football field.

Less certain: the "4 flight computers" label. Wikipedia describes the flight controls as "quadruplex", which means four
parallel channels, but no source read for this film states the number of computers outright.

Simplified: the "radar sees a barn / a truck / a bird" labels are a gag, not measurements. The insides are a cartoon
layout, not a technical drawing.

Font: Lilita One (SIL Open Font License, `vendor/lilita-one-LICENSE.txt`).
