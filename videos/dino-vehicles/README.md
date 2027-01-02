# Dino vehicles (9:16 shorts)

Vertical 3D films about one grumpy green dinosaur, a real machine, x-rays of how it works, and a duck he can't stand.
Every film has its own story, and the end of each one leads back into its first line, so they loop.

| Episode | Title | Length |
| --- | --- | --- |
| `volcano-pizza` | I Cooked One Pizza on a Volcano | 24 s |
| `ant-wrestle` (comeback) | An Ant Wants to Arm Wrestle | 12 s |
| `jet-window` (quick) | I Opened the Window in the Fastest Jet | 13 s |
| `tank-jar` (machine) | I Used a Tank to Open One Jar | 12 s |
| `one-crumb` | I Shrank Myself to Steal One Crumb | 24 s |
| `catapult-mail` (comeback) | I Mailed Myself With a Catapult | 11 s |
| `missed-stop` (machine) | I Missed My Stop by 300 Miles | 11 s |
| `snowman` (comeback) | I Built a Snowman. It Blinked. | 12 s |
| `sub-pizza` (machine) | I Ordered a Pizza to My Submarine | 12 s |
| `flour` (quick) | I Sneezed in the Flour | 13 s |
| `trebuchet` | I Threw a Duck Into Next Year | 31 s |
| `parking` (quick) | This Duck Parks Better Than Me | 12 s |
| `snail-race` (quick) | I Lost a Race to a Snail | 12 s |
| `tunnel-machine` | My Getaway Vehicle Is Slower Than a Snail | 31 s |
| `monster-truck` | A Duck Took My Parking Spot. So I Built This. | 38 s |
| `spy-jet` | I Took the Fastest Jet in the World to Escape a Duck | 37 s |
| `icebreaker` | I Moved to the North Pole to Get Away From a Duck | 36 s |
| `space-crash` | An Asteroid Killed My Family. So I Hit One With a Spaceship. | 34 s |
| `b2-bomber` | I Built a B-2 Bomber to Hide From a Duck | 44 s |
| `submarine` | I Built a Silent Submarine. Then I Got Hiccups. | 36 s |
| `race-car` | This Car Can Drive on the Ceiling. So I Tried It. | 39 s |
| `tank` | I Built a 64-Ton Tank to Protect One Cup of Tea | 40 s |
| `bullet-train` | This Bullet Train Stole a Bird's Face | 39 s |

The look is low-poly 3D: flat facets, bright colours, painted skies.

Everything is code: Three.js for the picture, edge-tts for the voices, numpy for the music and effects.

```bash
npm ci                                 # three.js
./build.sh --voice submarine tank      # voices, frames, mix, out/<episode>.mp4 (1080x1920, 30 fps)
./build.sh submarine                   # same, reusing the recorded voices
```

`--voice` is needed on a fresh clone, because recordings are not in git. A new recording can shift word times a little;
the shots follow the measured times. Needs Node 22+, Playwright with Chromium, FFmpeg and Python with
`edge-tts numpy scipy soundfile pillow`. A film takes a few minutes to render on 4 cores.

| Want to change | Edit |
| --- | --- |
| Lines, music, title, description, tags | `episodes/<name>/story.json` |
| Shots, jokes, camera, sound cues | `episodes/<name>/film.js` |
| The vehicle | `episodes/<name>/models.js`, `plane.js` for the bomber, or `film.js` where neither exists |
| The dinosaur, the duck, their clothes | `engine/actors.js` |
| Places, painted skies, smoke, fire, gauges in the four newest films | `engine/world.js`, `engine/earth.js` (globe) |
| Shapes and flat colours the four newest films build with | `engine/parts.js` |
| X-ray look, scan line | `engine/xray.js` |
| Checklist, dials, sound rings, clouds, the dinosaur's skeleton | `engine/kit.js` |
| Captions, labels, radar scope | `engine/overlay.js` |
| Lights, camera and heat vision | `engine/stage.js` |
| Voice cast, effects, music, levels | `engine/audio/` |

Check single frames: `node render.mjs tank --out /tmp/check --scale .4 --times 0,8.9,38.5`.

A new film is a new folder in `episodes/` with a `story.json` and a `film.js` that starts from `engine/world.js`
(ready-made places and skies) or straight from `engine/kit.js`.

## The daily short

Four new shorts a day for the channel from 2 January 2027: a big one at 9:00 am and three short ones at noon, 3:00 pm and 6:00 pm, Hawaii time (see [PLAN.md](PLAN.md)). Every one is a different story. The rules for the big one:

- **The dinosaur is always the main character.** He tells the story and is on screen in nearly every shot. Everyone else is a side character.
- **A new look every time**: pop-up book, clay, toy town, comic, video game and so on. X-ray at most once a week.
- A new machine or place and a new story every time. Check the channel and the table above first. He is a dinosaur, never a gator.
- Low-poly 3D, a hook in the first 2 seconds, **something going wrong between second 4 and 8** (that is where people leave), 25 to 32 seconds long, and an ending that leads back into the first line.
- Real facts only, looked up, with the sources added below.

What did best on the channel up to 1 January 2027: a funny story with him, the duck and a real machine (mostly 900 to 1,700 views). The top
one has "Hide From a Duck" in its title. Horror and anime did worst (17 to 377).

