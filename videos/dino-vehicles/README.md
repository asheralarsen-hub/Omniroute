# Dino vehicles (9:16 shorts)

Vertical 3D films about one grumpy green dinosaur, a real machine, x-rays of how it works, and a duck he can't stand.
Every film has its own story, and the end of each one leads back into its first line, so they loop.

**Realistic look:** photographed skies and surfaces, scaly skin, feathers, metal, soft shadows, motion blur.

| Episode | Title | Length |
| --- | --- | --- |
| `monster-truck` | A Duck Took My Parking Spot. So I Built This. | 38 s |
| `spy-jet` | I Took the Fastest Jet in the World to Escape a Duck | 37 s |
| `icebreaker` | I Moved to the North Pole to Get Away From a Duck | 36 s |
| `space-crash` | An Asteroid Killed My Family. So I Hit One With a Spaceship. | 34 s |

**Low-poly look** (the first five):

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
python3 assets.py                      # photographed skies and surfaces for the realistic films, about 300 MB fetched
./build.sh --voice submarine tank      # voices, frames, mix, out/<episode>.mp4 (1080x1920, 30 fps)
./build.sh submarine                   # same, reusing the recorded voices
```

`--voice` is needed on a fresh clone, because recordings are not in git. A new recording can shift word times a little;
the shots follow the measured times. Needs Node 22+, Playwright with Chromium, FFmpeg and Python with
`edge-tts numpy scipy soundfile pillow`. A realistic film takes about 20 minutes to render on 4 cores.

| Want to change | Edit |
| --- | --- |
| Lines, music, title, description, tags | `episodes/<name>/story.json` |
| Shots, jokes, camera, sound cues | `episodes/<name>/film.js` |
| The vehicle | `episodes/<name>/models.js` in the realistic films, `plane.js` for the bomber, otherwise `film.js` |
| The dinosaur, the duck, their clothes | `engine/realactors.js` (realistic), `engine/actors.js` (low-poly) |
| Realistic light, lens, skies, materials | `engine/real.js`, `engine/sky.js`, `engine/pbr.js` |
| Smoke, fire, flying bits, gauges, x-ray in the realistic films | `engine/realkit.js` |
| X-ray look, scan line | `engine/xray.js` |
| Checklist, dials, sound rings, clouds, the dinosaur's skeleton (low-poly) | `engine/kit.js` |
| Captions, labels, radar scope | `engine/overlay.js` |
| Low-poly lights and heat vision | `engine/stage.js` |
| Voice cast, effects, music, levels | `engine/audio/` |

Check single frames: `node render.mjs tank --out /tmp/check --scale .4 --times 0,8.9,38.5`.

A new film is a new folder in `episodes/` with a `story.json` and a `film.js` that starts from `engine/realkit.js`
(and says `export const look = 'real'`) or from `engine/kit.js`.

## What is real and what is a joke

The insides are cartoon layouts, not technical drawings. The dials and gauges ("duck hears a fish", "tunnel says quack",
the tea level) are jokes. The race car's speedometer readings are made up apart from the 130 mph mark.

**Monster truck.** Real: 66-inch tyres, nitrogen shocks with 30 inches of travel, 1,500 hp on methanol, 12,000 lb,
0 to 30 mph in about 1.5 seconds, and a remote switch that lets event staff kill the engine. T. rex really had short arms
(strong ones, though). The parking ticket and the duck having the remote are jokes.
Sources: Monster Jam fact sheets on [power](https://www.monsterjam.com/wp-content/uploads/2023/12/Monster-Jam-Pounds-and-Power-Facts-ENGLISH.pdf)
and [the truck](https://www.monsterjam.com/wp-content/uploads/2023/12/Monster-Jam-Truck-Body-Facts-ENGLISH.pdf),
[Monster truck](https://en.wikipedia.org/wiki/Monster_truck), [Tyrannosaurus](https://en.wikipedia.org/wiki/Tyrannosaurus).

**Spy jet (SR-71 Blackbird).** Real: still the fastest jet a crew has flown, 85% titanium, loose skin panels that leak fuel on
the ground and close up as the jet heats and grows by inches, Mach 3 (over half a mile a second), a windshield around 600 °F
that crews warmed food on, 85,000 ft, two seats, and speeding up as the answer to a missile. Crews wore pressure suits and
had to press the food against the glass; he uses a burrito. How much it grows is exaggerated in the x-ray.
Sources: [Lockheed SR-71](https://en.wikipedia.org/wiki/Lockheed_SR-71_Blackbird),
[National Air and Space Museum](https://airandspace.si.edu/collection-objects/lockheed-sr-71-blackbird/nasm_A19920072000),
[Smithsonian on the food](https://www.smithsonianmag.com/air-space-magazine/blackbird-diaries-180953373/),
[Lockheed Martin](https://www.lockheedmartin.com/en-us/news/features/history/blackbird.html).

**Icebreaker.** Real: the ship is modelled on Russia's Project 22220 (173 m long, about 33,000 tonnes, two reactors, seven
years between refuellings, ice up to 9 feet thick). A round bow rides up and breaks the ice with the ship's weight, and
pumping water from side to side rocks a ship loose. Penguins live in the southern half of the world. The climb is steeper
than in real life, the grin on the bow is ours, and 12,400 miles is half the way around the Earth, pole to pole.
Sources: [Icebreaker](https://en.wikipedia.org/wiki/Icebreaker),
[Project 22220](https://en.wikipedia.org/wiki/Project_22220_icebreaker),
[Poseidon Expeditions](https://poseidonexpeditions.com/about/articles/nuclear-icebreakers-what-s-so-special-about-them/),
[North Pole](https://en.wikipedia.org/wiki/North_Pole).

**Space crash (NASA's DART).** Real: in September 2022 a ship of about 1,300 lb with no bomb, a camera and its own steering hit
Dimorphos, a rubble-pile asteroid about 500 feet wide, at 14,000 mph. Millions of pounds of rock came off and its loop around
the bigger asteroid Didymos got about 33 minutes shorter. The camera really did send back pictures of the asteroid live on
the way in. A 6-mile asteroid killed the big dinosaurs 66 million years ago. Jokes and shortcuts: nobody rode
it, the mile counter on the camera view is squeezed into two seconds, Dimorphos never comes near Earth, and the size of the
orbit change is exaggerated. "About one cow" compares it with a [Hereford](https://en.wikipedia.org/wiki/Cattle).
Sources: [DART](https://en.wikipedia.org/wiki/Double_Asteroid_Redirection_Test), [Dimorphos](https://en.wikipedia.org/wiki/Dimorphos),
[Johns Hopkins APL](https://dart.jhuapl.edu/Mission/index.php), [Chicxulub crater](https://en.wikipedia.org/wiki/Chicxulub_crater).

**Submarine.** Real: pump-jet propulsion inside a duct, rubbery tiles that absorb sonar, 377 ft, reactor fuel that can
last up to 30 years, oxygen made from seawater, food as the limit on time under water, and an Xbox controller for the
periscope mast. The figures are for the US Virginia class or for nuclear submarines in general.
Sources: [nuclear submarines](https://en.wikipedia.org/wiki/Nuclear_submarine),
[Virginia class](https://en.wikipedia.org/wiki/Virginia-class_submarine),
[anechoic tiles](https://en.wikipedia.org/wiki/Anechoic_tile),
[CBS News on the controller](https://www.cbsnews.com/news/xbox-360-controllers-periscopes-navy-submarines/).
"The quietest machine in the ocean" is the dinosaur bragging.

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

Font: Lilita One (SIL Open Font License, `vendor/lilita-one-LICENSE.txt`). Skies and surfaces: [Poly Haven](https://polyhaven.com) (CC0).
Earth: NASA Blue Marble, by way of the npm package [three-globe](https://www.npmjs.com/package/three-globe) (MIT).
