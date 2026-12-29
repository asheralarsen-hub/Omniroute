# Gator builds vehicles (9:16 shorts)

Vertical 3D cartoons. One low-poly gator builds a vehicle, x-rays it to show how it works, and a duck gets in the way.
Every film has its own story, and the end of each one leads back into its first line, so they loop.

| Episode | Title | Length |
| --- | --- | --- |
| `b2-bomber` | I Built a B-2 Bomber to Hide From a Duck | 44 s |
| `submarine` | I Built a Silent Submarine. Then I Got Hiccups. | 36 s |
| `race-car` | This Car Can Drive on the Ceiling. So I Tried It. | 39 s |
| `tank` | I Built a 64-Ton Tank to Protect One Cup of Tea | 40 s |
| `bullet-train` | This Bullet Train Stole a Bird's Face | 39 s |

Everything is code: Three.js for the picture, edge-tts for the voices, numpy for the music and effects.

```bash
npm ci                                 # three.js
./build.sh --voice submarine tank      # voices, frames, mix, out/<episode>.mp4 (1080x1920, 30 fps)
./build.sh submarine                   # same, reusing the recorded voices
```

`--voice` is needed on a fresh clone, because recordings are not in git. A new recording can shift word times a little;
the shots follow the measured times. Needs Node 22+, Playwright with Chromium, FFmpeg and Python with
`edge-tts numpy scipy soundfile`.

| Want to change | Edit |
| --- | --- |
| Lines, music, title, description, tags | `episodes/<name>/story.json` |
| Shots, vehicle, jokes, camera, sound cues | `episodes/<name>/film.js` (the bomber itself is in `plane.js`) |
| The gator, the duck, their clothes | `engine/actors.js` |
| X-ray look, scan line | `engine/xray.js` |
| Checklist, dials, sound rings, clouds, the gator's skeleton | `engine/kit.js` |
| Captions, radar scope, heat vision, lights | `engine/stage.js` |
| Voice cast, effects, music, levels | `engine/audio/` |

Check single frames: `node render.mjs tank --out /tmp/check --scale .4 --times 0,8.9,38.5`.

A new film is a new folder in `episodes/` with a `story.json` and a `film.js` that starts from `engine/kit.js`.

## What is real and what is a joke

The insides are cartoon layouts, not technical drawings. The dials and gauges ("duck hears a fish", "tunnel says quack",
the tea level) are jokes. The speedometer readings are made up apart from the 130 mph mark.

**Submarine.** Real: pump-jet propulsion inside a duct, rubbery tiles that absorb sonar, 377 ft, reactor fuel that can
last up to 30 years, oxygen made from seawater, food as the limit on time under water, and an Xbox controller for the
periscope mast. The figures are for the US Virginia class or for nuclear submarines in general.
Sources: [nuclear submarines](https://en.wikipedia.org/wiki/Nuclear_submarine),
[Virginia class](https://en.wikipedia.org/wiki/Virginia-class_submarine),
[anechoic tiles](https://en.wikipedia.org/wiki/Anechoic_tile),
[CBS News on the controller](https://www.cbsnews.com/news/xbox-360-controllers-periscopes-navy-submarines/).
"The quietest machine in the ocean" is the gator bragging.

**Race car.** Real: inverted wings, tunnels under the floor, a 1.6-litre engine with up to 950 hp, brakes up to 1,000 °C,
and the 1.80-second pit stop. The ceiling is **theory only**: a University of Leicester student paper puts the lowest
speed at 211 km/h (131 mph) and also says a real attempt would not work. Nobody has done it.
Sources: [Leicester paper](https://journals.le.ac.uk/index.php/pst/article/view/5066),
[Science Focus](https://www.sciencefocus.com/future-technology/in-theory-could-you-drive-an-f1-car-on-the-roof-of-a-tunnel),
[Formula One car](https://en.wikipedia.org/wiki/Formula_One_car),
[ground effect](https://en.wikipedia.org/wiki/Ground_effect_(cars)),
[pit stops](https://en.wikipedia.org/wiki/Pit_stop).

**Tank.** Real: 64 tonnes and 1,200 hp (Challenger 2), armour that layers metal and ceramic, a stabilised gun, a kettle
in British tanks, and less ground pressure than a car. The labels are rounded from 103 kPa for an M1 Abrams (15 psi) and
205 kPa for a passenger car (30 psi).
Sources: [Challenger 2](https://en.wikipedia.org/wiki/Challenger_2),
[Chobham armour](https://en.wikipedia.org/wiki/Chobham_armour), [gun stabilisers](https://en.wikipedia.org/wiki/Gun_stabilizer),
[boiling vessel](https://en.wikipedia.org/wiki/Boiling_vessel), [ground pressure](https://en.wikipedia.org/wiki/Ground_pressure).

**Bullet train.** Real: the tunnel boom, the 500 Series nose shaped after a kingfisher's beak, 300 km/h (186 mph), the
train that left 20 seconds early and the apology for it, and a maglev that floats about 10 cm (4 in) up on magnets. The early train
was a Tsukuba Express commuter train in 2017, not a bullet train; the film only says "one train".
Sources: [500 Series](https://en.wikipedia.org/wiki/500_Series_Shinkansen),
[Trellis on the engineer and the kingfisher](https://trellis.net/article/how-one-engineers-birdwatching-made-japans-bullet-train-better),
[piston effect](https://en.wikipedia.org/wiki/Piston_effect), [SCMaglev](https://en.wikipedia.org/wiki/SCMaglev),
[RNZ on the apology](https://www.rnz.co.nz/news/world/344053/sincere-apologies-for-train-s-20-second-early-departure).

**B-2 bomber.** Real: the 172 ft wingspan against a 160 ft wide football field, about $2.1 billion per aircraft with
development included, no tail, computer-controlled flight because a flying wing is unstable, engines buried in the wing
behind curved intakes, exhaust mixed with cool air and let out on top, radar-absorbing skin, a crew of two, a toilet, and
a 44-hour mission in 2001. Less certain: the "4 flight computers" label. Wikipedia calls the flight controls
"quadruplex", which means four parallel channels, but no source read for this film states the number of computers.
Sources:
[Northrop Grumman](https://www.northropgrumman.com/what-we-do/aircraft/b-2-stealth-bomber/10-fast-facts) (wingspan,
44 hours), [Wikipedia](https://en.wikipedia.org/wiki/Northrop_B-2_Spirit) (cost, engines, exhaust mixing, skin, crew,
toilet) and [BoltFlight](https://boltflight.com/how-the-b-2-spirit-uses-s-shaped-engine-ducts-to-outsmart-radar-and-heat-seeking-missiles/)
(curved intakes, exhaust on top). The field width is the standard American football field.

Font: Lilita One (SIL Open Font License, `vendor/lilita-one-LICENSE.txt`).