Before it goes out, check the finished file: 1080x1920, no black, frozen or silent stretch, no crowded words, -14 LUFS, and look at a contact sheet.
Uploads go through the Zernio connector, never Uplika: public, not made for kids.

[PLAN.md](PLAN.md) has the calendar for January 2027 and the rules for the first 8 seconds. [ENGINE-NOTES.md](ENGINE-NOTES.md) is the film
engine on one page; read that before writing a new film.

## What is real and what is a joke

The insides are cartoon layouts, not technical drawings. The dials and gauges ("duck hears a fish", "tunnel says quack",
the tea level) are jokes. The race car's speedometer readings are made up apart from the 130 mph mark.

**Trebuchet.** Real: no engine and no gunpowder, only a falling box of weight; the sling makes the throw faster than the arm alone; the biggest
ones were reported to throw stones of about 300 lb (Edward I's at Stirling in 1304). The date line is real too: when it is New Year's Eve in
Hawaii, the Line Islands of Kiribati have the same clock time one day later. Throwing a duck across the Pacific is a joke.
Sources: [NOVA on the sling](https://www.pbs.org/wgbh/nova/lostempires/trebuchet/sling.html), [USC Illumin](https://illumin.usc.edu/the-trebuchet/),
[Warwolf](https://en.wikipedia.org/wiki/Warwolf), [Time in Kiribati](https://en.wikipedia.org/wiki/Time_in_Kiribati).

**One crumb.** Real: ants can carry 10 to 50 times their own weight, and worker ants are all sisters. "Up to fifty" is the top of that range and differs by kind of
ant. The sizes are a cartoon, not to scale. The shrinking button and the duck's temper are jokes. The flour short has no fact in it.
The pizza, snowman, train and catapult shorts have no facts in them either; the miles and the speeds are jokes.
Source: [Arizona State University, Ask A Biologist](https://askabiologist.asu.edu/content/ant-factoids).

**Snail race.** At the tunnel machine's 50 feet a day, one 400 m lap (1,312 feet) takes 26 days, so the day counter is right. Fifty laps, the trophies and
the beard are jokes.

**Monster truck.** Real: 66-inch tyres, nitrogen shocks with 30 inches of travel, 1,500 hp on methanol, 12,000 lb,
0 to 30 mph in about 1.5 seconds, and a remote switch that lets event staff kill the engine. T. rex really had short arms
(strong ones, though). The parking ticket and the duck having the remote are jokes.
Sources: Monster Jam fact sheets on [power](https://www.monsterjam.com/wp-content/uploads/2023/12/Monster-Jam-Pounds-and-Power-Facts-ENGLISH.pdf)
and [the truck](https://www.monsterjam.com/wp-content/uploads/2023/12/Monster-Jam-Truck-Body-Facts-ENGLISH.pdf),
[Monster truck](https://en.wikipedia.org/wiki/Monster_truck), [Tyrannosaurus](https://en.wikipedia.org/wiki/Tyrannosaurus).

**Tunnel boring machine.** Real: the spinning cutterhead with steel discs, jacks that push off the last concrete ring, and an arm
that builds the next ring in pieces. The wall is built inside the machine's own shield, so the finished tunnel is narrower than
the machine and it normally can't back out. A garden snail does about 0.03 mph. 50 feet in 24 hours is about 0.0004 mph, and a
snail would need about 20 minutes for it. "Fifty feet on a good day" is a round figure: Seattle's Bertha averaged about 35 feet,
and planners of some UK drives count on 60 to 75. The Boring Company says a snail is 14 times faster than a soft-soil machine, and that its own newer
machine is still 4 to 5 times slower than one. Jokes: nobody drives one alone from an armchair, a real one has far more than five jacks on a side, and
eleven months is his own number.
Facts come from search summaries of these pages, not from reading each page in full.
Sources: [Boring Company snail](https://www.inverse.com/article/44997-boring-company-gary-the-snail),
[Prufrock](https://boringcompany.com/prufrock), [snail speed](https://hypertextbook.com/facts/1999/AngieYee.shtml),
[Bertha](https://en.wikipedia.org/wiki/Bertha_(tunnel_boring_machine)),
[Bertha's progress](https://tunneltalk.com/Seattle-SR99-11Oct2016-TBM-Bertha-reaches-half-way-point.php),
[jacks and rings](https://patents.google.com/patent/US3967463A/en),
[why it can't back out](https://www.autonocion.com/us/51-foot-boring-machine-sydney-harbour-cutterheads-sealed-into-rock/).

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

**Volcano pizza.** Real: lava at about 2,000 °F (Hawaiian lava is roughly 2,000 to 2,200 °F), and a cook in Guatemala,
Mario David García, who bakes pizza on the hot rocks of the Pacaya volcano. The joke: the two seconds, the pizza coming
back, and the volcano's opinion. Sources: [USGS](https://www.usgs.gov/faqs/how-hot-hawaiian-volcano),
[Pizza Pacaya](https://en.wikipedia.org/wiki/Pizza_Pacaya), [Atlas Obscura](https://atlasobscura.com/articles/cooking-with-lava).

Font: Lilita One (SIL Open Font License, `vendor/lilita-one-LICENSE.txt`).
The coastlines on the globe come from NASA's Blue Marble, by way of the npm package
[three-globe](https://www.npmjs.com/package/three-globe) (MIT).
