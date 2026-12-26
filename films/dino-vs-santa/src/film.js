// Film runtime: shot list, per-shot reset, deterministic stepping, camera shake, audio cue log.
import { THREE, V3, C, G, FX, FXD, SH, scene, camera, draw, renderer, mulberry, clamp, lerp, n1, FPS, W, H, E } from './core.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { Dino, Santa, Grimace, D0, S0, G0 } from './chars.js';
import { buildWorld, W3, setSky, skyU, iceU, sky, makeClouds, makePlanet, makeSleigh, makeGift, makeCane, makeShake } from './world.js';
import { Fx, T2, attack, sub } from './fx.js';
export const SHOTS = []; export const shot = (name, dur, f) => SHOTS.push({ name, dur, f });
export const S = { cues: [] };
export async function boot() {
  await RAPIER.init(); for (const f of ['60px "Dela Gothic One"', '60px "Bangers"', '60px "Reggae One"', 'italic 800 50px "Inter Display"']) await document.fonts.load(f, 'DINO聖夜石炭流星群恐竜巨大拳破壊腕連打飴断頭台戦対終合体贈物争奪戦悪い子袋最完!・');
  buildWorld(); S.d = new Dino(scene); S.s = new Santa(scene); S.g = new Grimace(scene); S.gt = new Grimace(scene, { titan: 1 }); S.fx = new Fx(); S.clouds = makeClouds(); S.planet = makePlanet(); S.sleigh = makeSleigh(); S.gift = makeGift(scene); S.cane = makeCane(scene, 3.6, .13, S.s.cor); S.cup = makeShake(scene); S.scene = scene;
  const { extras } = await import('./shots.js'); extras(S); (await import('./shots2.js')).extras2(S); let t = 0; for (const s of SHOTS) { s.t0 = t; t += s.dur; } S.total = t;
}
const quat = new THREE.Quaternion();
export function begin(i) {
  const s = SHOTS[i]; Math.random = mulberry(1000 + i * 77); S.i = i; S.shot = s; S.t = 0; S.f = 0; S.ts = 1; S.fired = new Set(); T2.clear(); S.fx.reset();
  for (const [c, P] of [[S.d, D0], [S.s, S0], [S.g, G0], [S.gt, G0]]) { c.root.visible = false; c.p = { ...P }; c.setEyes('normal'); c.tint(0); c.first = true; c.auto = true; } S.d.mitts.forEach(m => m.visible = false); S.s.hold.clear();
  for (const o of [S.clouds, S.planet, S.sleigh, S.gift, S.cane, S.cup, ...S.props]) o.visible = false; S.gift.lid.position.set(0, .8, 0); S.gift.lid.rotation.set(0, 0, 0); S.gift.rotation.set(0, 0, 0); S.gift.scale.setScalar(1); S.gift.tag.visible = true; S.cup.liq.value = 1; S.cane.scale.setScalar(1); S.sleigh.scale.setScalar(1); S.sleigh.rotation.set(0, 0, 0); S.planet.u.w.value = S.planet.u.w2.value = 0;
  W3.root.visible = true; W3.yard.visible = true; W3.stump.visible = true; W3.shake.visible = true; W3.pole.visible = false; W3.pole.gift.visible = true; W3.pole.rotation.set(0, 0, 0); W3.pole.sw = W3.pole.swv = 0; W3.ice.visible = W3.rim.visible = true; W3.cutU.on.value = 0; W3.cutU.g.value = 0; W3.hi.position.set(0, 0, 0); W3.hi.rotation.set(0, 0, 0); if (S.pinesDirty) { W3.hide = null; W3.setPines(); S.pinesDirty = false; } W3.pines[0].material.uniforms.uColor.value.set(0x1f6f5f);
  iceU.crack.value = 0; iceU.cr.value = 6; iceU.glow.value = 0; iceU.dk.value = 0; iceU.cc.value.set(0x0c3f66); W3.ground.material.uniforms.uColor.value.set(0xe6f0ff); W3.ice.material.uniforms.uColor.value.set(0x7fd8cf);
  Object.assign(FX, FXD, { cen: [.5, .5] }); setSky('night'); skyU.mk.value = 0; skyU.ct.value = 0; skyU.ms.value = .115; skyU.vd.value.set(0, -1.2); skyU.md.value.set(-.45, .42, -.8).normalize(); skyU.spin.value = 1; G.uL.value.set(.5, .8, .45).normalize(); G.uOut.value = 1; SH.on = true; SH.r = 16; SH.at.set(0, 0, 0); camera.near = .1; S.shk = 1; S.camRoll = 0; S.apply = true;
  S.tick = s.f(S) || (() => { });
}
/** advance one frame; render only when asked */
export function step(render) {
  const dt = 1 / FPS, t = S.f / FPS; S.t = t; S.dt = dt; G.uTime.value = S.shot.t0 + t; FX.imp = 0; FX.flash = 0; FX.spd = FX.par = FX.rad = FX.ca = 0; FX.spdR = FXD.spdR; FX.spdC = FXD.spdC; S.tick(t, dt); const fd = dt * S.ts;
  if (S.d.root.visible) S.d.apply(); if (S.s.root.visible) S.s.apply(Math.max(fd, .004)); if (S.g.root.visible) S.g.apply(); if (S.gt.root.visible) S.gt.apply();
  S.fx.step(fd, dt); const k = S.fx.trauma ** 2 * S.shk; if (k > 0) { const T = t * 26, d = S.camD || 10; camera.position.x += n1(T, 1) * k * d * .035; camera.position.y += n1(T, 2) * k * d * .035; camera.rotateZ(n1(T, 3) * k * .05); camera.rotateX(n1(T, 4) * k * .025); camera.rotateY(n1(T, 5) * k * .025); }
  camera.updateMatrixWorld(); if (render) { T2.draw(t); draw(); } S.f++;
}
// ---- helpers handed to shots ----
S.cam = (p, l, fov = 40, roll = 0) => { const a = p.isVector3 ? p : V3(...p), b = l.isVector3 ? l : V3(...l); camera.position.copy(a); camera.up.set(0, 1, 0); camera.lookAt(b); camera.rotateZ(roll); camera.fov = fov; camera.updateProjectionMatrix(); S.camD = a.distanceTo(b); camera.updateMatrixWorld(); };
/** run once when shot time passes `at` */
S.at = (at, f) => { const k = S.k = (S.k || 0) + 1; const key = at + ':' + f.toString().length + ':' + f.toString().slice(0, 80); if (S.t >= at - 1e-6 && !S.fired.has(key)) { S.fired.add(key); f(); } };
S.sfx = (name, gain = 1, pan = 0, o = {}) => { if (S.log) S.cues.push({ t: +(S.shot.t0 + S.t + (o.d || 0)).toFixed(4), name, gain, pan, ...o }); };
S.say = (who, id, text, at, dur, col) => { sub(0, at, dur, text, col ?? ({ dino: '#d6ffb8', santa: '#ffd9d9', evil: '#f3b8ff', grim: '#d9b0ff' })[who]); S.vo = S.vo || []; if (S.log) S.cues.push({ t: +(S.shot.t0 + at).toFixed(4), name: 'vo:' + id, gain: 1, pan: 0 }); };
S.call = (at, dur, en, jp, o) => attack(0, at, dur, en, jp, o);
S.flash = (t, at, dur, c = 0xffffff, a = 1) => { if (t >= at && t < at + dur) { const k = a * (1 - (t - at) / dur); if (k > FX.flash) { FX.flash = k; FX.flashC = c; } } };
/** impact frames: one character per frame. w/b = ink on white / white on ink, r = red, p = purple, g = green */
S.imp = (t, at, seq, T = .45) => { const i = Math.floor((t - at) * FPS + 1e-4); if (i >= 0 && i < seq.length && seq[i] !== '.') { const m = { w: [0x0b0712, 0xffffff], b: [0xffffff, 0x0b0712], r: [0x12020a, 0xff2a3a], p: [0x14032a, 0xe88aff], g: [0x02160c, 0xb8ff9a], y: [0x1a0a02, 0xffe04a] }[seq[i]]; FX.imp = 1; FX.impA = m[0]; FX.impB = m[1]; FX.impT = T; } };
S.show = (...a) => a.forEach(o => { (o.root || o).visible = true; });
S.grip = (o, c, i, dir, off = 0) => { c.apply(.0001); const h = c.hand(i); o.visible = true; const d = V3().copy(dir).normalize(); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d); o.position.copy(h).addScaledVector(d, off); };
S.clear = f => { W3.hide = f; W3.setPines(); S.pinesDirty = true; };
export { E };
