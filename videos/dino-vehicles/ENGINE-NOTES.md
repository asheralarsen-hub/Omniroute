# Film engine on one page

Read this instead of the engine files. Copy the shape of `episodes/trebuchet/film.js`.

**Order of work (keeps it cheap):** facts (1 or 2 searches) -> `story.json` -> `python3 engine/audio/voice.py episodes/<ep>` -> models + film ->
one sheet of small test frames -> fix -> one more sheet -> `./build.sh <ep>` once -> check the file -> post.
Test frames: `tools/peek.sh <ep> 0,2.5,4,6`. It also names any sound or music that does not exist. Checking the finished file: `tools/check.sh <ep>`. Never start a second build while one is running.

**story.json** `title, music (heist | island | synth | chase | spooky | lullaby | noir | muzak | western | race | phonk), tail, lines[{id, who, text, gap, pause?, say?, rate?, pitch?}], post{title, description, tags}`.
Voices: `G` dinosaur, `D` duck, `OLD KID MOON SHADOW MC` others.

**film.js** `export default (S0, D) => { const { S, K } = world(S0, D); ... return K.film(look, base, shots); }`, `shots = [[start, (t, c) => {...}], ...]`.

- Times: `w(id, n)` = start of word n, `at(id)`, `till(id)`, `S.END`. Easing: `prog smooth easeIn easeOut easeIO backOut pop bump hash lerp clamp`.
- Camera: `c.cam = [x, y, z, height of view, yaw, pitch]`. The picture is 0.5625 as wide as it is high. `c.shake`, `c.flash = [colour, 0..1]`, `c.capY` (caption height, 1390), `c.shadow` (size of the lit area), `c.look` (its centre), `c.az` (sun direction), `c.fog`, `c.vig`.
- Skies: `K.day(c, groundColour)`, `K.space`, `K.high`, `K.arctic`, `K.ancient`, or a plain `c.bg = '#...'` with `c.after = null`.
- Every object has to be added with `add(obj)` and placed in each shot with `put(obj, x, y, z, rx, ry, rz, scale)`. Places that stay put: `S.set('name', ...objs)`, then `c.set = 'name'`.
- Shapes: `S.box(w,h,d,col,x,y,z)`, `cyl(rTop,rBottom,h,col,x,y,z,segments)`, `ball`, `rod(a,b,r,col)`, `extrude(points,depth,col)`, `tube`, `clay(colour)`, `bake(group(...))` to draw many parts quickly, `facetPlane` for ground, `S.pool(n, geo, mat, colours).set(p => p(x,y,z,size,rx,ry,rz))` for crowds. `clay` makes light colours darker: give whites `emissive`.
- Dinosaur: `act(G, t, { scale .62, x, y, z, yaw, wear, brow -1 angry..1 happy, wide, squint, blink, look [x, y], armL [forward, out], armR, legL, legR, headYaw, headPitch, lean, sq, jaw, mute })`. About 2.4 units tall at .62. Hats: hardhat beanie nightcap cowboy straw party cap captain racer beret flight space ushanka scarf tie bandana belt robe; `shades: 1`.
- Duck: `quack(Q, t, { scale .5, x, y, z, yaw, smug, wing [l, r], flap, legs, roll, headYaw, mute, wear })`. Wears shades guard cowboy fedora party phones nightcap helmet captain mask goggles flight space penguin.
- Drawn on top: `c.draw = () => { text(words, x, y, size, colour, pop(t, start), { rot }); tag(...); pointer(from, to, k, colour); K.arrow(from, to, k, colour, width); }`. `proj([x, y, z])` gives the place on the picture. Keep big words between y 230 and 400, off his face.
- Smoke and bits: `smoke.set(p => burst(p, t, [{ t, at, v: [side, up], life, n, size, col, al, g }]))`, `K.fire` the same, `fling` for solid bits.
- Sound: `ev(time, name, volume, { d })`. Names are the keys in `engine/audio/sound.py`. Music: `mus(time, { drum, bass, keys, lead, extra }, fade)`; `{}` is silence before a joke.

**Looks that are ready to reuse:** giant breakfast table and the same table at normal size (`world`, `mini` in `episodes/one-crumb/models.js`, plus the ant, one or hundreds: `antGeos`),
kitchen, house and garden, and anything covered in snow or flour (`whiten` in `episodes/flour/models.js`), pop-up book with white paper edges (`sticker`, `cut`, `page`, `book()` in `episodes/trebuchet`), x-ray (`K.xray`, `K.X`), cut-open ground (`tunnel-machine`), globe (`K.earth`).

**Quick ones:** import the world from the day's big film (`import models from '../monster-truck/models.js'`). `episodes/snail-race` and `episodes/parking` are
the pattern. In `story.json`, `gap` is the silence **after** a line. To recolour a baked model, clone the material (see `paint` in `episodes/parking`).
To carry him inside a vehicle, put `G.root` in a group with the vehicle and move the group.

**Traps:** `proj` only works inside `c.draw`, when the camera is already set. At a view height of 13 the picture is 7.3 wide: keep him within 3 of the centre. End on a
sound, or the check finds silence. a prop between the camera and the duck hides it, so check the first frame. Anything that flies leaves the picture faster than you think.
Names on top must not cover his face or the captions.

## Clay look (engine/claymation.js)
`import claymation from '../../engine/claymation.js'` → `const C = claymation({ ...S, scene: S0.scene })` and end with `return C.film(K.film(look, base, shots))`.
Every clay surface gets lumps and fingerprints and trembles a little; poses are held for 1/10 s, captions stay smooth. First used in `volcano-pizza`.
Reusable from there: a volcano with a face (`V`, `look({ open, x, y, talk, happy, brow })`), pizzas, chef hat, thermometer, kitchen timer.
Also new: `jet-window` (cockpit with a wind-down window, loose eyes and eyebrows that can leave his head), `tank-jar` (a tank of loose parts: `pose(0 whole … 1 in pieces)`, `wrong()`), `ant-wrestle` (arms between two points with `link()`, a dinosaur-shaped hole).
Gap in story.json = the pause AFTER that line. `put()` makes an object visible again, so hide it after, not before.
