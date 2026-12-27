// Timeline. renderAt(t) is a pure function of t. Cuts and gags hang off the measured word times.
import * as THREE from 'three';
import { makeGator, makeDuck } from './gator.js';
import { buildWorld, HX, HZ, ROOM, SH } from './world.js';
import { clamp, lerp, prog, smooth, easeIn, easeOut, easeIO, backOut, pop, wob, bump, hash, noise, keys, rng } from './util.js';

export const W0 = 1080, H0 = 1920, FPS = 30;
export async function createFilm({ scale = 1 } = {}) {
  await new FontFace('Lilita', 'url(./vendor/lilita-one-latin-400-normal.woff2)').load().then(f => document.fonts.add(f));
  const TL = await (await fetch('./build/timeline.json')).json(), MOUTH = await (await fetch('./build/mouth.json')).json();
  const line = Object.fromEntries(TL.lines.map(l => [l.id, l])), w = (id, i) => line[id].words[i].s, END = TL.total;

  const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, stencil: true });
  gl.setPixelRatio(1); gl.setSize(W0 * scale, H0 * scale); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NoToneMapping;
  const out = document.createElement('canvas'); out.width = W0 * scale; out.height = H0 * scale; const ctx = out.getContext('2d', { willReadFrequently: false });
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#5cc7ae');
  const W = buildWorld(scene), G = makeGator(), D = makeDuck(); scene.add(G.root, D.root);
  const cam = new THREE.PerspectiveCamera(26, W0 / H0, .3, 120), HALF = Math.tan(13 * Math.PI / 180);
  const FL = ROOM.b + .09;                                      // finished floor
  const V = new THREE.Vector3(), C = c => new THREE.Color(c);

  // ---------- key moments ----------
  const T = { trap: 1.04, drop: 1.2, land: 2.04, hat: w('how', 1), whip: 4.12, dig: 4.36, beams: 7.86, hide: 11.52, cozy: 15.92, pillows: w('cozy', 8) - .1, cool: 21.36, snack: w('cool', 5) - .16, arc: w('cool', 7) - .16, peri: w('cool', 8) - .02, spy: w('cool', 11) + .06, pov: 27.0, rain: 27.8, ask: 31.0, duck: w('loop', 1), up: 33.56 };
  const slam = [w('beams', 2), w('beams', 2) + .3, w('beams', 4), w('beams', 4) + .36, w('beams', 6)];   // post, post, beam, loft, floor
  const EV = []; const ev = (t, sfx, gain = 1) => EV.push({ t: +t.toFixed(3), sfx, gain });
  ev(T.trap, 'trapdoor'); ev(T.drop, 'fall', .9); ev(T.land, 'poof'); ev(T.land + .1, 'shine', .8); ev(T.hat + .16, 'clonk'); ev(T.whip - .06, 'whoosh');
  const stabs = [w('dig', 2), w('dig', 2) + .3, w('dig', 3) + .02]; stabs.forEach(s => ev(s, 'dig'));
  ev(w('dig', 5) - .1, 'drill', .9); ev(7.2, 'rumble', .9);
  ev(8.2, 'crumble', .7); slam.slice(0, 4).forEach(s => ev(s, 'slam')); for (let i = 0; i < 11; i += 1) ev(slam[4] + i * .04, 'plank', .7);
  ev(w('hide', 2) + .32, 'lid'); ev(w('hide', 11) + .05, 'creak'); ev(15.32, 'quack'); ev(15.68, 'lid', .7);
  for (let i = 0; i < 17; i += 1) ev(w('cozy', 5) + i * .033, 'tick', .55); ev(w('cozy', 5), 'shine', .7); ev(w('cozy', 7), 'unroll'); for (let i = 0; i < 9; i++) ev(20.12 + i * .1, 'pillow', .8);
  ev(w('cool', 4) + .02, 'neon'); ev(w('cool', 4) + .16, 'clonk', .5); for (let i = 0; i < 9; i++) ev(T.snack + .2 + i * .06, 'pop', .6); ev(24.12, 'crunch'); ev(24.32, 'crunch', .8); ev(T.arc + .2, 'slam', .8); ev(T.arc + .36, 'arcade'); ev(T.peri + .06, 'servo'); ev(T.spy + .02, 'servo', .8); ev(27.4, 'quack', 1.1);
  ev(T.rain, 'rain'); ev(30.55, 'sip', .8); ev(T.duck + .3, 'pillow', .8); ev(33.34, 'quack', .6); ev(T.up, 'whoosh'); ev(END - .1, 'lid', .5);

  // ---------- dirt ----------
  const dirt = []; const R = rng(9);
  const spray = (t, x, y, z, n, up, spread, floor, s = .1, life = 1.4) => { for (let i = 0; i < n; i++) dirt.push({ t: t + R() * .06, x: x + (R() - .5) * .5, y, z: z + (R() - .5) * .4, vx: (R() - .5) * spread, vy: up * (.6 + R() * .6), vz: R() * spread * .35, s: s * (.5 + R()), spin: 4 + R() * 8, life: life * (.7 + R() * .5), floor }); };
  stabs.forEach((s, i) => spray(s + .06, HX, .1 - i * .3, -1.2, 16, 5.2, 5.5, .04));
  const digD = t => keys(t, [[stabs[0], 0], [stabs[0] + .1, .4, easeOut], [stabs[1], .4], [stabs[1] + .1, .85, easeOut], [stabs[2], .85], [stabs[2] + .1, 1.3, easeOut], [w('dig', 5) - .12, 1.4], [7.2, 10, k => k * k * (3 - 2 * k)]]);
  for (let i = 0; i < 26; i++) { const s = w('dig', 5) - .1 + i * .032; spray(s, HX, -digD(s) + .5, -1.1, 5, 7.5, 3.2, undefined, .12, .9); }
  for (let i = 0; i < 9; i++) spray(7.22 + i * .05, HX - i * .62, -7, -.6, 6, 3, 6, FL, .17, .8);
  for (let i = 0; i < 7; i++) spray(8.05 + i * .12, .25 + (hash(i) - .5) * .5, -7.05, -1.2, 3, -.4, .5, -10, .07, .85);
  spray(slam[0], -3, -9.9, -.2, 12, 2.6, 3, -10); spray(slam[1], 3, -9.9, -.2, 12, 2.6, 3, -10); spray(slam[2], 0, -3.8, -.2, 20, .3, 5, -10, .08);

  // ---------- helpers ----------
  const jawAt = t => { const f = clamp(t * FPS, 0, MOUTH.length - 1), i = Math.floor(f); return lerp(MOUTH[i], MOUTH[Math.min(i + 1, MOUTH.length - 1)], f - i); };
  const blinkAt = t => { const k = Math.floor(t / 2.3), t0 = k * 2.3 + .7 + hash(k * 3.3) * 1.2; return bump(t, t0, t0 + .16); };
  const breathe = t => Math.sin(t * 3.1) * .008;
  let cur;                                                      // per-frame state
  const setCam = (x, y, z, h, o = {}) => { cur.cam = { x, y, z, h, yaw: 0, pitch: .05, roll: 0, ...o }; };
  const camKeys = (t, ks, o = {}) => { const v = keys(t, ks.map(k => [k[0], k[1], k[2]])); setCam(v[0], v[1], v[2], v[3], { yaw: v[4] || 0, pitch: v[5] ?? .05, ...o }); };

  // ---------- shots ----------
  const hookPose = t => ({ x: HX, y: 0, z: HZ, yaw: keys(t, [[.0, .4], [.45, .4], [.75, .1]]), look: keys(t, [[0, [.05, 0]], [.12, [.05, 0]], [.2, [-.9, .1]], [.4, [-.9, .1]], [.5, [.9, .1]], [.68, [.9, .1]], [.78, [0, 0]]]) });
  const HOOKCAM = [1.98, 1.4, HZ, 3.75, -.02, .1];
  function shotHook(t) {
    const hang = prog(t, T.trap, T.drop), dt = Math.max(0, t - T.drop), y0 = -9.55, y = Math.max(y0, -.5 * 27 * dt * dt), landed = t > T.land, a = t - T.land;
    const p = hookPose(t);
    if (t > T.trap) Object.assign(p, { y: landed ? y0 + Math.max(0, Math.sin(clamp(a / .42) * Math.PI)) * .5 * (a < .42) : y, wide: 1, brow: landed ? .35 : 1, tilt: landed ? 0 : .6, look: landed ? [0, 0] : [0, lerp(-.8, .5, prog(t, T.drop, T.drop + .3))], legsUp: landed ? 1.15 : 0, armL: [landed ? 1.1 + wob(t, T.land, .5) : .9 + Math.sin(t * 46) * .7 * hang, 0], armR: [landed ? 1.1 + wob(t, T.land, .5) : .9 - Math.sin(t * 46) * .7 * hang, 0], sq: landed ? wob(t, T.land, .22, 20, 8) : -.1 * hang, z: landed ? -1.75 : HZ, x: HX, yaw: landed ? -.25 : .1 });
    if (landed) p.wide = .4;
    cur.gator = p; cur.lid = t < T.trap ? 0 : 1.62 * backOut(prog(t, T.trap, T.trap + .2)); if (t > T.land + .1) cur.lid = lerp(1.62, 0, smooth(t, T.land + .1, T.land + .5));
    cur.burst = T.land;
    if (t < T.drop + .06) { camKeys(t, [[0, HOOKCAM], [.86, [1.94, 1.42, HZ, 3.5, .02, .1]], [T.trap + .1, [HX, .62, -1.2, 7.6, .06, .16], easeOut], [T.drop + .1, [HX, .56, -1.2, 7.5, .06, .15]]]); cur.under = .15; }
    else camKeys(t, [[T.drop + .06, [HX, .56, -1.2, 7.5, .06, .15]], [T.land + .02, [1.7, -7.6, -1.2, 7.6, .02, .05], k => k * k * (1.6 - .6 * k)], [T.land + .56, [0, -7.0, -1, 12.3, -.05, .05], easeOut], [T.whip, [0, -7.2, -1, 11.6, .02, .05], k => k]]);
    cur.shake = wob(t, T.trap, .05, 60, 9) + wob(t, T.land, .12, 50, 8);
    cur.blur = (t > .88 && t < T.trap - .02) || (t > T.drop + .15 && t < T.land + .3) ? 9 : 1;
  }
  function shotHow(t) {
    const a = T.hat + .16;
    cur.gator = { x: HX - .1, y: -9.55, z: -1.7, yaw: -.18, legsUp: 1.15, armL: [.5 + wob(t, a, .5), 0], armR: [.5 + wob(t, a, .5), 0], hat: easeIn(prog(t, a - .3, a)), sq: wob(t, a, .16, 24, 9), look: t < a ? [0, lerp(0, .9, smooth(t, a - .3, a - .1))] : [0, 0], brow: t < a ? .4 : .7, blink: bump(t, a, a + .14), headRoll: wob(t, a, .16, 18, 6) };
    camKeys(t, [[3.2, [1.35, -8.55, -1.2, 5.6, -.12, .06]], [T.whip, [1.5, -8.6, -1.2, 5.1, -.08, .06], k => k], [T.dig, [HX, .9, -1.2, 6.6, 0, .12], easeIn]]);
    if (t > T.whip) { cur.blur = 12; cur.item.all = 1; }
  }
  function shotDig(t) {
    const d = digD(t), room = smooth(t, 7.2, 7.72), ramp = smooth(t, w('dig', 5) - .1, w('dig', 5) + .1), stabK = stabs.reduce((s, q) => Math.max(s, bump(t, q - .22, q + .18)), 0), spin = ramp * (1 - smooth(t, 7.1, 7.4));
    cur.cavity = [d, room, true]; cur.digging = d > .02; cur.item.all = 0; cur.noLid = true; cur.cap = false; cur.under = lerp(.05, .5, smooth(d, 2, 9)); cur.lampK = smooth(t, 7.2, 7.7) * .8;
    const osc = Math.sin(t * 52);
    cur.gator = { x: HX + spin * osc * .03, y: -Math.max(0, d) , z: -1.75, yaw: lerp(.32, 0, smooth(t, stabs[2], 6.4)) - 1.0 * room, hat: 1, look: t < stabs[0] - .2 ? [0, 0] : [0, lerp(-.8, .1, room)], brow: t < stabs[0] - .2 ? .2 : spin ? -.2 : .4, wide: spin * .6 + room * .5, headPitch: stabK * .22, pitch: stabK * .16, sq: spin * osc * .05, armL: [.15 - stabK * .5 + spin * osc * .5, .1], armR: [.15 - stabK * .5 - spin * osc * .5, .1] };
    const s = W.shovel; s.visible = true; s.position.set(HX - .1, -d + .95 + bump(t, stabs[0] - .3, stabs[0]) * .3 - stabK * .35 + spin * osc * .22, -1.02); s.rotation.set(-.12 + stabK * .2, 0, .24 * (1 - stabK * .6) + spin * osc * .22);
    if (room > .3) { s.rotation.z = .24; }
    const y = -digD(t - .04) + 1.05;
    const a = [[T.dig, [HX, 1.0, -1.2, 6.5, 0, .13]], [w('dig', 2) - .1, [HX, 1.0, -1.2, 5.7, .05, .13], easeOut], [6.3, [HX - .1, .9, -1.2, 6.2, .05, .11]]];
    camKeys(t, a); const k = smooth(t, stabs[2] - .1, 6.6); cur.cam.y = lerp(cur.cam.y, y, k); cur.cam.h = lerp(cur.cam.h, 7.4, k);
    if (t > 7.1) { const q = easeIO(prog(t, 7.1, 7.8)); cur.cam.x = lerp(cur.cam.x, .05, q); cur.cam.y = lerp(cur.cam.y, -7.3, q); cur.cam.h = lerp(cur.cam.h, 11.4, q); }
    cur.shake = spin * .035 * Math.sin(t * 70) + stabs.reduce((s, q) => s + wob(t, q, .05, 50, 12), 0); cur.blur = spin > .5 && t < 7.2 ? 3 : 1;
  }
  function shotBeams(t) {
    const it = cur.item; it.all = 0; cur.cavity = [10, 1, false]; cur.under = .62; cur.lampK = .85; it.stage = 'build';
    const hit = slam.reduce((s, q) => s + bump(t, q - .12, q + .14), 0), last = slam.slice(0, 5).reduce((s, q) => s + wob(t, q, .1, 26, 9), 0), scared = 1 - smooth(t, slam[0] - .15, slam[0]);
    it.posts = [prog(t, slam[0] - .24, slam[0]), prog(t, slam[1] - .24, slam[1])]; it.top = prog(t, slam[2] - .26, slam[2]); it.loft = pop(t, slam[3] - .1, .4); it.floor = t - slam[4]; it.wall = t - slam[4] - .16; it.ladder = pop(t, slam[4] + .42, .35);
    const lift = smooth(t, slam[4], slam[4] + .3) * .09;
    cur.gator = { x: .25, y: ROOM.b + lift + hit * .22 * (1 - scared), z: -1.3, yaw: -.1 + noise(t * 1.4, 2) * .12, hat: 1, wide: scared * .7, brow: scared ? 1 : .15, tilt: scared * .7, look: scared ? [Math.sin(t * 7) * .5, .85] : [noise(t * 2, 4) * .5, .1], headPitch: -.2 * scared, headUp: -.35 * scared, sq: scared * .06 + last, armL: [scared ? 1.35 : .2 + hit * 1.1, scared ? .5 : 0], armR: [scared ? 1.35 : .3 + hit * 1.5, scared ? .5 : 0] };
    if (!scared) { const h = W.hammer; h.visible = true; const up = hit; h.position.set(.25 + .63 + .06, ROOM.b + lift + 1.1 + up * .42, -.72); h.rotation.set(.7 - up * 1.1, 0, -.12); }
    if (t < slam[0] - .13) { camKeys(t, [[T.beams, [.1, -8.45, -1, 6.4, -.08, .05]], [slam[0] - .13, [.2, -8.4, -1, 5.9, .02, .05], k => k]]); }
    else camKeys(t, [[slam[0] - .13, [0, -7.2, -1, 11.9, .05, .05]], [T.hide, [0, -7.2, -1, 11.0, -.05, .05], k => k]]);
    cur.shake = slam.slice(0, 4).reduce((s, q) => s + wob(t, q, .13, 55, 11), 0);
  }
  function shotHide(t) {
    const shut = w('hide', 2) + .32, peek = w('hide', 11) + .02;
    let lid = -1.95; if (t > shut - .24) lid = -1.95 * (1 - easeIn(prog(t, shut - .24, shut))); const open = pop(t, peek, .3) * (1 - easeIn(prog(t, 15.58, 15.68))); lid += -(.36 + Math.sin(t * 9) * .008) * open; cur.lid = lid + wob(t, shut, -.05, 30, 12) * (t > shut);
    const down = easeIO(prog(t, shut - .42, shut - .16));
    if (t < shut) cur.gator = { x: HX, y: lerp(-1.28, -3.6, down) + bump(t, T.hide, T.hide + .3) * .12, z: HZ, yaw: 0, hat: 1, look: keys(t, [[11.7, [0, 0]], [11.85, [-1, 0]], [12.15, [-1, 0]], [12.3, [1, 0]], [12.5, [1, 0]], [12.6, [0, .1]]]), headYaw: keys(t, [[11.7, 0], [11.9, -.45], [12.15, -.45], [12.35, .45], [12.5, .45], [12.62, 0]]), brow: .3, armL: [1.2, 0], armR: [1.2, 0] };
    else cur.gator = { x: HX, y: lerp(-3.4, -1.94, pop(t, peek - .04, .28)) - 1.2 * easeIn(prog(t, 15.56, 15.66)), z: HZ - .1, yaw: 0, look: t < 15.2 ? [0, .1] : [0, .95], brow: -.25 + .4 * smooth(t, 15.3, 15.4), blink: bump(t, 15.1, 15.22), visible: t > peek - .05 };
    const dx = keys(t, [[12.75, -1.7], [14.15, HX + .02]], k => k), walking = t > 12.75 && t < 14.15, th = -Math.min(0, cur.lid), r = 1.02;
    const turn = smooth(t, 14.1, 14.3); cur.duck = { x: dx, y: Math.sin(th) * r + bump(t, peek, peek + .26) * .18, z: -3 + Math.cos(th) * r, yaw: lerp(1.35, .1, turn), walk: walking ? t * 17 : 0, pitch: -th * .9 * turn, headPitch: keys(t, [[14.3, 0], [14.42, .75], [14.72, .75], [14.84, 0]]), headYaw: keys(t, [[13.0, 0], [13.2, -.6], [13.5, -.6], [13.7, 0]]), headRoll: keys(t, [[14.84, 0], [14.95, .34], [15.2, .34], [15.3, 0]]), quack: bump(t, 15.3, 15.5), flap: bump(t, 15.28, 15.6) * .9 + bump(t, peek, peek + .3) * .8, visible: t > 12.7 };
    camKeys(t, [[T.hide, [HX, .75, -1.6, 6.2, .0, .2]], [shut, [HX - .1, .7, -1.6, 5.9, .0, .2]], [13.3, [1.3, .75, -1.6, 5.7, -.04, .18]], [14.3, [HX - .05, .62, -1.6, 4.7, .0, .17]], [T.cozy, [HX, .55, -1.6, 4.2, .02, .16], k => k]]);
    cur.under = .05; cur.shake = wob(t, shut, .06, 55, 11);
  }
  const pillowK = (P, t) => T.pillows + .1 + P.i * .034;
  function shotCozy(t) {
    const it = cur.item; it.neon = -1; it.shelf = it.arcade = it.bag = it.shroom = 0; it.deco = pop(t, w('cozy', 6) + .02, .4); it.peri = 0; it.rug = prog(t, w('cozy', 7), w('cozy', 7) + .6); it.pill = 'rain'; it.shroom = pop(t, w('cozy', 8) - .35, .4);
    const on = w('cozy', 5); it.bulbs = t - on; cur.lampK = smooth(t, on, on + .55); cur.under = lerp(1.12, .8, cur.lampK); cur.dark = 1 - cur.lampK;
    if (t < T.pillows) {
      const hop = bump(t, w('cozy', 7) + .16, w('cozy', 7) + .46), wow = smooth(t, on, on + .3);
      cur.gator = { x: .3, y: FL + hop * .45, z: -1.55, yaw: lerp(-.3, .05, smooth(t, 16.3, 16.9)), look: t < on ? [Math.sin(t * 3) * .6, .1] : [keys(t, [[on, -.8], [on + .5, .8], [on + .8, 0]]), .7 - .9 * smooth(t, w('cozy', 6), w('cozy', 7))], brow: wow * .8, wide: wow * .5, armL: [.1 + 1.15 * wow - .5 * hop + wob(t, on, .2), 0], armR: [.1 + 1.15 * wow + wob(t, on, .2), 0], headPitch: -.16 * wow * (1 - smooth(t, w('cozy', 6), w('cozy', 7))), sq: wob(t, w('cozy', 7) + .46, .12, 24, 9) };
      camKeys(t, [[T.cozy, [.1, -7.95, -1, 8.8, .07, .05]], [on - .06, [.3, -8.62, -1, 6.3, .03, .05], k => k * k * (3 - 2 * k)], [on + .5, [0, -7.5, -1, 10.3, -.03, .05], easeOut], [T.pillows, [-.1, -7.7, -1, 9.6, -.06, .09], k => k]]);
    } else {
      const sink = smooth(t, 20.5, 21.0); cur.gator = { x: HX, y: FL - .62 * sink, z: -1.8, yaw: -.12, look: t < 20.45 ? [0, .9] : [0, 0], brow: lerp(.8, .1, sink), tilt: .3, wide: .5 * (1 - sink), headPitch: -.2 * (1 - sink), blink: bump(t, 21.06, 21.2), armL: [1.3, 0], armR: [1.3, 0], sq: wob(t, 20.3, .05, 30, 3) };
      camKeys(t, [[T.pillows, [1.6, -8.35, -1, 6.6, -.1, .08]], [T.cool, [1.72, -8.75, -1, 4.7, -.03, .08], easeIO]]);
    }
  }
  function shotCool(t) {
    const it = cur.item; const nk = w('cool', 4) + .02; it.neon = t < nk ? 0 : t < nk + .36 ? (hash(Math.floor((t - nk) * 30)) > .45 ? 1 : .15) : 1; it.bag = t > T.arc ? 1 : 0; it.shelf = t - T.snack - .06; it.arcade = t - T.arc; it.peri = clamp(easeOut(prog(t, T.peri, T.peri + .34)) + wob(t, T.peri + .3, .06, 26, 9));
    if (t < T.snack) {
      const a = w('cool', 4) + .16; cur.gator = { x: .45, y: FL, z: -1.35, yaw: lerp(.35, -.05, smooth(t, 21.9, 22.4)), shades: easeIn(prog(t, a - .3, a)), sq: wob(t, a, .1, 24, 8), headRoll: t > a ? -.1 * pop(t, a, .3) : 0, look: t < a ? [0, .8 * smooth(t, a - .4, a - .2)] : [0, 0], brow: t > a ? .2 : .4, armL: [.1 + pop(t, a, .3) * .9, .5], armR: [.1, 0] };
      camKeys(t, [[T.cool, [.35, -7.75, -1, 8.6, -.08, .05]], [T.snack, [.4, -7.8, -1, 7.7, .04, .05], k => k]]);
    } else if (t < T.arc) {
      const c = bump(t, 24.02, 24.2) + bump(t, 24.24, 24.4); cur.gator = { x: -.72, y: FL + bump(t, T.snack, T.snack + .24) * .3, z: -1.9, yaw: -.7, look: [-.6, .3], brow: .6, wide: .4, armL: [.7, 0], armR: [.7, .3], jawAdd: c, sq: c * .05, shades: 0 };
      camKeys(t, [[T.snack, [-1.6, -8.3, -2, 6.6, .12, .05]], [T.arc, [-1.65, -8.3, -2, 6.1, .06, .05], k => k]]); cur.snackFly = t;
    } else if (t < T.peri) {
      const j = Math.sin(t * 40); cur.gator = { x: 1.42, y: FL, z: -1.95, yaw: -1.02, look: [-.45, .1], brow: -.1, wide: .3, armL: [.12 + j * .22, -.1], armR: [.12 - j * .22, .2], roll: j * .025, headUp: j * .04 }; cur.playing = t;
      camKeys(t, [[T.arc, [.72, -8.3, -2, 6.4, -.12, .06]], [T.peri, [.78, -8.35, -2, 5.8, -.06, .06], k => k]]); cur.shake = wob(t, T.arc + .2, .08, 55, 11);
    } else {
      cur.gator = { x: -.36, y: FL, z: -.72, yaw: 1.28, look: [.35, .05], brow: .3, tilt: -.3, wide: .3 * smooth(t, 25.8, 26.0), armL: [.75, .3], armR: [.75, .3], pitch: .1 * smooth(t, T.peri + .2, T.peri + .5), headYaw: 0, blink: bump(t, 25.55, 25.7) };
      camKeys(t, [[T.peri, [.05, -8.25, -.7, 6.0, .06, .05]], [T.spy, [.12, -8.3, -.7, 4.9, .1, .05], k => k]]);
    }
  }
  function shotSpy(t) {
    const up = pop(t, T.spy + .02, .3), a = t - T.spy; cur.periTop = -1.1 + 1.95 * up; cur.periYaw = keys(t, [[T.spy + .3, 0], [T.spy + .5, 1.15, backOut]]); cur.under = 0; cur.gator = { visible: false };
    cur.duck = { x: 1.98, y: 0, z: -.95, yaw: keys(t, [[T.spy + .2, .7], [T.spy + .5, -1.0]]), headYaw: keys(t, [[T.spy + .1, .3], [T.spy + .36, -.3]]), headRoll: .25 * smooth(t, T.spy + .5, T.spy + .65), visible: true };
    if (t < T.pov) camKeys(t, [[T.spy, [1.34, .5, -.6, 4.5, .02, .1]], [T.pov, [1.36, .5, -.6, 4.2, .02, .1], k => k]]);
    else { cur.periTop = -2; cur.pov = 1; const k = prog(t, T.pov, T.rain); Object.assign(cur.duck, { x: 2.2 + Math.sin(t * 4) * .02, z: -2.3 + k * .9, yaw: 0, headYaw: 0, headRoll: keys(t, [[27.1, 0], [27.25, .4], [27.33, .4], [27.4, 0]]), headPitch: .05, quack: bump(t, 27.4, 27.52) + bump(t, 27.56, 27.68), flap: bump(t, 27.4, 27.68), walk: t < 27.28 ? t * 17 : 0 }); setCam(2.2, .85, -1.6, 1.95, { pitch: .06, roll: Math.sin(t * 3) * .02 }); }
  }
  function sitting(t) { const sip = smooth(t, 30.42, 30.62) * (1 - smooth(t, 30.95, 31.15)); return { x: -1.0, y: FL - .02, z: -1.45, yaw: .2, legsUp: 1.3, blanket: true, sq: .03 + breathe(t), armL: [.42 + sip * .5, -.38], armR: [.42 + sip * .5, -.38], sip }; }
  function mug(p, t) { const m = W.mug; m.visible = true; const r = .92, a = p.yaw; m.position.set(p.x + Math.sin(a) * r, p.y + 1.06 + p.sip * .28, p.z + Math.cos(a) * r); m.rotation.set(-p.sip * .5, a, 0); W.steam.forEach((s, i) => { const k = (t * .55 + i / 4) % 1; s.position.set(Math.sin(t * 2 + i * 2) * .05 * (1 + k), .2 + k * .75, 0); s.scale.setScalar(.22 + k * .4); s.material.opacity = Math.sin(k * Math.PI) * .3; }); }
  function shotRain(t) {
    const k = easeIO(prog(t, 28.55, 30.5)); cur.crate = 1; cur.night = 1; cur.rain = 1; cur.under = 1; cur.arcOn = 1;
    const p = sitting(t); cur.gator = { ...p, look: t < 28.9 ? [.3, .9] : [0, -.1 - p.sip * .3], headPitch: t < 28.9 ? -.12 : p.sip * -.1, blink: Math.max(bump(t, 29.3, 29.5), p.sip > .5 ? 1 : 0), brow: .5 - p.sip * .3 }; mug(p, t);
    cur.duck = { x: HX + .2, y: 0, z: -1.5, yaw: -.3 + Math.sin(t * 2) * .2, headPitch: .2, headYaw: noise(t * 2, 5) * .5, visible: t < 30.2 };
    camKeys(28.55, [[28.55, [0, -4.2, -1, 13.9, .03, .05]]]); const a = [0, -4.25 + (t - T.rain) * .08, -1, 13.9 - (t - T.rain) * .25, .05, .05], b = [-.55, -8.2 - (t - 30) * .05, -1.2, 6.7 - (t - 30) * .3, -.03, .06]; const v = a.map((q, i) => lerp(q, b[i], k)); setCam(v[0], v[1], v[2], v[3], { yaw: v[4], pitch: v[5] });
    cur.capY = t < w('rain', 9) - .05 ? 700 : 1480;
  }
  function shotAsk(t) {
    const p = sitting(t); cur.crate = 1; cur.night = 1; cur.under = 1; cur.arcOn = 1; const dk = pop(t, T.duck + .28, .34), see = smooth(t, 33.3, 33.4); p.sip = 0; p.armL = p.armR = [.42, -.38];
    cur.gator = { ...p, yaw: .1, brow: bump(t, 31.3, 32.5) * .8 + see * .9, tilt: see * .4, wide: see, look: t < 33.3 ? [keys(t, [[32.6, 0], [32.75, -.8], [32.95, -.8], [33.1, 0]]), 0] : [lerp(0, 1.1, see), .1], headRoll: bump(t, 31.5, 32.6) * .13, headPitch: bump(t, 32.65, 33.3) * .1, headYaw: see * .4 }; mug({ ...p, yaw: .1 }, t);
    cur.duck = { x: .24, y: FL + lerp(-.75, .34, dk), z: -2.3, yaw: -.12, shades: 1, headYaw: 0, headRoll: wob(t, T.duck + .4, .3, 14, 5), quack: bump(t, 33.34, 33.5), flap: bump(t, 33.34, 33.55), visible: t > T.duck + .2, hat: 1 };
    camKeys(t, [[T.ask, [-.75, -8.42, -1.3, 4.7, .06, .06]], [T.duck, [-.7, -8.45, -1.3, 4.3, .02, .06], k => k], [T.duck + .34, [-.52, -8.42, -1.3, 4.9, -.05, .07]], [T.up, [-.5, -8.42, -1.3, 4.75, -.05, .07], k => k], [END - .02, HOOKCAM, k => 1 - Math.pow(1 - k, 2.6) * (1 - k * .0)]]);
    if (t > T.up) { cur.blur = t > END - .06 ? 1 : 12; const q = smooth(t, T.up + .1, T.up + .26); cur.night = 1 - q; cur.under = Math.max(.15, smooth(cur.cam.y, -.5, -6)); if (t > T.up + .16) { cur.gator = hookPose(0); W.mug.visible = false; cur.duck = { visible: false }; } }
  }
  const SHOTS = [[0, shotHook], [3.2, shotHow], [T.dig, shotDig], [T.beams, shotBeams], [T.hide, shotHide], [T.cozy, shotCozy], [T.cool, shotCool], [T.spy, shotSpy], [T.rain, shotRain], [T.ask, shotAsk]];

  // ---------- apply state ----------
  const setMat = (o, k) => { o.visible = k > .001; if (o.visible) o.scale.setScalar(Math.max(.001, k)); };
  function applyItems(t) {
    const it = cur.item, fin = it.all === 1, B = it.stage === 'build', gone = it.all === 0 && !B; W.base.visible = !gone; if (gone) { W.lamp.visible = true; W.periTop.visible = false; return; }
    const drop = (o, y, k, from = 8) => { o.visible = k > 0; o.position.y = y + from * (1 - k * k); };
    drop(W.postL, -6.85, fin ? 1 : it.posts[0], 7); drop(W.postR, -6.85, fin ? 1 : it.posts[1], 7); drop(W.top, -3.74, fin ? 1 : it.top, 4); W.brace.visible = fin || it.top >= 1;
    setMat(W.loft, fin ? 1 : it.loft); setMat(W.loftDeco, fin ? it.deco : 0); setMat(W.ladder, fin ? 1 : it.ladder);
    W.floor.forEach((p, i) => { const k = fin ? 1 : prog(it.floor, i * .04 - .12, i * .04 + .02); p.visible = k > 0; p.position.y = ROOM.b + .02 + (1 - k) * 2.2; p.rotation.z = (1 - k) * .5; });
    W.wall.forEach((p, i) => { const k = fin ? 1 : pop(it.wall, ((i * 5) % 14) * .026, .3); p.visible = k > 0; p.scale.y = Math.max(.01, k); p.position.y = ROOM.b + 3.2 * k; });
    const deco = fin; W.wires.visible = W.rug.visible = W.shrooms.visible = deco; [W.crate, W.bag, W.shelf, W.arcade, W.neon, W.neonGlow, W.peri].forEach(o => o.visible = deco); W.pillows.forEach(p => p.o.visible = deco);
    if (!deco) { W.periTop.visible = false; return; }
    W.bulbs.forEach((b, i) => { const a = it.bulbs - i * .033, k = a < 0 ? 0 : (1 + .9 * Math.exp(-a * 9)) * (.93 + .07 * noise(t * 2.2 + i * 4, i)); b.m.color.set('#5a4640').lerp(C('#fff0b8'), clamp(k)); b.g.visible = k > 0; b.g.material.opacity = .6 * k; });
    { const k = it.rug, len = 4.7 * easeIO(k); W.rug.visible = k > 0; W.rugFlat.scale.x = Math.max(.01, len); W.rugFlat.position.x = len / 2; W.rugTex.repeat.x = Math.max(.01, len / 4.7); W.rugRoll.visible = k < 1; const r = lerp(1.5, .35, k); W.rugRoll.scale.set(r, 1, r); W.rugRoll.position.set(len, .2 * r, 0); W.rugRoll.rotation.y = len * 3; }
    setMat(W.shrooms, it.shroom); W.shrooms.position.y = (1 - it.shroom) * ROOM.b;
    for (const P of W.pillows) { let y = P.y, x = P.x, z = P.z, s = 0, vis = true, ry = P.ry;
      if (it.pill === 'rain') { const a = t - pillowK(P, t), H = 7.5; if (a < 0) vis = false; else { const fall = Math.min(1, a / .36); y = P.y + H * (1 - fall * fall); s = wob(a, .36, .3, 24, 9); ry += (1 - fall) * 3; } }
      else { for (const [b, f] of [[cur.burst, 1], [it.burstDuck, .4]]) if (b !== undefined) { const a = t - b; if (a > 0) { const v = (2.4 + hash(P.i * 3.1) * 4.2) * f, h = v * a - 8.5 * a * a, out = Math.max(0, h) > 0 ? 1 : 0; y += Math.max(0, h); x += (P.x - HX) * .5 * f * Math.sin(clamp(a * 8.5 / v) * Math.PI) ; ry += out * a * 3 * (hash(P.i) - .5); if (!out) s = wob(a, v / 8.5, .2, 22, 8); else s = 0; } } }
      P.o.visible = vis; P.o.position.set(x, y, z); P.o.rotation.set(P.rx, ry, P.rz); P.o.scale.set(P.s * (1 + s * .4), P.s * 1.15 * (1 - s), P.s * (1 + s * .4)); }
    W.crate.visible = !!cur.crate;
    { const k = it.bag; W.bag.visible = k > .01; const sat = cur.gator && cur.gator.blanket ? 1 : 0; W.bag.scale.set(1.08 * k * (1 + sat * .08), .66 * Math.max(.01, k) * (1 - sat * .06), .98 * k); W.bag.position.y = ROOM.b + .6 * Math.max(.01, k); W.bag.position.z = sat ? -1.95 : -1.75; W.bag.position.x = -1.0; }
    { const a = it.shelf, k = pop(a, 0, .34); W.shelf.visible = k > 0; W.shelf.scale.set(1, Math.max(.01, k), 1); W.snacks.forEach((q, i) => { const s = pop(a, .14 + ((i * 7) % W.snacks.length) * .019, .26); q.g.visible = s > 0; q.g.scale.setScalar(Math.max(.01, s)); }); }
    { const a = it.arcade, k = prog(a, 0, .2); W.arcade.visible = k > 0; W.arcade.position.y = ROOM.b + .09 + 6 * (1 - k * k); const sq = wob(a, .2, .1, 26, 9); W.arcade.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5); const on = a > .34 ? 1 : 0; W.arcGlow.material.opacity = .3 * on * (.85 + .15 * noise(t * 9, 3)); W.arcL.intensity = 5.5 * on * (.85 + .15 * noise(t * 9, 3)); W.arcL.position.set(.8, -8.2, -2.4); drawScreen(t, on); W.stick.rotation.z = cur.playing ? Math.sin(t * 40) * .4 : 0; }
    { const n = Math.max(0, it.neon); W.neon.visible = W.neonGlow.visible = it.neon >= 0; W.neon.material.opacity = .13 + .87 * n; W.neonGlow.material.opacity = .32 * n; W.neonL.intensity = 7 * n; }
    W.setPeri(lerp(-5.0, -8.84, it.peri)); W.peri.visible = it.peri > 0 || it.periIdle; 
    W.periTop.visible = cur.periTop > -1.05; W.periTop.position.set(.62, cur.periTop, -.35); W.periTop.userData.hd.rotation.y = cur.periYaw || 0;
  }
  function drawScreen(t, on) {
    const g = W.scr; g.fillStyle = on ? '#0d1038' : '#07060f'; g.fillRect(0, 0, 96, 80); if (on) { g.fillStyle = '#26307a'; for (let i = 0; i < 6; i++) g.fillRect(0, 14 + i * 12, 96, 1); const px = (t * 38) % 112 - 8, m = Math.sin(t * 22) > 0; for (let i = 0; i < 9; i++) { const x = 6 + i * 10.5; if (x > px + 8) { g.fillStyle = '#ffd04a'; g.fillRect(x, 42, 4, 4); } } g.fillStyle = '#46bd5f'; g.fillRect(px, 34, 13, 16); g.fillStyle = '#fff'; g.fillRect(px + 7, 36, 4, 4); if (m) { g.fillStyle = '#0d1038'; g.fillRect(px + 7, 42, 8, 5); } g.fillStyle = '#ff6f91'; const ex = 104 - (t * 21) % 118; g.fillRect(ex, 62, 10, 9); g.fillStyle = '#57e0ff'; g.fillRect(96 - (t * 30) % 110, 20, 9, 8); g.fillStyle = '#fff'; g.font = '9px Lilita'; g.fillText(String(1000 + Math.floor(t * 30) * 10), 4, 10); } W.scrTex.needsUpdate = true;
  }
  function render3D(t) {
    cur = { cam: null, gator: null, duck: { visible: false }, lid: 0, item: { all: 1, bulbs: 9, deco: 1, rug: 1, shroom: 1, bag: 1, shelf: 9, arcade: 9, neon: 1, peri: 0, pill: 'rest' }, cavity: [10, 1, false], cap: true, under: null, lampK: 1, night: 0, rain: 0, shake: 0, blur: 1, periTop: -2, dark: 0, capY: 1480, digging: true };
    W.shovel.visible = W.hammer.visible = W.mug.visible = false;
    let s = SHOTS[0][1]; for (const q of SHOTS) if (t >= q[0]) s = q[1]; s(t);
    const c = cur.cam, under = cur.under ?? smooth(c.y, -.5, -6);
    // camera
    const dist = c.h / 2 / HALF, sh = cur.shake; cam.position.set(c.x + dist * Math.sin(c.yaw) * Math.cos(c.pitch) + sh * .4, c.y + dist * Math.sin(c.pitch) + sh, c.z + dist * Math.cos(c.yaw) * Math.cos(c.pitch)); cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); cam.lookAt(c.x + sh * .4, c.y + sh, c.z);
    // light
    const n = cur.night, u = cur.u = clamp(under), lk = cur.lampK, dk = cur.dark;
    W.hemi.intensity = lerp(1.62, lerp(.86, .62, dk), u) * lerp(1, .8, n * (1 - u * .4)); W.hemi.color.set('#ffffff').lerp(C(dk > .5 ? '#9fb4ff' : '#ffd9b8'), u * .75).lerp(C('#8fa8ff'), n * .45); W.hemi.groundColor.set('#2b4a5c').lerp(C(dk > .5 ? '#1a1f4a' : '#4a2a3a'), u);
    W.sun.intensity = lerp(2.35, .55, n) * lerp(1, .82, u * (1 - n)); W.sun.color.set('#fff6e0').lerp(C('#7f9cff'), n);
    const lampOn = W.base.visible || lk > 0; W.lamp.intensity = lampOn ? 62 * lk : 0; W.fill.intensity = lampOn ? 11 * lk * u : 0; W.neonL.intensity = W.arcL.intensity = 0;
    W.sky.material.color.set('#ffffff').lerp(C('#31447f'), n * .92); W.houseWin.material = n > .5 ? (W.winLit ||= new THREE.MeshBasicMaterial({ color: '#ffcf6a' })) : (W.winDay ||= new THREE.MeshLambertMaterial({ color: '#7fd8e8', flatShading: true }));
    // set
    const d = cur.cavity; W.setCavity(Math.max(d[0], .05), d[1], d[2]); const hole = d[0] > .02; W.lawnB.visible = !!cur.noLid && hole; W.lawnA.visible = !W.lawnB.visible; W.lid.visible = !W.lawnB.visible; W.lid.rotation.x = cur.lid; W.cap.visible = cur.cap; W.back.visible = true; W.walls.visible = hole; W.crust.visible = !W.lawnB.visible; W.plug.visible = cur.noLid ? !hole : cur.lid === 0 && cur.cam.y > -3.5; W.crust.visible = true;
    W.sten.visible = hole; W.soil.visible = true;
    applyItems(t);
    if (!cur.item.all && cur.item.stage !== 'build') { W.peri.visible = false; }
    // characters
    const g = { ...cur.gator }; g.jaw = clamp(jawAt(t) * .95 + (g.jawAdd || 0) + (g.wide > .9 ? .5 : 0)); g.blink = Math.max(g.blink || 0, (g.wide || 0) > .5 ? 0 : blinkAt(t)); g.sq = (g.sq || 0) + breathe(t) - jawAt(t) * .008; g.headPitch = (g.headPitch || 0) - jawAt(t) * .05; G.pose(g); D.pose(cur.duck);
    W.setDirt(dirt, t); W.setRain(cur.rain, t);
    W.worm.forEach((s, i) => s.position.set(i * .13, Math.sin(t * 5 - i * .9) * .07 + Math.max(0, 3 - i) * .03, .05));
    W.motes.forEach((m, i) => { m.visible = u > .3 && W.base.visible && lk > .2 && !cur.item.stage; m.position.set(-3 + ((hash(i) * 6 + t * .08 * (hash(i * 3) - .3)) % 6), -9.4 + ((hash(i * 7) * 5.4 + t * .12) % 5.4), -.3 - hash(i * 5) * 2.6); m.material.opacity = .4 * (.5 + .5 * Math.sin(t * 1.5 + i)); });
    gl.render(scene, cam); return cur;
  }

  // ---------- captions + labels ----------
  const chunks = []; for (const l of TL.lines) { const toks = l.text.split(' '); let b = []; l.words.forEach((x, i) => { b.push({ s: x.s, e: x.e, w: toks[i] ?? x.w }); const len = b.reduce((n, q) => n + q.w.length + 1, 0), nx = toks[i + 1]; if (/[.!?,]$/.test(b[b.length - 1].w) || (b.length >= 4 && !(/[.!?,]$/.test(nx || '') && len + nx.length <= 19)) || !nx || len + nx.length > (/[.!?,]$/.test(nx) ? 19 : 17)) { chunks.push(b); b = []; } }); if (b.length) chunks.push(b); }
  chunks.forEach((c, i) => { c.s = c[0].s - .04; c.e = Math.min(chunks[i + 1] ? chunks[i + 1][0].s - .04 : END, c[c.length - 1].e + .45); });
  const STEPS = [[w('dig', 0), T.beams - .05, 'STEP 1', 'DIG'], [w('beams', 0), T.hide - .05, 'STEP 2', 'BEAMS'], [w('hide', 0), T.cozy - .05, 'STEP 3', 'HIDE THE DOOR'], [w('cozy', 0), T.cool - .05, 'STEP 4', 'MAKE IT COZY'], [w('cool', 0), T.rain - .05, 'STEP 5', 'MAKE IT COOL']];
  const INK = '#2b1730';
  const text = (s, x, y, size, fill, k = 1, stroke = .24) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.font = `${size}px Lilita`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = size * stroke; ctx.strokeStyle = INK; ctx.strokeText(s, 0, size * .05); ctx.fillStyle = INK; ctx.fillText(s, 0, size * .11); ctx.fillStyle = fill; ctx.fillText(s, 0, 0); ctx.restore(); };
  const chip = (s, x, y, size, k) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-.025); ctx.font = `${size}px Lilita`; const wd = ctx.measureText(s).width + size * 1.1, h = size * 1.5; ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-wd / 2 - 8, -h / 2 - 8, wd + 16, h + 22, 24); ctx.fill(); ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.roundRect(-wd / 2, -h / 2, wd, h, 18); ctx.fill(); ctx.fillStyle = '#fffaf0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, size * .06); ctx.restore(); };
  function overlay(t, cur) {
    ctx.save(); ctx.scale(scale, scale);
    if (cur.pov) { ctx.fillStyle = '#120a1c'; ctx.beginPath(); ctx.rect(0, 0, W0, H0); ctx.moveTo(1030, 900); ctx.arc(540, 900, 490, 0, Math.PI * 2, true); ctx.closePath(); ctx.fill('evenodd'); ctx.strokeStyle = '#2f1f44'; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(540, 900, 500, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(18,10,28,.55)'; ctx.lineWidth = 5; ctx.beginPath(); for (const [a, b, c, d] of [[60, 900, 300, 900], [780, 900, 1020, 900], [540, 420, 540, 610], [540, 1190, 540, 1380]]) { ctx.moveTo(a, b); ctx.lineTo(c, d); } for (let i = -4; i <= 4; i++) if (Math.abs(i) > 2) { ctx.moveTo(540 + i * 80, 880); ctx.lineTo(540 + i * 80, 920); } ctx.stroke(); }
    else { const u = cur.u, v = ctx.createRadialGradient(540, 900, 620, 540, 940, 1220); v.addColorStop(0, 'rgba(25,8,30,0)'); v.addColorStop(1, `rgba(25,8,30,${lerp(.16, .5, u)})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W0, H0); }
    // hook title (also covers the loop point)
    const tk = t < 3.1 ? 1 : 1 - easeIn(prog(t, 3.1, 3.3)); if (tk > 0 && t < 3.3) { text('HOW TO BUILD A', 540, 232, 66, '#fffaf0', tk); text('SECRET BASE', 540, 330, 124, '#ffd04a', tk * (1 + .02 * Math.sin(t * 6))); }
    if (t > END - .22) { const k = backOut(prog(t, END - .22, END - .02)); text('HOW TO BUILD A', 540, 232, 66, '#fffaf0', k); text('SECRET BASE', 540, 330, 124, '#ffd04a', k); }
    for (const [a, b, s, n] of STEPS) if (t >= a && t < b) { const e = 1 - easeIn(prog(t, b - .12, b)); chip(s, 540, 226, 54, pop(t, a, .3) * e); text(n, 540, 340, n.length > 10 ? 104 : 136, '#fffaf0', pop(t, a + .12, .34) * e); }
    const c = chunks.find(q => t >= q.s && t < q.e);
    if (c) { const size = 98; ctx.font = `${size}px Lilita`; const sp = 26, ws = c.map(q => ctx.measureText(q.w.replace(/[.,]$/, '').toUpperCase()).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (c.length - 1), fit = Math.min(1, 930 / tot); let x = -tot / 2; ctx.save(); ctx.translate(540, cur.capY); const k = lerp(.8, 1, backOut(prog(t, c.s, c.s + .14))) * fit; ctx.scale(k, k); c.forEach((q, i) => { const nx = c[i + 1], act = t >= q.s - .03 && (!nx || t < nx.s - .03); text(q.w.replace(/[.,]$/, '').toUpperCase(), x + ws[i] / 2, act ? -5 : 0, size, act ? '#ffd04a' : '#fffaf0', act ? 1.07 : 1); x += ws[i] + sp; }); ctx.restore(); }
    ctx.restore();
  }
  function renderAt(t) {
    t = clamp(t, 0, END - 1e-4); ctx.globalAlpha = 1; let st = render3D(t); ctx.drawImage(gl.domElement, 0, 0); const n = st.blur;
    for (let i = 1; i < n; i++) { const s = SHOTS.reduce((a, q) => t >= q[0] ? q[0] : a, 0); render3D(Math.max(s, Math.min(END - 1e-4, t + i / n * .7 / FPS))); ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(gl.domElement, 0, 0); }
    ctx.globalAlpha = 1; overlay(t, st); return out;
  }
  return { renderAt, out, gl, total: END, frames: Math.round(END * FPS), events: EV, T };
}
