// SANTA vs DUSKWICK - The Longest Night. 180 s, 180 BPM in 3/4: 1 bar = 1 s, 1 beat = 8 frames.
import * as E from './eng.js';
import * as K from './chars.js';
import * as B from './bg.js';
import * as F from './fx.js';
const { W, H, c, e, both, cam, ST, POST, begin, finish, clamp, lerp, seg, ss, eo, ei, eo5, eio, back, hash, on2, on3, al, mix, shake, withSil, TAU, PI, D, spline, poly, tube, curve, cel, line, circ, col, vn, LIGHTS } = E;
const { BASE, track, footY, wpt } = K;
let VO = {}; const GY = 96, SC = 1.3, RED = '#d3222f', INK = '#0b0720';
// ---- dialogue: id -> start time
const LINES = [['d1', 2.5], ['d2', 6.05], ['d3', 11.7], ['s1', 24.4], ['d4', 28.25], ['s2', 31.2], ['d5', 76.4], ['s3', 79.2], ['d6', 88.5], ['d7', 97.6], ['s4', 110.7], ['d8', 140.4], ['s7', 144.7], ['s8', 160.2], ['d9', 164.6], ['s9', 168.2]];
const HO = [119, 120, 121], NAMES = ['DASHER', 'DANCER', 'PRANCER', 'VIXEN', 'COMET', 'CUPID', 'DONDER', 'BLITZEN'];
const talk = (id, t) => { const l = LINES.find(q => q[0] === id), v = VO[id]; if (!l || !v) return 0; const i = Math.floor((t - l[1]) * 12 + 1e-6); return i >= 0 && i < v.env.length ? v.env[i - i % 2] : 0; };
export const EV = []; const ev = (t, type, v = 1, pan = 0) => { EV.push({ t, type, v, pan }); return t; };

// ---- pose library (degrees; 0 = down, + = forward)
const SP = {
  stand: { lean: 2, a1: [-8, 10], a2: [14, 30], l1: [-10, -12], l2: [14, 6] },
  guard: { lean: 10, a1: [24, 112], a2: [52, 128], l1: [-32, -46], l2: [36, 2] },
  duck: { lean: 44, hd: -26, a1: [10, 110], a2: [40, 130], l1: [-20, -84], l2: [78, -28] },
  wind: { lean: -10, a1: [-78, 8], a2: [58, 118], l1: [-36, -52], l2: [32, -6] },
  punch: { lean: 22, hd: -22, a1: [70, 88], fs1: 1.5, a2: [-30, 70], l1: [-50, -58], l2: [50, -2], mouth: .8 },
  jab: { lean: 18, hd: -8, a2: [92, 92], fs2: 1.35, a1: [-10, 100], l1: [-40, -52], l2: [44, 0], mouth: .3 },
  upW: { lean: 46, hd: -24, a1: [-60, 34], a2: [30, 110], l1: [-10, -86], l2: [82, -20], mouth: 0 },
  upper: { lean: -6, hd: -18, a2: [146, 170], fs2: 1.6, a1: [-40, 30], l1: [-20, -44], l2: [30, -36], mouth: 1 },
  block: { lean: -6, a1: [66, 158], a2: [78, 160], l1: [-34, -46], l2: [34, 8], lid: .4 },
  kickW: { lean: -8, a1: [-30, 60], a2: [40, 110], l1: [-6, -10], l2: [70, -40] },
  kick: { lean: -34, hd: 20, a1: [-60, 0], a2: [20, 90], l1: [-6, -14], l2: [98, 96], f2: -70, mouth: .6 },
  hurt: { lean: -24, hd: -22, a1: [-50, -14], a2: [40, 76], l1: [-16, -48], l2: [42, 26], mouth: .8, lid: .05, brow: .2 },
  fall: { lean: -20, hd: -26, a1: [120, 150], a2: [150, 170], l1: [40, 20], l2: [70, 30], mouth: .9, lid: .05, brow: .2, rot: -70 },
  kneel: { lean: 30, hd: 18, a1: [22, 6], a2: [44, 20], l1: [-6, -92], l2: [88, 2], lid: .05, brow: .1 },
  roar: { lean: -8, hd: -16, a1: [-44, 22], a2: [42, -14], l1: [-30, -26], l2: [34, 20], mouth: 1 },
  fly: { lean: 14, hd: -40, a2: [118, 122], fs2: 1.6, a1: [-30, 10], l1: [-30, -60], l2: [-6, -50], mouth: .6, rot: 48 },
};
const DP = {
  stand: { lean: 0, a1: [-16, 12], a2: [26, 62], open2: 1, l1: [-10, -12], l2: [12, 2], st: 176, wx: -1 },
  ready: { lean: 12, a1: [-26, 46], a2: [62, 104], open2: 1, l1: [-36, -48], l2: [38, 4], st: 128 },
  swW: { lean: -14, a1: [-104, -140], a2: [40, 100], open2: 1, l1: [-38, -50], l2: [30, 0], st: 236, grin: 1 },
  sw: { lean: 26, hd: -10, a1: [94, 88], a2: [-30, 30], open2: 1, l1: [-48, -58], l2: [48, 0], st: 84, mouth: .6, grin: 1 },
  ovh: { lean: -16, a1: [172, 192], a2: [160, 182], l1: [-30, -70], l2: [40, -40], st: 216, grin: 1, mouth: .5 },
  smash: { lean: 40, hd: -20, a1: [62, 46], a2: [70, 52], l1: [-44, -60], l2: [60, -6], st: 62, grin: 1 },
  block: { lean: -8, a1: [74, 130], a2: [84, 96], l1: [-34, -44], l2: [30, 6], st: 172, lid: .5 },
  claw: { lean: 24, hd: -8, a2: [94, 92], fs2: 1.4, open2: 1, a1: [-60, -20], l1: [-44, -54], l2: [44, 0], st: 200, grin: 1, mouth: .5 },
  hurt: { lean: -28, hd: -26, a1: [-70, -40], a2: [54, 96], open2: 1, l1: [-14, -50], l2: [44, 28], st: 236, mouth: 1, grin: 0, lid: 1, brow: -.4 },
  kick: { lean: -36, hd: 22, a1: [-70, -30], a2: [20, 90], open2: 1, l1: [-4, -10], l2: [96, 94], f2: -66, st: 210, grin: 1 },
  fly: { lean: 16, hd: -14, a1: [-50, -20], a2: [60, 90], open2: 1, l1: [-26, -54], l2: [-4, -40], st: 236, rot: 44, grin: .8 },
  fall: { lean: -24, hd: -26, a1: [120, 150], a2: [150, 176], open2: 1, l1: [44, 20], l2: [74, 30], mouth: 1, grin: 0, lid: 1, brow: -.5, rot: -74, st: 200 },
  cast: { lean: -10, hd: -12, a1: [168, 178], a2: [120, 150], open2: 1, l1: [-8, -18], l2: [14, -10], st: 180, mouth: .7, grin: 1 },
};
const sp = (n, x = 0, y = 0, m = {}) => ({ ...SP[n], x, y, ...m }), dp = (n, x = 0, y = 0, m = {}) => ({ ...DP[n], x, y, ...m });
const walk = (ph, a = 1) => { const s = Math.sin(ph), k = Math.cos(ph); return { l1: [s * 30 * a, s * 30 * a - Math.max(0, k) * 46 * a - 4], l2: [-s * 30 * a, -s * 30 * a - Math.max(0, -k) * 46 * a - 4], a1: [-s * 26 * a, -s * 26 * a + 18], lean: 6 }; };
const run = ph => { const s = Math.sin(ph), k = Math.cos(ph); return { lean: 34, hd: -20, l1: [s * 66 + 10, s * 66 - 20 - Math.max(0, k) * 90], l2: [-s * 66 + 10, -s * 66 - 20 - Math.max(0, -k) * 90], a1: [-s * 70, -s * 70 + 80], a2: [s * 70, s * 70 + 80] }; };
const eF = q => eo5(q);

// ---- figure wrappers
let T = 0, T2 = 0;
const plant = (p, k) => ({ ...p, y: (p.y || 0) + GY - footY({ ...BASE, ...p }, k) * p.s });
function santa(p, o = {}) { const q = { s: SC, dir: 1, ...p }, r = o.air ? q : plant(q, 'santa'); let J; both(g => { J = K.santa(g, r, { t: T2, ...o }); }); return { ...J, p: r, W: pt => wpt(r, pt) }; }
function dusk(p, o = {}) { const q = { s: SC, dir: -1, ...p }, r = o.air ? q : plant(q, 'dusk'); let J; both(g => { J = K.dusk(g, r, { t: T2, ...o }); }); return { ...J, p: r, W: pt => wpt(r, pt) }; }
const light = (l, fn) => { const o = ST.light, L = ST.L; ST.light = l; ST.L = LIGHTS[l].L; fn(); ST.light = o; ST.L = L; };
const shadow = (x, w, a = .4) => { c.fillStyle = `rgba(16,12,50,${a})`; c.beginPath(); c.ellipse(x, GY + 4, w, w * .12, 0, 0, TAU); c.fill(); };
const dim = (a, colr = '#04030f') => { c.fillStyle = al(colr, a); c.fillRect(0, 0, W, H); };
const imp = (t, h) => t >= h && t < h + 1 / 12 ? 1 : t >= h + 1 / 12 && t < h + 1 / 6 ? 2 : 0;
function impactFrame(k, x, y, fn, A = '#ffffff', Bk = '#0a0616') { // two inverted drawings on the frame of contact
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = k === 1 ? A : Bk; c.fillRect(0, 0, W, H); F.radial(x, y, T, k === 1 ? Bk : A, { n: 90, r0: 430, w: 1.3, a: 1 }); c.restore(); withSil(k === 1 ? Bk : A, fn); POST.bloom = 0; POST.vig = 0;
}
const flashes = (t, L, a = .5, d = .12) => { let m = 0; for (const h of L) if (t >= h && t < h + d) m = Math.max(m, a * (1 - (t - h) / d)); POST.flash = Math.max(POST.flash, m); };
const quake = (t, L) => { let a = 0; for (const [h, v, d = .4] of L) if (t >= h && t < h + d) a = Math.max(a, v * (1 - (t - h) / d) ** 1.5); return a ? shake(t, a) : { sx: 0, sy: 0 }; };
const NIGHT = { on: () => 0, tree: 0, m2: 'dark', blend: .28 };
const vil = (C, o = {}) => B.village(o.m || 'night', C, { t: T, ...NIGHT, ...o });

// =================================================== SHOTS
const SHOTS = [];
const shot = (a, b, fn) => SHOTS.push({ a, b, fn });

// 1 — one candle, one iron cone
ev(.35, 'creak', .7); ev(1, 'clank', 1.2);
shot(0, 2, (t, l) => {
  const lit = t < 1 ? 1 : 0, cy = lerp(-760, -8, ei(seg(t, .15, 1))) + (t > 1 ? -Math.exp(-(t - 1) * 9) * Math.abs(Math.sin((t - 1) * 24)) * 26 : 0);
  F.grad(lit ? [[0, '#1c1440'], [.6, '#5a2c48'], [1, '#2a1638']] : [[0, '#05040f'], [1, '#0c0a24']]);
  if (lit) { const q = c.createRadialGradient(960, 560, 20, 960, 560, 760); q.addColorStop(0, 'rgba(255,170,70,.85)'); q.addColorStop(.4, 'rgba(230,100,60,.35)'); q.addColorStop(1, 'rgba(60,20,60,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H); }
  light(lit ? 'warm' : 'dark', () => cam({ x: 960, y: 540, z: 1.12 + l * .05, ...quake(t, [[1, 26, .4]]) }, () => {
    both(g => { const wx = col('#f2e4cc', ST.light); cel(g, tube([[960, 1200], [960, 700]], [92, 88], { cap1: 0 }), wx, { k: 30 }); cel(g, spline([[868, 700], [960, 684], [1052, 700], [1050, 760], [1030, 840], [1012, 770], [980, 800], [960, 900], [936, 780], [900, 820], [884, 760]]), wx, { k: 14 }); line(g, curve([960, 700], [962, 660], [956, 640]), '#1a1020', 3); });
    if (lit) B.flame(958, 650, 3.1 * (1 - .35 * seg(t, .7, 1)), T2);
    both(g => { const ir = col('#5a5674', ST.light), y = cy; cel(g, tube([[960, y - 900], [960, y + 210]], [22, 22]), ir, { k: 9 }); cel(g, poly([[930, y + 200], [990, y + 200], [1040, y + 330], [1160, y + 640], [760, y + 640], [880, y + 330]]), ir, { k: 44, h: 14 }); cel(g, tube([[740, y + 650], [1180, y + 650]], [26, 26]), ir, { k: 12, h: 6 }); if (!lit) { g.strokeStyle = al('#5df0ff', (g === e ? .8 : 1) * seg(t, 1.1, 1.5)); g.lineWidth = 9; g.lineJoin = 'round'; g.stroke(poly([[860, y + 520], [910, y + 580], [945, y + 500], [980, y + 590], [1015, y + 500], [1060, y + 570]], false)); } });
  }));
  if (t > 1) { F.shock(960, 690, t - 1, .9, '#8fd8ff', .3); for (let i = 0; i < 5; i++) { c.strokeStyle = `rgba(170,180,230,${.3 * (1 - seg(t, 1.6, 2))})`; c.lineWidth = 9; const y = 720 - (t - 1) * 420, x = 740 + i * 110; c.stroke(curve([x, 720], [x + Math.sin(t * 5 + i) * 30, lerp(720, y, .5)], [x + Math.sin(t * 5 + i + 1) * 60, y])); } }
  flashes(t, [1], .35);
});
// 2 — the village goes dark
const WAVE = h => { const d = Math.abs(h.x) + (h.z < 1 ? 260 : 0); return 4 + Math.min(3, Math.floor((1900 - d) / 420)); };
[4, 5, 6, 7].forEach((q, i) => ev(q, 'lightsout', .7 + i * .12, i % 2 ? .5 : -.5)); ev(8, 'treeout', 1);
shot(2, 9, (t, l) => {
  const off = Object.fromEntries(B.HOUSES.map(h => [h.id, WAVE(h) + hash(h.id, 4) * .12])), C = { x: lerp(-60, 0, ss(l / 7)), y: -330 - 40 * ss(l / 7), z: 1 + .16 * ss(l / 7) };
  const on = id => { const d = t - off[id]; return d < 0 ? 1 : d < .22 ? (Math.floor(d * 24) % 2 ? .15 : .7) : 0; }, tr = t < 8 ? 1 : t < 8.25 ? (Math.floor(t * 24) % 2 ? .1 : .7) : 0;
  vil(C, { on, tree: tr, blend: .6 * ss(seg(t, 4, 8.4)), ...quake(t, [[8, 10]]) }); B.snow(t, { wx: 50, x: C.x });
  if (t < 3.6) { c.globalAlpha = 1 - seg(t, 2, 2.35); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
});
// 3 — the lord of the longest night
ev(9.2, 'wind', 1); ev(12.9, 'staff', .9);
shot(9, 14, (t, l) => {
  const k = ss(seg(l, 0, 3.2)), C = { x: 0, y: lerp(-520, -1235, k), z: 2.45 + .1 * l / 5 };
  vil(C, { nomoon: 1, blend: .5, nonear: 1, behind: () => { B.moon(960, lerp(-260, 420, k), 370, 1); const q = c.createRadialGradient(960, lerp(-260, 420, k), 330, 960, lerp(-260, 420, k), 900); q.addColorStop(0, 'rgba(120,150,255,.42)'); q.addColorStop(1, 'rgba(60,70,180,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H); },
    onTree: () => light('night', () => { const r = seg(t, 12.6, 12.9); const p = { ...K.lerpPose({ ...BASE, ...DP.stand }, { ...BASE, ...DP.stand, a1: [30, 96], st: 178, hd: -10 }, ss(r)), s: .8, dir: -1, x: 0, y: -B.TREE_TOP - 158, glow: seg(t, 11.5, 11.8), mouth: talk('d3', t), wy: .05, smoke: 0 }; dusk(p, { air: 1, sg: seg(t, 11.6, 12) }); }) });
  B.snow(t, { wx: 160, vy: 110, y: C.y });
});
// 4 — his eyes
ev(14.33, 'ignite', 1);
shot(14, 17, (t, l) => {
  F.grad([[0, '#0a0a2c'], [.6, '#1f2468'], [1, '#0c0a2a']]); const g0 = seg(t, 14.33, 14.42); if (g0) F.radial(1250, 420, t, '#4b6ad8', { r0: 620, n: 60, a: .35 });
  B.snow(t, { wx: 260, n: 60, a: .5 });
  light('night', () => cam({ x: 960, y: 540, z: 1 + .05 * l, ...quake(t, [[14.33, 12]]) }, () => dusk({ ...DP.stand, x: 1290, y: 1290, s: 4.5, dir: -1, glow: g0, hd: lerp(16, 0, eo(seg(t, 14.2, 14.5))), grin: seg(t, 15, 15.3), brow: 1 }, { air: 1, staff: 0 })));
  flashes(t, [14.33], .45); F.card(t, 14, 17.3, 'DUSKWICK', 'LORD OF NIGHT', '常夜の王', -1, '#5df0ff', '#2a1a62');
});
// 5 — boots, bells
[17.67, 18.33, 19, 19.67].forEach((q, i) => ev(q, 'boot', 1, i % 2 ? .2 : -.2));
shot(17, 20, (t, l) => {
  F.grad([[0, '#070818'], [.55, '#1a2150'], [.62, '#46508c'], [1, '#2a3068']]); const ph = (t - 17.67) / .667 * PI + PI / 2;
  const q = c.createRadialGradient(980, 420, 60, 980, 420, 900); q.addColorStop(0, 'rgba(255,170,80,.42)'); q.addColorStop(1, 'rgba(255,120,60,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(200,210,255,${.10 + hash(i, 2) * .12})`; const X = ((hash(i, 1) * 2600 - l * 300) % 2600 + 2600) % 2600 - 300; c.beginPath(); c.ellipse(X, 800 + hash(i, 3) * 260, 90 + hash(i, 4) * 200, 7 + hash(i, 5) * 9, 0, 0, TAU); c.fill(); }
  light('warm', () => cam({ x: 0, y: -28, z: 2.9, ...quake(t, [[17.67, 7, .2], [18.33, 7, .2], [19, 7, .2], [19.67, 7, .2]]) }, () => { shadow(0, 150, .5); santa({ ...walk(ph), x: -30, wx: -.5, wy: .4 }); for (const s of [17.67, 18.33, 19, 19.67]) F.puff(40 - (t - s) * 120, GY, t - s, .36, s * 3, { life: .55, up: 60 }); }));
  B.snow(t, { wx: 90, n: 120, big: 1.4 }); F.bars(1);
});
// 6 — a small light walks in
[20.33, 21, 21.67].forEach(q => ev(q, 'boot', .7)); ev(23, 'sackdrop', 1.2);
shot(20, 24, (t, l) => {
  const C = { x: -260 + l * 22, y: -250, z: 1.32 + l * .035 }, wk = seg(t, 20, 22.3), x = lerp(-720, -430, wk), a = 1 - seg(t, 22, 22.4), dr = ei(seg(t, 22.7, 23)), Q = quake(t, [[23, 22, .5]]);
  vil(C, { blend: .55, ...Q, onTree: () => light('dark', () => dusk({ ...DP.stand, s: .5, x: 0, y: -B.TREE_TOP - 98 }, { air: 1, smoke: 0 })) });
  light('ember', () => cam({ ...C, ...Q }, () => {
    shadow(x, 130, .5); const down = t > 23; const sx = down ? x - 150 : lerp(x - 90, x - 150, dr), sy = down ? GY + 8 : lerp(GY - 170, GY + 8, dr); both(g => F.sack(g, sx, sy, 1.25 * (down ? 1 + .1 * Math.exp(-(t - 23) * 10) : 1), { r: down ? 0 : lerp(-16, 0, dr) }));
    const w = walk((t - 20.33) / .667 * PI + PI / 2, a), up = seg(t, 22.4, 22.7) * (1 - seg(t, 22.8, 23)); santa({ ...w, x, a1: [-30 + up * 30, -60 + up * 60], a2: [46, 78], wx: -.7, wy: .2, brow: 1 }, { held2: h => { both(g => {}); L6 = h; } });
  })); const pl = [x, 0]; cam({ ...C, ...Q }, () => { const h = L6 || [0, 0], X = x + h[0] * SC, Y = GY - 190 * SC + h[1] * SC + 6; both(g => light('ember', () => F.lantern(g, X, Y + 26, .95, 1, t))); if (t > 23) F.puff(x - 150, GY, t - 23, 1.2, 3); });
  B.snow(t, { wx: 90, x: C.x });
}); let L6 = null;
// 7 — name card
ev(24.25, 'card', .8);
shot(24, 28, (t, l) => {
  F.grad([[0, '#1a1038'], [.5, '#5a2440'], [1, '#2a1230']]); F.radial(620, 460, t, '#ffb45a', { r0: 700, n: 50, a: .16 }); B.snow(t, { wx: 180, n: 80, a: .6 });
  light('warm', () => cam({ x: 960, y: 540, z: 1 + .04 * l }, () => santa({ ...SP.stand, x: 540, y: 1220, s: 4.3, mouth: talk('s1', t) * .8, wx: -.8, wy: .1, lid: t > 25.2 && t < 25.3 ? .05 : .75, hd: lerp(8, 0, seg(t, 24, 24.6)) }, { air: 1 })));
  F.card(t, 24.25, 28.3, 'SANTA CLAUS', 'UNDEFEATED SINCE 280 AD', '聖夜の守護者', 1, '#ffd34a', '#a81526');
});
// 8 — banter
shot(28, 31, (t, l) => {
  F.grad([[0, '#0a0a2c'], [.6, '#2a2474'], [1, '#0c0a2a']]); B.snow(t, { wx: -200, n: 70, a: .5 });
  light('night', () => cam({ x: 960, y: 540, z: 1.02 + .03 * l }, () => dusk({ ...DP.stand, x: 1130, y: 1230, s: 4.1, dir: -1, mouth: talk('d4', t), grin: .75, hd: 6 * Math.sin(l * 1.4), a2: [70, 128], open2: 1, brow: .6 }, { air: 1, staff: 0 })));
});
ev(32.67, 'fistclench', 1, -.4); ev(33.33, 'fistclench', 1.2, .4);
shot(31, 34, (t, l) => {
  F.grad([[0, '#2a0c24'], [.5, '#a02a34'], [1, '#3a0e28']]); if (t > 32.67) F.radial(960, 560, t, '#ffd34a', { r0: 560, n: 70, a: t > 33.33 ? .8 : .45 });
  const q = quake(t, [[32.67, 20], [33.33, 30]]); light('warm', () => cam({ x: 960, y: 540, z: 1 + .03 * l, ...q }, () => {
    santa({ ...SP.stand, x: 900, y: 1330, s: 4.3, mouth: talk('s2', t) * .8, brow: 1, lid: .7, grin: 1 }, { air: 1 });
    for (const [h, x, m] of [[32.67, 330, 1], [33.33, 1590, -1]]) if (t > h - .12) { const k = back(clamp((t - h + .12) / .2), 2.2); both(g => { g.save(); g.translate(lerp(x - m * 500, x, k), lerp(1500, 690, k)); g.scale(2.75 * m, 2.75); K.bigFist(g); g.restore(); }); if (t > h) { F.shock(x, 640, t - h, .8, '#ffe9a0'); F.sparks(x, 640, t - h, 16, h, '#ffd34a', 1.2); } }
  })); flashes(t, [32.67, 33.33], .5);
});
// 9 — title
[34, 34.67, 35, 35.33].forEach((q, i) => ev(q, 'slam', [1, .7, 1, .6][i]));
const diag = (d, colr) => { c.fillStyle = colr; c.beginPath(); c.moveTo(0, 0); c.lineTo(1120 + d, 0); c.lineTo(800 + d, H); c.lineTo(0, H); c.fill(); };
shot(34, 38, (t, l) => {
  F.grad([[0, '#1a1458'], [.5, '#3a34a8'], [1, '#120c40']]); c.save(); c.beginPath(); c.moveTo(1120, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(800, H); c.clip(); F.radial(1500, 420, t, '#5df0ff', { r0: 420, n: 60, a: .22 });
  light('night', () => { c.save(); K.duskHead; c.restore(); }); if (t > 35) light('night', () => { const k = eo(seg(t, 35, 35.2)); both(g => { g.save(); g.translate(1460 + 300 * (1 - k), 460); g.scale(-2.5, 2.5); K.duskHead(g, { t: T2, grin: 1, mouth: .3, flame: .8 }); g.restore(); }); }); c.restore();
  c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(1120, 0); c.lineTo(800, H); c.lineTo(0, H); c.clip(); F.grad([[0, '#8a0e22'], [.5, '#e03040'], [1, '#6a0a20']]); F.radial(430, 420, t, '#ffd34a', { r0: 420, n: 60, a: .3 });
  light('warm', () => { const k = eo(seg(t, 34, 34.2)); both(g => { g.save(); g.translate(430 - 300 * (1 - k), 400); g.scale(2.5, 2.5); K.santaHead(g, { t: T2, brow: 1, lid: .7 }); g.restore(); }); }); c.restore();
  both(g => { g.strokeStyle = g === e ? 'rgba(255,220,140,.6)' : '#fff6d0'; g.lineWidth = 14; g.beginPath(); g.moveTo(1120, -10); g.lineTo(800, H + 10); g.stroke(); });
  const q = quake(t, [[34, 24], [34.67, 14], [35, 24], [35.33, 12]]); c.save(); c.translate(q.sx, q.sy); e.save(); e.translate(q.sx, q.sy);
  const pop = (h, s, x, y, size, A, S) => { if (t < h) return; const k = lerp(2.4, 1, eo(seg(t, h, h + .12))); both(g => F.txt(g, s, x, y, size * k, { fill: g === e ? al(A, .35) : A, stroke: g === e ? null : S, sw: g === e ? 0 : .16, sk: -.16 })); };
  pop(34, 'SANTA', 480, 880, 330, '#fff4e0', '#7a0a1c'); pop(35, 'DUSKWICK', 1390, 900, 250, '#c8f6ff', '#1a0f4a'); pop(34.67, 'VS', 958, 610, 250, '#ffd34a', '#120a24');
  if (t >= 35.33) { const k = eo(seg(t, 35.33, 35.5)); c.fillStyle = INK; c.fillRect(960 - 960 * k, 944, 1920 * k, 92); if (k > .9) { F.txt(c, 'THE LONGEST NIGHT', 830, 1014, 66, { fill: '#fff', sw: 0, ls: 14 }); F.txt(c, '聖夜決戦', 1360, 1012, 58, { font: 'Dela', fill: '#ffd34a', sw: 0 }); } }
  c.restore(); e.restore(); flashes(t, [34, 35], .8); flashes(t, [34.67], .4);
});
// 10 — the charge
for (let i = 0; i < 12; i++) ev(38 + i / 3, 'run', .8, i < 4 ? -.4 : i < 8 ? .4 : 0); ev(39.33, 'whoosh', 1, .5); ev(41.4, 'riser', .8);
const runS = (t, x, y, s, o = {}) => light(o.l || 'warm', () => santa({ ...run(t * 3 * PI), x, y: y - Math.abs(Math.sin(t * 3 * PI)) * 26 * s, s, mouth: o.m ?? .6, wx: -1.6, wy: 0, ...o.p }, { air: 1 }));
const flyD = (t, x, y, s, o = {}) => light(o.l || 'night', () => dusk({ ...DP.fly, rot: 30, x, y: y + Math.sin(t * 7) * 10 * s, s, dir: -1, wx: -1.7, wy: -.1, ...o.p }, { air: 1, ...o }));
shot(38, 42, (t, l) => {
  if (t < 39.33) { F.speedBg(t, '#5a1024', '#d04a3a', '#ffd09a', { dir: -1 }); cam({ x: 960, y: 540, z: 1, ...shake(t, 6) }, () => runS(t, lerp(620, 960, l / 1.33), 560, 2.3)); }
  else if (t < 40.67) { F.speedBg(t, '#0e0c3c', '#3a4ab8', '#9fe8ff', { dir: 1, seed: 40 }); cam({ x: 960, y: 540, z: 1, ...shake(t, 6) }, () => flyD(t, lerp(1300, 980, (t - 39.33) / 1.33), 600, 2.2)); }
  else { const k = seg(t, 40.67, 42), sl = 90 * (1 - k); F.speedBg(t, '#0e0c3c', '#3a4ab8', '#9fe8ff', { dir: 1, seed: 40 }); c.save(); e.save(); for (const g of [c, e]) { g.beginPath(); g.rect(0, 540, W, 540); } flyD(t, lerp(1560, 1180, k * k), 860, 1.75); c.restore(); e.restore(); c.save(); e.save(); for (const g of [c, e]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 540 - sl); g.lineTo(0, 540 + sl); g.clip(); } F.speedBg(t, '#5a1024', '#d04a3a', '#ffd09a', { dir: -1 }); runS(t, lerp(380, 740, k * k), 330, 1.55); c.restore(); e.restore(); c.strokeStyle = '#fff'; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 540 + sl); c.lineTo(W, 540 - sl); c.stroke(); }
  flashes(t, [39.33, 40.67], .5, .1);
});
// 11 — first contact
ev(42, 'bighit', 1.3); ev(42, 'clang', 1); ev(44.33, 'whoosh', 1); for (let i = 0; i < 6; i++) ev(42.67 + i / 3, 'grind', .5);
const cracks = (x, k, n = 9, s = 1) => { c.strokeStyle = 'rgba(24,18,70,.85)'; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = (i / n - .5) * 2.7, L = (160 + hash(i, 3) * 340) * k * s; c.lineWidth = 7 * s; c.beginPath(); c.moveTo(x, GY + 6); let X = x, Y = GY + 6; for (let j = 1; j < 5; j++) { X = x + Math.sin(a) * L * j / 4 + (hash(i, j) - .5) * 30; Y = GY + 6 + Math.cos(a) * L * .22 * j / 4 + (hash(i, j + 9) - .5) * 10; c.lineTo(X, Y); } c.stroke(); } };
shot(42, 45, (t, l) => {
  const k = imp(t, 42), C = { x: 0, y: -215, z: 1.75 - .25 * eo(seg(t, 42, 43)) }, Q = t > 44.33 ? { sx: 0, sy: 0 } : shake(t, 7 + 26 * Math.exp(-l * 4)), off = eo(seg(t, 44.33, 45));
  const fig = () => { santa({ ...K.lerpPose({ ...BASE, ...SP.punch }, { ...BASE, ...SP.guard }, off), x: -205 - off * 220 + Math.sin(t * 40) * 2 }); dusk({ ...K.lerpPose({ ...BASE, ...DP.block, a1: [84, 100], st: 160 }, { ...BASE, ...DP.ready }, off), x: 190 + off * 240, mouth: .3, grin: 1 }); };
  if (k) { cam(C, () => impactFrame(k, 960, 480, fig)); return; }
  vil(C, { ...Q, m: 'night' }); if (t < 44.33) F.radial(960, 470, t, '#eaf4ff', { r0: 560, n: 70, a: .55 });
  light('night', () => cam({ ...C, ...Q }, () => { cracks(0, eo(seg(t, 42.1, 42.6))); shadow(-200, 130); shadow(200, 110); fig(); if (t < 44.33) { F.hit(0, -260, (t * 3 % 1) * .24, .7, '#bff4ff', Math.floor(t * 3)); F.sparks(0, -260, t * 2 % .5, 18, Math.floor(t * 2), '#ffd34a', 1); F.shock(0, -240, l - .12, 1.4); F.shock(0, GY, l - .1, 1.6, '#eaf2ff', .16); } F.chunks(0, GY, l - .1, 26, 5); F.puff(-330, GY, l - .1, 1.1, 1); F.puff(330, GY, l - .1, 1.1, 2); }));
  B.snow(t, { wx: 40, n: 80 }); flashes(t, [42.17], .8);
});
// 12 — the melee (45-55)
const hS = (h, p, x, o = {}, wd = 'wind', xw = x - 60) => [[h - .24, sp(wd, xw)], [h - .085, sp(wd, xw - 14)], [h, sp(p, x, 0, o), eF], [h + .14, sp(p, x + 8, 0, o)]];
const TS = [[45, sp('guard', -425)], [45.7, sp('guard', -300)], [45.94, sp('duck', -235), eF], [46.16, sp('duck', -220)], [46.33, sp('jab', -130), eF], [46.48, sp('jab', -122)], [46.58, sp('wind', -120)], [46.67, sp('punch', -70), eF], [46.86, sp('punch', -60)], [47.3, sp('guard', -90)], [47.42, sp('duck', -100)], [47.62, sp('guard', -330, -90, { l1: [20, -40], l2: [50, -20] }), eF], [47.85, sp('guard', -350)], ...hS(48.33, 'kick', -120, {}, 'kickW', -230), [48.72, sp('guard', -190)], [48.92, sp('guard', -180)], [49, sp('hurt', -230), eF], [49.35, sp('hurt', -320)], [49.7, sp('guard', -230)],
  ...hS(50, 'punch', -150), [50.24, sp('block', -165)], [50.42, sp('block', -190)], ...hS(50.67, 'jab', -150, {}, 'guard', -170), [50.92, sp('block', -165)], [51.1, sp('block', -190)], ...hS(51.33, 'punch', -120), [51.62, sp('block', -160)], [51.85, sp('guard', -330), eF], [52.25, sp('wind', -360)], [52.58, sp('wind', -380, 0, { lean: -20, a1: [-96, -10] })], [52.67, sp('punch', -205, 0, { fs1: 1.8, mouth: 1 }), eF], [53.9, sp('punch', -165, 0, { fs1: 1.8, mouth: 1 })], [54, sp('punch', -60, 0, { fs1: 1.6 }), eF], [54.33, sp('guard', -30)], [54.6, sp('upW', 40)], [55, sp('upW', 60, 0, { lean: 52 })]];
const TD = [[45, dp('ready', 430)], [45.6, dp('swW', 390)], [45.9, dp('swW', 380)], [46, dp('sw', 300), eF], [46.2, dp('sw', 290, 0, { a1: [120, 140], st: 150 })], [46.33, dp('hurt', 250, 0, { lean: 20 }), eF], [46.58, dp('hurt', 250, 0, { lean: 16 })], [46.67, dp('hurt', 300), eF], [47, dp('hurt', 420)], [47.2, dp('ready', 420)], [47.42, dp('ovh', 300, -190)], [47.58, dp('ovh', 240, -210)], [47.67, dp('smash', 130), eF], [48.02, dp('smash', 130)], [48.25, dp('ready', 150)], [48.33, dp('hurt', 190, -30, { lean: -40, hd: -40 }), eF], [48.6, dp('hurt', 300, -50)], [48.82, dp('ready', 200)], [49, dp('kick', 60), eF], [49.2, dp('kick', 60)], [49.6, dp('ready', 150)], [49.9, dp('block', 150)], [50.12, dp('block', 172)], [50.25, dp('ready', 160)], [50.33, dp('claw', 90), eF], [50.48, dp('claw', 90)], [50.6, dp('block', 150)], [50.8, dp('block', 170)], [50.92, dp('ready', 150)], [51, dp('claw', 90), eF], [51.14, dp('claw', 90)], [51.33, dp('hurt', 170), eF], [51.6, dp('hurt', 210)], [51.85, dp('ready', 400), eF], [52.25, dp('swW', 420)], [52.58, dp('swW', 430)], [52.67, dp('sw', 330), eF], [53.9, dp('sw', 350)], [54, dp('hurt', 380), eF], [54.5, dp('hurt', 330, 0, { lean: -20 })], [55, dp('hurt', 300, 0, { lean: -10, a2: [70, 120] })]];
// [time, x, y, size, colour, kind]
const HITS = [[46.33, 30, -260, .75, '#ffd34a', 'hit'], [46.67, 120, -300, 1.15, '#ffd34a', 'hit'], [47.67, -190, GY, 1.3, '#eaf4ff', 'smash'], [48.33, 120, -300, 1.2, '#ffd34a', 'hit'], [49, -190, -170, 1.1, '#9fe8ff', 'hit'], [50, 40, -270, .8, '#ffd34a', 'clang'], [50.33, -80, -330, .8, '#9fe8ff', 'block'], [50.67, 40, -260, .8, '#ffd34a', 'clang'], [51, -80, -330, .8, '#9fe8ff', 'block'], [51.33, 70, -310, 1.2, '#ffd34a', 'hit'], [52.67, 30, -290, 1.7, '#ffffff', 'bighit'], [54, 180, -280, 1.2, '#ffd34a', 'hit']];
HITS.forEach(h => ev(h[0], h[5], Math.min(1.3, h[3]), h[1] / 600)); [45.92, 46.25, 47.55, 48.25, 52.6].forEach(q => ev(q, 'whoosh', .7)); for (let i = 0; i < 4; i++) ev(52.95 + i / 4, 'grind', .7);
shot(45, 55, (t, l) => {
  const S = track(T2, TS), Kd = track(T2, TD), mid = (S.x + Kd.x) / 2;
  const cu = t >= 50 && t < 51.85, zc = (x, z, d = 395) => ({ x, y: 96 - d / z, z }), C = t < 47 ? zc(mid * .8, 1.42) : t < 48.25 ? zc(mid * .7, 1.3) : t < 50 ? zc(mid, 1.62) : cu ? zc(mid, 1.95 + .1 * seg(t, 50, 51.8), 560) : t < 52.67 ? zc(0, 1.3) : t < 54 ? zc(60, 1.5 + .3 * seg(t, 52.67, 54)) : zc(lerp(120, 90, seg(t, 54, 55)), 1.55 + .5 * ss(seg(t, 54.2, 55)));
  const Q = quake(t, HITS.map(h => [h[0], h[3] * 20, .3])), fig = () => { dusk(Kd); santa(S); }, k = imp(t, 52.67) || (t >= 48.33 && t < 48.375 ? 1 : 0) || (t >= 46.67 && t < 46.71 ? 2 : 0);
  if (k) { cam(C, () => impactFrame(k, 960, 470, fig)); return; }
  const big = HITS.find(h => h[3] >= 1.1 && h[5] !== 'smash' && t >= h[0] && t < h[0] + .25);
  if (big && t < 52.67) { F.grad(big[4] === '#9fe8ff' ? [[0, '#141060'], [.5, '#4a62e0'], [1, '#141060']] : [[0, '#7a1420'], [.5, '#f0703a'], [1, '#7a1420']]); F.radial(960, 480, t, '#fff4d0', { r0: 460, n: 90, a: .9 }); } else { vil(C, Q); if (t >= 52.67 && t < 54) F.radial(960, 440, t, '#ffffff', { r0: 480, n: 90, a: .6 }); }
  light('night', () => cam({ ...C, ...Q }, () => {
    if (!big) { shadow(S.x, 130); shadow(Kd.x, 110); } if (t > 47.67 && !big) cracks(-190, eo(seg(t, 47.67, 47.9)), 8, .9); if (t > 52.67) cracks(30, eo(seg(t, 52.7, 53.2)), 11, 1.3);
    if (t > 45.92 && t < 46.12) F.smear(Kd.x - 20, -230, 450, 330, 190, 150, '#9fe8ff', 1 - seg(t, 46, 46.12), .55); if (t > 47.58 && t < 47.8) F.smear(Kd.x - 10, -160, 470, 290, 150, 160, '#9fe8ff', 1 - seg(t, 47.67, 47.8)); if (t > 48.25 && t < 48.45) F.smear(S.x, -190, 330, 80, -30, 120, '#ffe0a0', 1 - seg(t, 48.33, 48.45)); if (t > 48.92 && t < 49.1) F.smear(Kd.x, -190, 330, 100, 200, 110, '#9fe8ff', 1 - seg(t, 49, 49.1));
    if (t > 54.6) F.aura(S.x, GY + 40, .9, t, '#ff8a2a', '#ffe27a', { a: .6 * seg(t, 54.6, 55), h: 420 }); fig(); for (const [h, x, y, s, q, kd] of HITS) { if (kd === 'smash') { F.chunks(x, y, t - h, 24, 9); F.puff(x - 120, y, t - h, 1.2, 4); F.puff(x + 100, y, t - h, 1.1, 5); F.shock(x, y, t - h, 1.2, '#eaf4ff', .16); } else { F.hit(x, y, t - h, s, q, Math.round(h * 3)); if (s > 1) F.shock(x, y, t - h, s * .7, q); } }
    if (t > 52.67 && t < 54) { F.sparks(20, -290, (t * 3 % 1) * .5, 22, Math.floor(t * 3), '#ffd34a', 1.1); F.chunks(0, GY, (t - 52.67) % .66, 14, Math.floor(t * 1.5), { v: 700, life: .66 }); F.puff(-420, GY, t - 52.7, 1.3, 7); F.puff(470, GY, t - 52.7, 1.3, 8); }
  })); if (!big) B.snow(t, { wx: 60, n: 70, x: C.x }); flashes(t, HITS.filter(h => h[3] > 1).map(h => h[0]), .35, .1); flashes(t, [52.83], .9);
});
// 13 — uppercut
ev(55, 'bighit', 1.4); ev(55.2, 'launch', 1); ev(56, 'shout', .5);
shot(55, 58, (t, l) => {
  const up = eo(seg(t, 55.17, 57.6)), C = { x: 90, y: -260 - 1500 * up * seg(t, 55.17, 55.6), z: 1.45 - .3 * seg(t, 55.2, 56) }, k = imp(t, 55), S = { ...SP.upper, x: 100, y: -40 - eo(seg(t, 55, 55.6)) * 150 }, Dk = { ...DP.fall, x: 210 + up * 60, y: lerp(-200, C.y - 20 - 40 * Math.sin(l * 2), ss(seg(t, 55.17, 55.6))), rot: -74 - (t - 55) * 330 };
  const fig = () => { santa(S); dusk(k ? { ...DP.hurt, x: 220, y: -90, hd: -46, lean: -40 } : Dk, k ? {} : { air: 1 }); }; if (k) { cam({ x: 120, y: -300, z: 1.5 }, () => impactFrame(k, 1050, 330, fig, '#ffe27a', '#5a0a1c')); return; }
  vil(C, { ...quake(t, [[55.17, 30, .6]]) }); F.speedBg; for (let i = 0; i < 40; i++) { const x = hash(i, 1) * W, Y = ((hash(i, 2) * 2400 + t * 5200 * (.5 + hash(i, 3))) % 2400) - 700, hh = 300 + hash(i, 4) * 600, a = .3 * seg(t, 55.3, 55.8); both(g => { g.fillStyle = al('#cfe4ff', a * (g === e ? .3 : 1)); g.beginPath(); g.moveTo(x, Y); g.lineTo(x + 3 + hash(i, 5) * 7, Y + hh / 2); g.lineTo(x, Y + hh); g.lineTo(x - 3, Y + hh / 2); g.fill(); }); }
  light('night', () => cam({ ...C, ...quake(t, [[55.17, 30, .6]]) }, () => { F.streak([[190, -250], [215, C.y * .6], [230, Dk.y + 160]], 70, '#ffb03a'); F.shock(170, -420, t - 55.17, 1.6, '#ffd34a', .5); F.chunks(100, GY, t - 55.17, 24, 11); F.puff(100, GY, t - 55.17, 1.5, 2); fig(); }));
  F.shout('CHIMNEY BREAKER!', 900, 960, 190, t - 55.33, '#ffd34a', '#a81526', { a: 1 - seg(t, 57.3, 57.6) }); flashes(t, [55.17], .9);
});
// 14 — above the clouds
const ZIP = [60, 60.33, 60.67, 61, 61.33, 61.67, 62, 62.33, 62.67, 63, 63.33, 63.67, 64], zp = i => { const a = i * 2.4, r = 250 + hash(i, 6) * 330; return [960 + Math.cos(a) * r * 1.0, 420 + Math.sin(a) * r * .75]; };
ev(58.67, 'burst', .8); ev(59.33, 'burst', 1); ZIP.forEach((q, i) => ev(q, 'zip', .8 + (i % 3 === 0 ? .3 : 0), (zp(i)[0] - 960) / 700)); ev(64, 'bighit', 1.1); for (let i = 0; i < 5; i++) ev(64.33 + i / 3, 'grind', .6);
const skyBg = (t, o = {}) => { B.sky('night', -60 + (o.dy || 0)); B.moon(1480, 210, 120); B.clouds('nightC', t * 260 + (o.x || 0), 620 + (o.dy || 0)); };
shot(58, 66, (t, l) => {
  if (t < 60) { skyBg(t, { dy: 40 * (1 - l / 2) }); light('night', () => { const a = seg(t, 58.6, 59.5), b = seg(t, 59.3, 60); if (a > 0) dusk({ ...DP.ready, x: 1330, y: lerp(1300, 430, back(a, 1.2)), s: 1.15, rot: -360 * (1 - eo(a)), wx: -1, wy: .5, l1: [-10, -50], l2: [30, -30] }, { air: 1 }); if (b > 0) santa({ ...SP.guard, x: 560, y: lerp(1400, 470, back(b, 1.2)), s: 1.15, l1: [-10, -60], l2: [50, -30], wy: .6 }, { air: 1 }); }); F.puff(1330, 820, t - 58.67, 1.7, 3, { n: 12 }); F.puff(560, 840, t - 59.33, 1.9, 4, { n: 12 }); return; }
  if (t < 64) { // two lights trading blows
    skyBg(t * 1.6); let i = ZIP.findIndex((q, j) => t >= q && t < (ZIP[j + 1] ?? 99)); const u = seg(t, ZIP[i], ZIP[i + 1]), p0 = zp(i), p1 = zp(i + 1), Q = quake(t, ZIP.map((q, j) => [q, j % 3 ? 10 : 20, .22]));
    cam({ x: 960, y: 540, z: 1.02, ...Q }, () => {
      const path = s => { const P = []; for (let j = 0; j <= 14; j++) { const v = clamp(u * 1.15 - .5 + j / 28 + .0), w = clamp(v), a = Math.sin(w * PI) * s * 210; const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy); P.push([lerp(p0[0], p1[0], w) - dy / L * a, lerp(p0[1], p1[1], w) + dx / L * a]); } return P; };
      if (u > .3) { F.streak(path(1), 26, '#ffb03a'); F.streak(path(-1), 26, '#5df0ff'); }
      for (let j = Math.max(0, i - 1); j <= i; j++) { F.hit(zp(j)[0], zp(j)[1], t - ZIP[j], j % 3 ? .9 : 1.35, j % 2 ? '#9fe8ff' : '#ffd34a', j); F.shock(...zp(j), t - ZIP[j], j % 3 ? .5 : .9, '#dff4ff'); }
      if (u < .42) { const A = [['punch', 'block'], ['block', 'claw'], ['kick', 'hurt'], ['jab', 'block'], ['hurt', 'kick'], ['upper', 'hurt']][i % 6], s = 1.12; light('night', () => { const m = i % 2 ? -1 : 1; dusk({ ...DP[A[1]], x: p0[0] + 190 * m, y: p0[1] + 110, s, dir: -m, wy: .3 }, { air: 1, smoke: 0 }); santa({ ...SP[A[0]], x: p0[0] - 190 * m, y: p0[1] + 120, s, dir: m, wy: .3 }, { air: 1 }); F.hit(p0[0], p0[1] - 40, t - ZIP[i], .8, '#fff', i + 9); }); }
    }); flashes(t, ZIP.filter((q, j) => j % 3 === 0), .3, .08); return; }
  const k = imp(t, 64), g0 = seg(t, 64, 66), fig = () => { dusk({ ...DP.claw, x: 1520 - g0 * 30, y: 930, s: 2.35, fs2: 1.5, a2: [84, 90], mouth: 1, wx: -1.6 }, { air: 1, staff: 0 }); santa({ ...SP.jab, x: 400 + g0 * 30, y: 930, s: 2.35, a2: [78, 88], fs2: 1.6, a1: [-60, 30], mouth: .9, wx: -1.6 }, { air: 1 }); };
  if (k) { impactFrame(k, 960, 520, fig); return; }
  F.speedBg(t, '#1a1258', '#6a5ae0', '#ffffff', { sp: 3000 }); F.radial(960, 540, t, '#ffffff', { r0: 420, n: 90, a: .8 }); light('night', () => cam({ x: 960, y: 540, z: 1.05 + .1 * g0, ...shake(t, 9) }, () => { fig(); F.hit(960, 640, (t * 3 % 1) * .24, 1.3, '#ffd34a', Math.floor(t * 3)); F.bolt(948, 560, 948 + Math.cos(t * 9) * 420, 560 + Math.sin(t * 7) * 330, t, '#9fe8ff', 6, 1); F.bolt(948, 560, 948 - Math.cos(t * 8) * 440, 560 - Math.sin(t * 9) * 330, t, '#ffd34a', 6, 2); })); flashes(t, [64.17], .8);
});
// 15 — spikes and special delivery
const SPK = Array.from({ length: 12 }, (_, i) => ({ y: 130 + (i % 6) * 118 + (i > 5 ? 56 : 0), x: 1180 + (i > 5 ? 170 : 0) + hash(i, 1) * 80, t0: 66.5 + i * .055, go: 68 + (i % 6) * .11 + (i > 5 ? .66 : 0) }));
const BOX = SPK.map((s, i) => ({ h: 68.67 + Math.floor(i / 2) / 3 + (i % 2) * .08, x: 700 + (i % 4) * 130 + hash(i, 3) * 60, y: s.y + 20, c: i }));
ev(66.4, 'conjure', 1); ev(68, 'whoosh', 1, .4); ev(68.7, 'whoosh', 1, .4); BOX.filter((q, i) => i % 2 === 0).forEach((q, i) => ev(q.h, 'pop', .8 + i * .05, (q.x - 960) / 900)); ev(71, 'boom', 1);
shot(66, 72, (t, l) => {
  const Q = quake(t, [...BOX.map(q => [q.h, 11, .25]), [71, 36, .7]]); skyBg(t); cam({ x: 960, y: 540, z: 1.02 + l * .01, ...Q }, () => { light('night', () => {
    const cst = seg(t, 66.2, 66.5), th = seg(t, 67.9, 68.05), D1 = K.lerpPose(K.lerpPose({ ...BASE, ...DP.ready }, { ...BASE, ...DP.cast }, eo(cst)), { ...BASE, ...DP.sw, open2: 1 }, eF(th)); dusk({ ...D1, x: 1560, y: 520 + Math.sin(t * 3) * 14, s: 1.35, wy: .3 }, { air: 1, flame: cst });
    const th2 = t > 68.3 && t < 70.6, f = Math.floor((t - 68.3) * 6) % 2, S = th2 ? (f ? { ...SP.punch, open1: 1, fs1: 1.2 } : { ...SP.jab, open2: 1 }) : t < 68.3 ? { ...SP.guard, a1: [-50, -70] } : { ...SP.wind }; both(g => F.sack(g, 215, 760 + Math.sin(t * 3 + 1) * 14, 1.15, { r: -14 })); santa({ ...S, x: 330, y: 560 + Math.sin(t * 3 + 1) * 14, s: 1.35, mouth: th2 ? .9 : .1, l1: [-20, -50], l2: [40, -20], wy: .3 }, { air: 1 });
    SPK.forEach((s, i) => { const b = BOX[i], gk = back(seg(t, s.t0, s.t0 + .2), 2); if (gk <= 0 || t > b.h) return; const u = ei(seg(t, s.go, b.h)), x = lerp(s.x, b.x + 30, u) + (t < s.go ? Math.sin(t * 30 + i) * 3 : 0); both(g => { const L = 130 * gk, C = col('#4a34a0', 'night'); cel(g, poly([[x - L * 1.1, s.y], [x + L * .4, s.y - 34 * gk], [x + L, s.y - 12], [x + L * .7, s.y], [x + L, s.y + 14], [x + L * .4, s.y + 34 * gk]]), C, { k: 9 }); g.strokeStyle = al('#5df0ff', g === e ? .8 : 1); g.lineWidth = 5; g.stroke(poly([[x - L * .9, s.y], [x + L * .5, s.y]], false)); }); });
    BOX.forEach((b, i) => { const t0 = b.h - .42; if (t > t0 && t < b.h) { const u = seg(t, t0, b.h); both(g => F.gift(g, lerp(480, b.x, u), lerp(420, b.y, u) - Math.sin(u * PI) * 90, .85, u * 9 + i, b.c)); } });
  }); BOX.forEach((b, i) => F.boom(b.x, b.y, t - b.h, .85, ['#ff6a5a', '#5ad88a', '#5aa8ff', '#ffd34a', '#ff8ad8'][i % 5], i + 2)); });
  if (t > 71) { const a = t - 71; F.boom(1500, 480, a, 2.2, '#ffd34a', 5); F.confetti(1400, 480, a, 120, 8, 1.4); } F.shout('SPECIAL DELIVERY!', 880, 940, 170, t - 69, '#ffffff', '#1f7a46', { r: -.04, a: 1 - seg(t, 71, 71.2) }); flashes(t, [71], .8);
});
// 16 — candy cane vs snuffer
ev(72.33, 'shing', 1); const CL = [73.33, 73.67, 74, 74.67, 75, 75.33, 76]; CL.forEach((q, i) => { ev(q, 'clang', .8 + (i > 5 ? .4 : 0), i % 2 ? .3 : -.3); ev(q - .1, 'whoosh', .5); });
const cs = (h, a, x) => [[h - .2, { ...sp('wind', x - 40), st: a[0], a1: a[1] }], [h, { ...sp('punch', x), fs1: 1.1, st: a[2], a1: a[3] }, eF], [h + .1, { ...sp('punch', x + 4), fs1: 1.1, st: a[2], a1: a[3] }]], cd = (h, a, x) => [[h - .2, { ...dp('swW', x + 40), st: a[0], a1: a[1] }], [h, { ...dp('sw', x), st: a[2], a1: a[3] }, eF], [h + .1, { ...dp('sw', x - 4), st: a[2], a1: a[3] }]];
const HI = [220, [-120, -160], 118, [112, 118]], LO = [-60, [-60, -30], 62, [66, 58]], MD = [260, [-100, -80], 96, [92, 90]], SQ = [HI, LO, MD, LO, HI, MD, HI];
const TS2 = [[72.9, { ...sp('guard', -380), st: 150 }], ...CL.flatMap((h, i) => cs(h, SQ[i], [-300, -290, -270, -330, -310, -290, -270][i]))], TD2 = [[72.9, dp('ready', 400)], ...CL.flatMap((h, i) => cd(h, SQ[i], [310, 300, 320, 290, 300, 300, 290][i]))];
shot(72, 76, (t, l) => {
  if (t < 73) { F.grad([[0, '#5a0e24'], [.5, '#e0404a'], [1, '#5a0e24']]); F.radial(960, 540, t, '#fff0c0', { r0: 520, n: 70, a: .7 }); const k = eo(seg(t, 72, 72.33)); light('warm', () => cam({ x: 960, y: 540, z: 1 + l * .06, ...quake(t, [[72.33, 18]]) }, () => { both(g => F.cane(g, [lerp(200, 830, k), lerp(1300, 640, k)], 122, 3.1)); both(g => { g.save(); g.translate(lerp(100, 700, k), lerp(1500, 740, k)); g.scale(1.9, 1.9); K.bigFist(g); g.restore(); }); })); if (t > 72.33) { const a = t - 72.33, x = 1340, y = 230, s = 260 * Math.sin(clamp(a / .5) * PI); both(g => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i * PI / 4 + a, r = i % 2 ? s * .08 : s; g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } g.fill(); }); } flashes(t, [72, 72.33], .5); return; }
  const S = track(T2, TS2), Kd = track(T2, TD2), i = CL.findLastIndex(h => t >= h), C = t < 74.33 ? { x: 0, y: -168, z: 1.5 } : { x: 0, y: -160, z: 1.72 }, Q = quake(t, CL.map(h => [h, 15, .22]));
  vil(C, Q); light('night', () => cam({ ...C, ...Q }, () => { shadow(S.x, 130); shadow(Kd.x, 110); for (const h of CL) if (t > h - .09 && t < h + .12) { const a = 1 - seg(t, h, h + .12), j = CL.indexOf(h), up = SQ[j] === LO; F.smear(S.x + 30, -230, 400, up ? 100 : -110, up ? -5 : 0, 110, '#ffb0a0', a); F.smear(Kd.x - 30, -230, 420, up ? 80 : 290, up ? 185 : 180, 120, '#9fe8ff', a); } dusk(Kd); santa(S, { held1: h => both.h = h, ...{} , cane: 1 }); if (i >= 0) { const y = SQ[i] === HI ? -400 : SQ[i] === LO ? -120 : -270; F.hit(0, y, t - CL[i], 1, i % 2 ? '#ffb0a0' : '#dff8ff', i); F.shock(0, y, t - CL[i], .6, '#ffffff'); F.puff(S.x, GY, t - CL[i], .7, i); } })); B.snow(t, { wx: 60, n: 70 }); flashes(t, CL, .18, .07);
});
// 17 — the argument
for (let i = 0; i < 9; i++) ev(76.33 + i * .667, 'grind', .3);
shot(76, 82, (t, l) => {
  const Q = shake(t, 3.5), s = 3.0; F.grad([[0, '#141048'], [.5, '#4a3aa0'], [1, '#1a1040']]); F.radial(960, 470, t, '#cfe0ff', { r0: 620, n: 50, a: .22 }); B.snow(t, { wx: 40, n: 60, a: .6 }); const foc = t < 79 ? 1 : -1, px = lerp(0, foc * 90, ss(seg(t, foc > 0 ? 76 : 79, foc > 0 ? 76.6 : 79.5)));
  light('night', () => cam({ x: 960 + px, y: 540, z: 1.03 + .02 * l, ...Q }, () => {
    const Dk = dusk({ ...DP.block, x: 1500, y: 1070, s, lean: 14, a1: [66, 96], a2: [56, 90], st: 150, mouth: talk('d5', t), grin: .8, wx: -1, brow: 1 }, { air: 1 }); const Sn = santa({ ...SP.guard, x: 430, y: 1080, s, lean: 14, a1: [66, 96], a2: [54, 90], st: 142, mouth: talk('s3', t) * .8, brow: t > 79 ? .35 : 1, lid: .72 }, { air: 1, cane: 1 });
    const a = Sn.W(Sn.h1), b = Dk.W(Dk.h1), u = (b[0] - a[0]) / (Math.tan(38 * D) + Math.tan(30 * D)), X = a[0] + u * Math.tan(38 * D), Y = a[1] - u; F.hit(X, Y, (t * 1.5 % 1) * .25, .8, '#ffd34a', Math.floor(t * 1.5)); F.sparks(X, Y, t * 2 % .5, 18, Math.floor(t * 2), '#ffd34a', .9);
  })); });
// 18 — the cane breaks
ev(82, 'ignite', 1.2); ev(83, 'snap', 1.2); ev(84, 'bighit', 1.4); ev(84.2, 'whoosh', 1.2);
shot(82, 85, (t, l) => {
  const pw = seg(t, 82, 82.4), k = imp(t, 84), C = { x: 0, y: -180, z: 1.42 + .12 * seg(t, 82, 83) }, Q = t < 83 ? shake(t, 4 + 5 * pw) : quake(t, [[83, 24], [84, 40, .6]]);
  const S = track(T2, [[82, sp('block', -190)], [83, sp('block', -230, 0, { lean: -14 })], [83.08, sp('hurt', -270), eF], [83.9, sp('hurt', -290, 0, { lean: -8, lid: .8, mouth: .2 })], [84, sp('hurt', -330, -30, { lean: -46 }), eF], [84.17, sp('hurt', -330, -30, { lean: -46 })], [84.75, sp('fall', -1500, -400, { rot: -110 }), q => q]]), Kd = track(T2, [[82, dp('block', 170)], [82.9, dp('block', 150, 0, { lean: 10 })], [83, dp('smash', 120, 0, { a1: [90, 80], st: 70 }), eF], [83.3, dp('smash', 120, 0, { a1: [90, 80], st: 70 })], [83.75, dp('swW', 60)], [83.92, dp('swW', 50)], [84, dp('sw', -20), eF], [84.6, dp('sw', -30, 0, { a1: [120, 140], st: 160 })], [85, dp('stand', -30)]]);
  const fig = () => { santa(S, t < 83 ? { cane: 1 } : {}); dusk(Kd, { flame: pw, sg: 1 }); }; if (k) { cam(C, () => impactFrame(k, 800, 470, fig, '#5df0ff', '#0a0630')); return; }
  vil(C, { ...Q, blend: .28 + .3 * pw }); light('night', () => cam({ ...C, ...Q }, () => { shadow(S.x, 130); shadow(Kd.x, 110); F.aura(Kd.x, GY, 1.05, t, '#3a1fa0', '#5a7af0', { a: pw * .6 }); if (t > 83.92 && t < 84.35) F.smear(Kd.x, -230, 480, 300, 170, 190, '#5df0ff', 1 - seg(t, 84.17, 84.35)); fig(); if (t >= 83) { F.hit(-40, -300, t - 83, 1.1, '#ffb0a0', 4); for (let i = 0; i < 9; i++) { const a = t - 83, v = 300 + hash(i, 1) * 700, q = -2.6 + hash(i, 2) * 2; if (a < 1) both(g => { g.save(); g.translate(-40 + Math.cos(q) * v * a, -300 + Math.sin(q) * v * a + 1100 * a * a); g.rotate(a * 12 + i); cel(g, poly([[-26, -14], [22, -14], [30, 12], [-20, 14]]), col(i % 2 ? '#d3222f' : '#fbf3f0', 'night'), { k: 6 }); g.restore(); }); } } F.hit(-280, -300, t - 84.17, 1.8, '#9fe8ff', 5); F.shock(-280, -300, t - 84.17, 1.2, '#5df0ff'); }));
  if (t < 84) for (let i = 0; i < 2; i++) if (pw) F.bolt(1100 + i * 90, 260, 1300 + Math.sin(t * 20 + i) * 400, 80 + i * 700, t, '#5df0ff', 5, i); flashes(t, [82, 83, 84.17], .6);
});
// 19 — crater
ev(85, 'fallwhistle', .8); ev(86, 'crater', 1.5); ev(87.33, 'lampout', 1);
shot(85, 88, (t, l) => {
  const C = { x: -60, y: -240, z: 1.1 + .25 * ss(seg(t, 86.3, 88)) }, Q = quake(t, [[86, 60, .9]]), lit = t < 87.33 ? (t > 86.9 ? .3 + .5 * (Math.floor(t * 12) % 2) : 1) : 0;
  vil(C, { ...Q, blend: .5 }); cam({ ...C, ...Q }, () => { light('dark', () => { if (t < 86) { const u = ei(seg(t, 85.2, 86)); F.streak([[-900, -900], [-420, -400], [lerp(-900, -60, u), lerp(-900, GY - 40, u)]].map((p, i) => i < 2 ? [lerp(-1100, p[0], u), lerp(-1100, p[1], u)] : p), 60, '#ff7a4a'); light('night', () => santa({ ...SP.fall, x: lerp(-900, -60, u), y: lerp(-900, GY - 60, u), rot: -40 - u * 200 }, { air: 1 })); } else { cracks(-60, eo(seg(t, 86, 86.3)), 15, 1.7); c.fillStyle = 'rgba(20,18,66,.8)'; c.beginPath(); c.ellipse(-60, GY + 20, 330 * eo(seg(t, 86, 86.2)), 52, 0, 0, TAU); c.fill(); light('night', () => { santa({ ...SP.kneel, x: -60, y: 24, lean: 52, hd: 22, a1: [30, 4], a2: [52, 14] }); }); F.chunks(-60, GY, t - 86, 46, 21, { v: 1300 }); for (let i = -2; i < 3; i++) F.puff(-60 + i * 170, GY, t - 86, 1.7 - Math.abs(i) * .2, i + 9, { life: 1.5 }); F.shock(-60, GY, t - 86, 2.2, '#eaf4ff', .18); } }); both(g => light('ember', () => { g.save(); g.translate(250, GY - 26); g.rotate(1.35); F.lantern(g, 0, -40, .9, lit, t); g.restore(); })); });
  B.snow(t, { wx: 60, n: 90 }); flashes(t, [86], 1, .25);
});
// 20 — the iron night
ev(88.2, 'conjure', 1); ev(91, 'ironhorn', 1); ev(95, 'domeslam', 1.6);
const dome = (g, x, y, s, k = 1, crack = 0) => { const ir = { f: '#3a3860', s: '#17152f', h: '#7a80b8', l: '#080616', rim: '#5df0ff' }; g.save(); g.translate(x, y); g.scale(s, s); cel(g, tube([[0, -1500], [0, -900], [0, -560]], [26, 26, 30]), ir, { k: 12 }); cel(g, spline([[-60, -580], [60, -580], [130, -500], [230, -330], [470, -90], [560, 0], [0, 26], [-560, 0], [-470, -90], [-230, -330], [-130, -500]], true, .42), ir, { k: 130, h: 26, in: g => { g.strokeStyle = '#17152f'; g.lineWidth = 8; for (const u of [-.7, -.36, 0, .36, .7]) g.stroke(curve([u * 110, -540], [u * 300, -320], [u * 860, 20])); for (const [y0, w] of [[-440, 170], [-280, 270], [-120, 440]]) g.stroke(curve([-w, y0], [0, y0 + 46], [w, y0])); if (crack) { g.strokeStyle = '#fff3c0'; } } }); cel(g, tube([[-580, 2], [-300, 26], [0, 34], [300, 26], [580, 2]], [20, 24, 26, 24, 20]), ir, { k: 12, h: 6 }); g.strokeStyle = al('#5df0ff', (g === e ? .9 : 1) * k); g.lineWidth = 9; g.lineJoin = 'round'; g.stroke(poly([[-300, -120], [-200, -40], [-120, -150], [0, -30], [120, -150], [200, -40], [300, -120]], false)); g.restore(); };
shot(88, 96, (t, l) => {
  if (t < 91) { const Q = shake(t, 3 + 6 * seg(t, 90, 91)); F.grad([[0, '#05041a'], [.6, '#241a70'], [1, '#0c0830']]); F.radial(960, 430, t, '#5df0ff', { r0: 480, n: 60, a: .3 * seg(t, 88.2, 89) }); light('night', () => cam({ x: 960, y: 540, z: 1 + .05 * l, ...Q }, () => { F.aura(960, 1150, 2.2, t, '#2a1590', '#4a58e0', { a: .7 }); dusk({ ...DP.cast, x: 960, y: 760, s: 2.05, mouth: talk('d6', t), a1: [168, 180], st: 180, wy: -.4 }, { air: 1, flame: 1, sg: 1 }); })); for (let i = 0; i < 3; i++) F.bolt(960 + (i - 1) * 60, 40, 200 + i * 760, 1000 - i * 200, t, '#5df0ff', 5, i); flashes(t, [88], .4); return; }
  const u = seg(t, 91, 95), y = lerp(-60, 838, u < .8 ? ss(u / .8) * .62 : .62 + .38 * ei((u - .8) / .2)); const C = { x: 0, y: -360, z: 1 }, Q = quake(t, [[95, 70, 1]]); if (t > 95.25) { F.grad([[0, '#010108'], [1, '#04040f']]); both(g => { g.strokeStyle = al('#5df0ff', (g === e ? .8 : 1) * (1 - seg(t, 95.25, 95.9))); g.lineWidth = 10 * (1 - seg(t, 95.25, 95.9)) + .5; g.beginPath(); g.moveTo(0, 850); g.lineTo(W, 850); g.stroke(); }); return; }
  vil(C, { ...Q, blend: .5 + .5 * u }); for (let i = 0; i < 4; i++) F.bolt(960, y - 900, 200 + i * 520, -40, t, '#5d7aff', 4, i); both(g => { g.save(); g.translate(Q.sx, Q.sy); dome(g, 960, y, 1.72, .5 + .5 * Math.sin(t * 9) ** 2); g.restore(); }); if (t > 95) for (let i = 0; i < 9; i++) F.puff(i * 240, 860, t - 95, 2, i, { life: 1.2, f: '#aab4e8' }); B.snow(t, { wx: -260 * u, vy: 130 - 260 * u, n: 130 }); F.bars(.7); flashes(t, [95], 1, .25);
});
// 21 — silence
shot(96, 102, (t, l) => {
  F.grad([[0, '#010107'], [.7, '#060718'], [1, '#0a0c24']]); const a = seg(t, 96.8, 98.5);
  light('dark', () => cam({ x: 960, y: 540, z: 1 + l * .02 }, () => { c.save(); c.globalAlpha = a; c.fillStyle = '#10142e'; c.beginPath(); c.ellipse(700, 860, 900, 70, 0, 0, TAU); c.fill(); santa({ ...SP.kneel, x: 640, y: 620, s: 1.7, wx: -.1, wy: .9, hd: 26 }, { air: 1 }); c.restore();
    const k = ss(seg(t, 97.2, 101)); c.save(); c.globalAlpha = .55 * a; dusk({ ...DP.stand, x: lerp(1720, 1330, k), y: 640, s: 1.75, mouth: talk('d7', t), wx: -.2, wy: .8, hd: 12, grin: .8 }, { air: 1, sg: .8, smoke: 0 }); c.restore(); })); F.bars(1);
});
ev(98, 'dstep', .5, .5); ev(99.3, 'dstep', .5, .4); ev(100.6, 'dstep', .5, .3);
// 22 — who lights them
ev(102.67, 'match', 1); [104.67, 105, 105.33, 105.67, 106, 106.33, 106.67, 107, 107.33, 107.67, 108, 108.33, 108.67, 109].forEach((q, i) => ev(q, 'candle', .5 + i * .03, Math.sin(i * 2.4) * .7));
function childWindow(t) { // a child behind frosted glass, lit by one candle
  const k = eo(seg(t, 102.67, 103.1)), fl = 1 + Math.sin(t * 11) * .03; F.grad([[0, '#05061a'], [1, '#0e1230']]);
  c.fillStyle = '#1a1430'; c.fillRect(520, 110, 880, 830); const q = c.createRadialGradient(960, 660, 30, 960, 640, 620); q.addColorStop(0, al('#ffb65a', .95 * k)); q.addColorStop(.5, al('#b0483a', .7 * k)); q.addColorStop(1, al('#2a1238', .9)); c.fillStyle = q; c.fillRect(550, 140, 820, 770);
  c.save(); c.beginPath(); c.rect(550, 140, 820, 770); c.clip(); light(k > .1 ? 'ember' : 'dark', () => { ST.L = [.1, .95]; const sk = col('#f3bf9a', ST.light), sw = col('#3a8f8a', ST.light), hr = col('#5a3426', ST.light), hat = col('#e8a83a', ST.light); const X = 960, Y = 470;
    cel(c, spline([[X - 220, 960], [X - 190, 760], [X - 90, 690], [X + 90, 690], [X + 190, 760], [X + 220, 960]]), sw, { k: 26 }); cel(c, spline([[X - 128, Y - 20], [X - 120, Y + 90], [X - 60, Y + 168], [X, Y + 186], [X + 60, Y + 168], [X + 120, Y + 90], [X + 128, Y - 20], [X, Y - 130]]), sk, { k: 20 });
    for (const m of [-1, 1]) { const ex = X + m * 54, op = t > 104 && t < 104.12 ? .1 : 1; c.fillStyle = '#fff6e6'; c.beginPath(); c.ellipse(ex, Y + 44, 23, 25 * op, 0, 0, TAU); c.fill(); c.fillStyle = '#4a2a1c'; c.beginPath(); c.ellipse(ex, Y + 50, 15, 19 * op, 0, 0, TAU); c.fill(); if (k > .3 && op > .5) { c.fillStyle = '#ffd98a'; c.beginPath(); c.ellipse(ex, Y + 58, 5, 8, 0, 0, TAU); c.fill(); } line(c, curve([ex - 27, Y + 34], [ex, Y + 18 * op + 16 * (1 - op)], [ex + 27, Y + 34]), '#3a1c18', 2.2); line(c, curve([ex - 22, Y - 6], [ex, Y - 14], [ex + 22, Y - 6]), hr.l, 1.8); c.fillStyle = 'rgba(230,90,70,.35)'; c.beginPath(); c.ellipse(X + m * 84, Y + 92, 24, 14, 0, 0, TAU); c.fill(); }
    line(c, curve([X - 8, Y + 86], [X + 2, Y + 92], [X + 10, Y + 86]), sk.l, 1); line(c, curve([X - 26, Y + 122], [X, Y + 132 + 8 * seg(t, 103.4, 103.8)], [X + 26, Y + 122]), sk.l, 1.6); cel(c, spline([[X - 142, Y - 4], [X - 140, Y - 100], [X - 70, Y - 170], [X + 70, Y - 170], [X + 140, Y - 100], [X + 142, Y - 4], [X, Y - 30]]), hat, { k: 24 }); cel(c, tube([[X - 146, Y - 6], [X, Y - 26], [X + 146, Y - 6]], [26, 28, 26]), col('#fff2dc', ST.light), { k: 12 }); cel(c, circ(X, Y - 188, 36), col('#fff2dc', ST.light), { k: 12 });
    cel(c, tube([[X, 930], [X, 800]], [24, 23], { cap1: 0 }), col('#fff0d8', ST.light), { k: 8 }); for (const m of [-1, 1]) cel(c, spline([[X + m * 70, 870], [X + m * 26, 850], [X + m * 8, 880], [X + m * 22, 920], [X + m * 80, 930]]), sk, { k: 10 }); }); c.restore(); if (k > 0) B.flame(960, 792, 1.25 * back(k, 2) * fl, t, k);
  c.fillStyle = '#3a2440'; c.fillRect(520, 110, 880, 34); c.fillRect(520, 906, 880, 40); c.fillRect(520, 110, 34, 830); c.fillRect(1366, 110, 34, 830); c.fillStyle = '#5a3a54'; c.fillRect(520, 110, 880, 8); c.fillStyle = '#c4cdf2'; c.beginPath(); c.moveTo(490, 960); c.quadraticCurveTo(520, 880, 700, 902); c.quadraticCurveTo(960, 880, 1200, 904); c.quadraticCurveTo(1400, 880, 1432, 960); c.fill(); for (const [x, y, a] of [[554, 144, 0], [1366, 144, 1], [554, 906, 3], [1366, 906, 2]]) { const f = c.createRadialGradient(x, y, 10, x, y, 230); f.addColorStop(0, 'rgba(210,225,255,.75)'); f.addColorStop(1, 'rgba(210,225,255,0)'); c.fillStyle = f; c.fillRect(554, 144, 812, 762); }
}
const crowd = (t, k, y0 = GY) => { for (let i = 0; i < 46; i++) { const x = (hash(i, 1) - .5) * 1900, d = hash(i, 2), y = y0 - 40 + d * 150, s = .62 + d * .4, on = k(i); const X = x + Math.sin(t * .8 + i) * 2; c.fillStyle = on > .1 ? '#2a1a3a' : '#0a0a1e'; c.beginPath(); c.ellipse(X, y - 28 * s, 17 * s, 34 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(X, y - 72 * s, 13 * s, 0, TAU); c.fill(); if (on > .1) B.flame(X + 15 * s, y - 50 * s, .36 * s, t + i, on); } };
shot(102, 110, (t, l) => {
  if (t < 104.67) { cam({ x: 960, y: 560, z: 1.12 + .05 * l }, () => childWindow(t)); B.snow(t, { wx: 20, n: 60, a: .5 }); return; }
  const n = u => (id, i) => { const d = hash(id * 7 + i, 3) * 3.2 + Math.abs(id % 7) * .1; return back(seg(t, u + d, u + d + .2), 2); }, k = ss(seg(t, 104.67, 110)), C = t < 107 ? { x: 420 - 90 * seg(t, 104.67, 107), y: -300, z: 1.45 } : { x: 0, y: -330 - 30 * k, z: 1.0 + .06 * seg(t, 107, 110) };
  vil(C, { m: 'dark', m2: 'night', blend: .16 + .2 * k, candle: n(104.5) }); const gl = c.createRadialGradient(960, 860, 60, 960, 860, 1100); gl.addColorStop(0, al('#ff9a3a', .34 * k)); gl.addColorStop(1, al('#ff7a2a', 0)); c.fillStyle = gl; c.fillRect(0, 0, W, H); if (t >= 107) cam(C, () => crowd(t, i => back(seg(t, 107 + hash(i, 8) * 2.2, 107.2 + hash(i, 8) * 2.2), 2))); B.snow(t, { wx: 20, n: 110, a: .7, x: C.x });
});
// 23 — the answer
ev(115.33, 'fistclench', 1);
shot(110, 116, (t, l) => {
  if (t >= 113.33 && t < 115) { F.grad([[0, '#0a0828'], [1, '#3a1c48']]); light('ember', () => cam({ x: 960, y: 540, z: 1.05 + .04 * (t - 113.33) }, () => dusk({ ...DP.stand, x: 1080, y: 1290, s: 4.4, dir: -1, grin: 0, mouth: .12, brow: -.5, lid: 1, hd: -4, wx: -.5 }, { air: 1, staff: 0 }))); embers(t, .5); return; }
  F.grad([[0, '#0c0820'], [.6, '#3c1a34'], [1, '#7a3a2a']]); const o = seg(t, 110.3, 110.6), st = ss(seg(t, 115, 115.6)); light('ember', () => cam({ x: 960, y: 540, z: 1.04 + .03 * l }, () => santa({ ...SP.stand, x: 760, y: lerp(1300, 1210, st), s: 4.4, hd: lerp(20, -2, ss(seg(t, 110.2, 111)) * .7 + .3 * st), lid: lerp(.05, .85, o), brow: lerp(.1, 1, seg(t, 111, 113)), mouth: talk('s4', t) * .75, wx: -.4 - st, wy: .5 - st * .4, glow: st * .6, a1: [6 + 10 * st, 20 + 70 * st] }, { air: 1 }))); embers(t, .4 + st);
});
function embers(t, k = 1, n = 60) { both(g => { for (let i = 0; i < n * clamp(k); i++) { const v = 90 + hash(i, 1) * 260, y = H + 60 - ((hash(i, 2) * 1200 + t * v) % 1220), x = hash(i, 3) * W + Math.sin(t * 1.6 + i) * 50, r = 2.5 + hash(i, 4) * 5; g.fillStyle = al(hash(i, 5) > .4 ? '#ffc04a' : '#ff8a3a', .9); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }); }
// 24 — HO. HO. HO.
ev(116, 'charge', 1); HO.forEach((q, i) => ev(q, 'power', .8 + i * .3)); 
shot(116, 122, (t, l) => {
  const n = HO.filter(h => t >= h).length, last = n ? t - HO[n - 1] : 9, C = { x: -60, y: -230, z: n === 0 ? 1.5 + .2 * l / 3 : [1.6, 2.1, 1.45][n - 1] + .06 * last }, Q = n ? shake(t, 5 + n * 3 + 40 * Math.exp(-last * 6)) : shake(t, 1 + l);
  if (n >= 1 && last < .1) { F.grad([[0, '#ffe9a0'], [1, '#ffb03a']]); F.radial(960, 540, t, '#fff', { r0: 300, n: 90 }); light('gold', () => cam({ ...C, ...Q }, () => withSil('#7a1420', () => santa({ ...SP.roar, x: -60 })))); return; }
  vil(C, { ...Q, m: 'dark', m2: 'night', blend: .3, candle: () => 1 }); dim(.12 * n, '#5a2010'); if (n) F.radial(960, 520, t, '#ffd98a', { r0: 520, n: 60 + n * 20, a: .25 + n * .15 });
  cam({ ...C, ...Q }, () => { if (!n) crowd(t, () => 1); else cracks(-60, .5 + n * .3, 13, 1.4);
    for (let i = 0; i < 26; i++) { const h = 116 + hash(i, 1) * 4.6, u = seg(t, h, h + .9); if (u > 0 && u < 1) { const a = hash(i, 2) * PI * 2, R = 1100, P = j => { const w = clamp(ei(u) + (j - 6) * .02), sw = (1 - w) * 1.3; return [-60 + Math.cos(a + sw) * R * (1 - w), -210 + Math.sin(a + sw) * R * .7 * (1 - w)]; }; F.streak(Array.from({ length: 7 }, (_, j) => P(j)), 16, '#ffc04a'); } }
    if (n) F.aura(-60, GY + 60, .8 + n * .25, t, '#ff9a1e', '#fff0a0', { a: .85 }); for (let i = 0; i < 12 * n; i++) { const x = -60 + (hash(i, 5) - .5) * 1100, u = (t * (.5 + hash(i, 6) * .7) + hash(i, 7)) % 1, y = GY - u * 520, r = 10 + hash(i, 8) * 20; cel(c, poly([[x - r, y], [x - r * .3, y - r], [x + r, y - r * .4], [x + r * .5, y + r * .8]]), { f: '#ffe0b0', s: '#b0603a', h: '#fff', l: '#5a2418', rim: '#fff' }, { k: r * .5, lw: .7 }); }
    const S = n ? { ...SP.roar, mouth: last < .55 ? 1 : .25, glow: 1, wx: -.25, wy: -1.6, lean: -4 + Math.sin(t * 30) } : { ...K.lerpPose({ ...BASE, ...SP.kneel }, { ...BASE, ...SP.stand, a1: [-20, 30], a2: [30, 60] }, ss(seg(t, 116, 117.5))), lid: .7, brow: 1, glow: seg(t, 117, 118.5), wx: -.6, wy: lerp(.6, -1, seg(t, 117, 119)) }; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); e.save(); e.setTransform(E.ES, 0, 0, E.ES, 0, 0); HO.forEach((h, i) => { if (t > h && t < h + .95) F.shout('HO!', [420, 1500, 960][i], [470, 500, 560][i], [380, 440, 760][i], t - h, '#fff3b0', '#c81e2a', { r: [-.12, .1, 0][i] }); }); c.restore(); e.restore(); light(n ? 'gold' : 'ember', () => santa({ ...S, x: -60 })); for (const h of HO) F.shock(-60, -200, t - h - .08, 1.6, '#ffe27a'); });
  embers(t, 1, 70); flashes(t, HO.map(h => h + .1), .7, .2);
});
// 25 — the golden rush
const GH = [122.67, 123.33, 124, 124.67, 125.33]; GH.forEach((q, i) => { ev(q, 'hit', 1.2, i % 2 ? .4 : -.4); ev(q - .15, 'whoosh', .8); }); ev(122, 'launch', 1); for (let i = 0; i < 24; i++) ev(126 + i / 6, 'flurry', .8, (i % 3 - 1) * .4); ev(130.33, 'charge', .6); ev(131, 'bighit', 1.6); ev(131.2, 'launch', 1);
const goldBg = (t, o = {}) => F.speedBg(t, '#a83a10', '#ffb830', '#fff6d0', { dir: -1, sp: 6500, ...o });
shot(122, 132, (t, l) => {
  if (t < 126) { const i = GH.findLastIndex(h => t >= h), j = Math.min(i + 1, GH.length - 1), h = GH[Math.max(0, i)], a = t - h, SQ2 = [['punch', 'hurt'], ['kick', 'hurt'], ['upper', 'hurt'], ['jab', 'hurt'], ['punch', 'hurt']];
    if (i >= 0 && a < 1 / 24 * 1.5) { impactFrame(1, 980, 480, () => { santa({ ...SP[SQ2[i][0]], x: 760, y: 700, s: 1.9 }, { air: 1 }); dusk({ ...DP.hurt, x: 1200, y: 640, s: 1.9 }, { air: 1 }); }, '#fff0b0', '#8a1420'); return; }
    goldBg(t, { dir: i % 2 ? 1 : -1 }); if (i >= 0) F.radial(980, 480, t, '#fff', { r0: 480, n: 70, a: .55 * (1 - seg(a, .2, .5)) }); const m = i % 2 ? -1 : 1, Q = quake(t, GH.map(q => [q, 34, .35]));
    cam({ x: 960, y: 540, z: 1.05, ...Q }, () => { if (i < 0) { const u = seg(t, 122, 122.67); F.streak([[-300, 560], [lerp(-300, 500, u), 560], [lerp(-200, 700, eo(u)), 560]], 260, '#ff9a2a'); light('gold', () => santa({ ...SP.fly, rot: 34, x: lerp(-200, 760, eo(u)), y: 640, s: 1.9, glow: 1, wx: -1.8 }, { air: 1 })); light('warm', () => dusk({ ...DP.block, x: 1380, y: 700, s: 1.8, grin: 0, brow: -.3, lid: 1 }, { air: 1, flame: .4 })); return; }
      const nx = j > i ? seg(t, GH[j] - .2, GH[j]) : 0, X = 960 - 215 * m, dX = 960 + 235 * m + m * eo(seg(a, 0, .5)) * 210; light('warm', () => dusk({ ...DP.hurt, x: dX, y: 690 - Math.sin(clamp(a * 2) * PI) * 60, s: 1.85, dir: -m, rot: -m * 0 - 14 }, { air: 1 })); if (nx < .3) { F.aura(X, 1140, 1.5, t, '#ff7a1e', '#fff0a0', { a: .6 }); light('gold', () => santa({ ...SP[SQ2[i][0]], x: X + eo(seg(a, 0, .3)) * 30 * m, y: 700, s: 1.9, dir: m, glow: 1 }, { air: 1 })); } else F.streak([[X, 520], [960, 300 + 500 * (i % 2)], [960 + 420 * m, 520]], 90, '#ffd34a'); F.hit(980 + 20 * m, 500, a, 1.9, '#fff0a0', i + 3); F.shock(980, 470, a, 1.1, '#fff'); }); return; }
  if (t < 130) { const u = t - 126, Q = shake(t, 13); goldBg(t); F.radial(1180, 480, t, '#fff', { r0: 360, n: 90, a: .7 }); const f = Math.floor(t * 12); cam({ x: 960, y: 540, z: 1.05 + .04 * u, ...Q }, () => { light('warm', () => dusk({ ...DP.hurt, hd: -30 + (f % 2) * 24, lean: -30 + (f % 3) * 8, x: 1390 + (f % 2) * 26, y: 760, s: 2.1, a2: [80 + (f % 3) * 20, 130] }, { air: 1, staff: 0 })); F.aura(520, 1080, 1.7, t, '#ff7a1e', '#fff0a0', { a: .65 }); light('gold', () => { santa({ ...SP.jab, x: 390, y: 800, s: 2.1, hd: -14, mouth: 1, glow: 1, a2: [84 + (f % 2) * 14, 92], a1: [-50 + (f % 2) * 70, 60], fs2: 1.2 }, { air: 1 });
      for (let i = 0; i < 9; i++) { const q = f * 9 + i, x = 850 + hash(q, 1) * 400, y = 330 + hash(q, 2) * 470, s = .7 + hash(q, 3) * .6; both(g => { g.save(); g.translate(x, y); g.rotate((hash(q, 4) - .5) * .8); g.globalAlpha = .96; cel(g, tube([[-300 * s, 16], [-160 * s, 6], [-60 * s, 0]], [6 * s, 34 * s, 52 * s]), col(RED, 'gold'), { k: 16 }); cel(g, tube([[-50 * s, -46 * s], [-50 * s, 46 * s]], [26 * s, 26 * s], { bump: .3, bf: 1.8, n: 14 }), col('#f3f1f4', 'gold'), { k: 9 }); cel(g, spline([[-34, -46], [30, -54], [72, -36], [82, 0], [70, 40], [24, 54], [-34, 44]].map(p => [p[0] * s, p[1] * s])), col('#38324a', 'gold'), { k: 14, h: 5 }); g.restore(); }); if (i < 3) F.hit(x + 90 * s, y, (hash(q, 6) * .12), .55, '#fff0a0', q); } }); });
    for (let i = 0; i < 9; i++) { const h = 126 + i * .44; if (t > h && t < h + .6) F.shout('HO!', 200 + hash(i, 1) * 1500, 170 + hash(i, 2) * 760, 130 + hash(i, 3) * 130, t - h, '#ffffff', '#c81e2a', { r: (hash(i, 4) - .5) * .5, a: 1 - seg(t, h + .4, h + .6) }); } return; }
  const k = imp(t, 131) ? 1 : 0, g1 = seg(t, 130, 131); if (t < 131) { F.grad([[0, '#7a1c10'], [.5, '#ff9a2a'], [1, '#7a1c10']]); F.radial(700, 520, t, '#fff0b0', { r0: 420 - 160 * g1, n: 90, a: .7 }); cam({ x: 960 - 160 * g1, y: 540, z: 1.05 + .3 * ss(g1), ...shake(t, 3 + 12 * g1) }, () => { light('warm', () => dusk({ ...DP.hurt, x: 1420, y: 760, s: 2, lean: -8, mouth: .2, hd: 10 }, { air: 1, staff: 0 })); F.aura(620, 1080, 1.8, t, '#ff7a1e', '#fff0a0', { a: .8 }); light('gold', () => santa({ ...SP.upW, x: 620, y: 860, s: 2, glow: 1 }, { air: 1 })); both(g => { g.fillStyle = al('#fff6d0', .9); g.beginPath(); g.arc(560, 900, 40 + 90 * g1 + Math.sin(t * 40) * 10, 0, TAU); g.fill(); }); }); return; }
  const fig = () => { santa({ ...SP.upper, x: 860, y: 760, s: 2, glow: 1 }, { air: 1 }); dusk({ ...DP.hurt, x: 1120, y: 560, s: 2, hd: -50, lean: -44 }, { air: 1, staff: 0 }); }; if (k) { impactFrame(k, 1040, 330, fig, '#fff3b0', '#8a1420'); return; }
  const a = t - 131.17; goldBg(t, { sp: 3000 }); F.radial(1040, 330, t, '#fff', { r0: 420, n: 90, a: .8 }); cam({ x: 960, y: 540, z: 1.05, ...quake(t, [[131.17, 50, .7]]) }, () => { F.streak([[1040, 520], [1130, 200], [1190, -300]], 130, '#ffd34a'); light('warm', () => dusk({ ...DP.fall, x: 1130 + a * 130, y: 360 - a * 850, s: 1.9, rot: -90 - a * 420 }, { air: 1, staff: 0 })); F.aura(860, 1080, 1.8, t, '#ff7a1e', '#fff0a0', { a: .7 }); light('gold', () => santa({ ...SP.upper, x: 860, y: 740 - a * 60, s: 2, glow: 1 }, { air: 1 })); F.shock(1040, 330, a, 2, '#fff'); F.hit(1040, 330, a, 2.4, '#fff0a0', 7); }); flashes(t, [131.17], .6, .3);
});
// 26 — eight reindeer of light
NAMES.forEach((_, i) => { ev(132 + i, 'deer', .9, i % 2 ? .5 : -.5); });
const domeBg = (t, w = 0) => { F.grad([[0, '#020210'], [.6, '#0c0e38'], [1, '#1a1650']]); c.strokeStyle = 'rgba(80,90,170,.35)'; c.lineWidth = 7; for (let i = -6; i <= 6; i++) c.stroke(curve([960 + i * 12, -60], [960 + i * 150, 330], [960 + i * 360, 1100])); for (const [y, q] of [[120, 60], [330, 110], [620, 170]]) c.stroke(curve([-40, y + q], [960, y], [1960, y + q])); if (w) { const q = c.createRadialGradient(960, 1000, 60, 960, 1000, 1300); q.addColorStop(0, al('#ffb43a', .75 * w)); q.addColorStop(1, al('#ff7a1e', 0)); c.fillStyle = q; c.fillRect(0, 0, W, H); } };
shot(132, 140, (t, l) => {
  const i = Math.floor(l), u = l - i, m = i % 2 ? -1 : 1; domeBg(t, .35 + .08 * l);
  if (i === 7 && u > .55) { flashes(t, [139.5], 0); }
  for (let j = 0; j < i; j++) { const a = j / 8 * TAU + t * 1.5, x = 960 + Math.cos(a) * 760, y = 430 + Math.sin(a) * 250, s = .42 + .16 * Math.sin(a), d = -Math.sign(Math.sin(a)) || 1; const P = Array.from({ length: 9 }, (_, q) => { const b = a - (8 - q) * .055; return [960 + Math.cos(b) * 760, 430 + Math.sin(b) * 250]; }); F.streak(P, 34 * s, '#ffb43a'); both(g => F.deer(g, x, y, s, t * 14 + j, { dir: d, a: .9 })); }
  const X = lerp(-520, 2440, u * u * .25 + u * .75), x = m > 0 ? X : W - X, DY = 380 + Math.sin(u * 5) * 40; F.streak(Array.from({ length: 9 }, (_, q) => [x - m * (8 - q) * 95, DY + 20]), 90, '#ffb43a'); both(g => F.deer(g, x, DY, 1.75, t * 15, { dir: m }));
  cam({ x: 960, y: 540, z: 1, ...shake(t, 2 + l) }, () => { F.aura(960, 1130, 1.25, t, '#ff8a1e', '#fff0a0', { a: .8 }); light('gold', () => santa({ ...SP.roar, a2: [150 + Math.sin(t * 6) * 3, 172], fs2: 1.4, a1: [-34, 30], x: 960, y: 770, s: 1.35, mouth: u < .7 ? .9 : .2, glow: 1, wx: -.4, wy: -1.4 }, { air: 1 })); });
  F.shout(NAMES[i] + '!', 960, 1035, 215, u - .02, '#fff3b0', '#c81e2a', { r: -.04 * m }); embers(t, 1, 60); flashes(t, [132 + i], .55, .12);
});
// 27 — night against morning
ev(140, 'beam', 1.2); ev(144, 'whoosh', 1); ev(146, 'riser', 1.2);
shot(140, 148, (t, l) => {
  const px = lerp(960, 760, ss(seg(t, 140, 144))) + lerp(0, 700, ei(seg(t, 145, 148))) + Math.sin(t * 13) * 12, Q = shake(t, 8 + 14 * seg(t, 146, 148));
  if (t >= 142 && t < 144) { F.grad([[0, '#050420'], [.5, '#2a2a9a'], [1, '#0a0630']]); F.radial(560, 520, t, '#9fe8ff', { r0: 520, n: 90, a: .5 }); light('night', () => cam({ x: 960, y: 540, z: 1.03 + .05 * (t - 142), ...shake(t, 8) }, () => dusk({ ...DP.claw, x: 1230, y: 1240, s: 4, a2: [100, 100], mouth: 1, grin: 1, lid: 1, wx: -1.8 }, { air: 1, staff: 0, flame: 1.2 }))); return; }
  if (t >= 144 && t < 146) { goldBg(t); F.radial(1360, 480, t, '#ffffff', { r0: 520, n: 90, a: .7 }); light('gold', () => cam({ x: 960, y: 540, z: 1.03 + .06 * (t - 144), ...shake(t, 8) }, () => santa({ ...SP.jab, lean: 10, hd: -4, x: 600, y: 1270, s: 4, a2: [92, 98], fs2: 1.5, a1: [-20, 40], mouth: Math.max(.35, talk('s7', t)), glow: 1, wx: -1.8, wy: -.2 }, { air: 1 }))); embers(t, 1, 50); return; }
  F.grad([[0, '#050418'], [.5, '#1a1a6a'], [1, '#0a0628']]); c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(px + 120, 0); c.lineTo(px - 120, H); c.lineTo(0, H); c.clip(); F.speedBg(t, '#8a2c0c', '#ffae2a', '#fff6d0', { dir: -1, sp: 6500 }); c.restore();
  cam({ x: 960, y: 540, z: 1, ...Q }, () => { const Y = 540, w = 1 + Math.sin(t * 31) * .06; both(g => { for (const [h, F1] of [[150, '#1a0f6a'], [104, '#3a5ae8'], [54, '#8df6ff'], [22, '#05031a']]) { g.fillStyle = g === e ? al(F1, .5) : F1; g.fillRect(px, Y - h * w, W + 200 - px, h * 2 * w); } for (const [h, F1] of [[210, '#ff7a1e'], [150, '#ffb02a'], [60, '#ffe27a']]) { g.fillStyle = g === e ? al(F1, .22) : F1; g.beginPath(); g.moveTo(-100, Y - h * .55); g.lineTo(px - 80, Y - h * w); g.quadraticCurveTo(px + 70, Y, px - 80, Y + h * w); g.lineTo(-100, Y + h * .55); g.fill(); } });
    for (let i = 0; i < 8; i++) both(g => F.deer(g, px - 560 - Math.floor(i / 2) * 230 + (i % 2) * 70, Y - 190 + (i % 2) * 330, .85, t * 16 + i * 1.3, { ga: .15 })); light('gold', () => santa({ ...SP.fly, rot: 46, x: px - 420, y: Y + 70, s: 1.6, glow: 1, wx: -1.8 }, { air: 1 })); light('night', () => dusk({ ...DP.claw, a1: [92, 92], st: 90, x: Math.max(px + 560, 1610), y: Y + 170, s: 1.35, mouth: 1, lid: 1, wx: -1.8 }, { air: 1, flame: 1, sg: 1 }));
    both(g => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = (i % 2 ? 110 : 230 + hash(i, Math.floor(t * 24)) * 170) * (1 + .5 * seg(t, 146, 148)); g.lineTo(px + Math.cos(a) * r * .7, Y + Math.sin(a) * r); } g.fill(); }); F.sparks(px, Y, t * 3 % .5, 26, Math.floor(t * 6), '#ffd34a', 1.7); for (let i = 0; i < 3; i++) F.bolt(px, Y, px + Math.cos(i * 2.1 + t * 5) * 520, Y + Math.sin(i * 2.1 + t * 5) * 460, t, i % 2 ? '#5df0ff' : '#ffd34a', 5, i); }); flashes(t, [140, 146], .6); POST.flash = Math.max(POST.flash, .6 * ei(seg(t, 147, 148)));
});
// 28 — one bar of nothing, then everything
ev(149, 'finale', 1.8);
shot(148, 152, (t, l) => {
  if (t < 149) { const fig = () => { santa({ ...SP.punch, x: 690, y: 740, s: 2.1, fs1: 1.5 }, { air: 1 }); dusk({ ...DP.hurt, x: 1190, y: 700, s: 2.1, lean: -34 }, { air: 1, staff: 0 }); }; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); POST.bloom = 0; POST.vig = 0; cam({ x: 1000, y: 460, z: 1.02 + .05 * l }, () => { c.fillStyle = '#d3222f'; c.beginPath(); c.arc(1010, 440, 330 + 16 * l, 0, TAU); c.fill(); const p = new Path2D(); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .3; let x = 1010, y = 440; p.moveTo(x, y); for (let j = 1; j < 7; j++) { x += Math.cos(a + (hash(i, j) - .5) * 1.1) * 170; y += Math.sin(a + (hash(i, j) - .5) * 1.1) * 170; p.lineTo(x, y); } } c.strokeStyle = '#0a0616'; c.lineWidth = 5; c.stroke(p); withSil('#0a0616', fig); }); return; }
  const a = t - 149, k = eo(seg(a, 0, 2.6)); F.grad([[0, '#ff9a2a'], [.5, '#ffe27a'], [1, '#ff7a3a']]); F.radial(960, 540, t, '#ffffff', { r0: 200 + 500 * k, n: 110, a: .9, w: 1.6 }); for (let i = 0; i < 4; i++) { const u = seg(a, i * .28, i * .28 + 1.5); if (u > 0 && u < 1) F.ring(960, 540, 1500 * eo(u), 90 * (1 - u), i % 2 ? '#fff' : '#ffcf5a', 1 - u); } both(g => { const r = 900 * eo(seg(a, 0, 1.4)); const q = g.createRadialGradient(960, 540, 0, 960, 540, Math.max(1, r)); q.addColorStop(0, '#fff'); q.addColorStop(.75, 'rgba(255,250,220,.95)'); q.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); });
  if (a > .25) { const u = seg(a, .25, 2.6), sc = 1.6 - .5 * u; withSil(mix('#7a2a1a', '#fff6dc', ei(u)), () => dusk({ ...DP.hurt, lean: -30 - 30 * u, hd: -40, a1: [-100, -120], a2: [120, 150], x: 1130 + 330 * u, y: 600 - 110 * u, s: sc, rot: -20 * u, wx: 2.2, wy: -.3 }, { air: 1, staff: 0 })); withSil(mix('#8a1c1c', '#fff6dc', ei(u)), () => santa({ ...SP.jab, x: 560, y: 720, s: 1.6, wx: -2 }, { air: 1 })); for (let i = 0; i < 60; i++) { const w = (hash(i, 1) + a * .9) % 1; c.fillStyle = al('#a8401e', (1 - w) * (1 - u)); c.beginPath(); c.arc(1130 + 330 * u + w * 760 + (hash(i, 2) - .5) * 160, 480 - 110 * u + (hash(i, 3) - .5) * 520 * (1 + w), 4 + 13 * hash(i, 4) * (1 - w), 0, TAU); c.fill(); } }
  POST.flash = Math.max(1 - a * 2.6, seg(t, 151.3, 152)); for (let i = 0; i < 60; i++) { const q = hash(i, 1) * TAU, r = (200 + hash(i, 2) * 500) + a * (500 + hash(i, 3) * 900); F.sparks(960 + Math.cos(q) * r, 540 + Math.sin(q) * r * .7, .05, 1, i, '#ff7a3a', .8); }
});
// 29 — the dome breaks
[152.67, 153.33, 153.67].forEach((q, i) => ev(q, 'crack', .7 + i * .2)); ev(154, 'shatter', 1.6); ev(157.33, 'thud', 1);
const SH = Array.from({ length: 70 }, (_, i) => ({ x: (hash(i, 1) - .5) * 1700, y: -hash(i, 2) * 900, r: 40 + hash(i, 3) * 130, v: hash(i, 4), q: (hash(i, 5) - .5) * 5 }));
shot(152, 158, (t, l) => {
  const C = { x: 0, y: -360, z: 1 }, a = t - 154, Q = quake(t, [[152.67, 12], [153.33, 18], [153.67, 24], [154, 60, 1]]), dn = ss(seg(t, 154, 156)); POST.vig = .35 - .2 * dn; vil(C, { ...Q, m: 'dark', m2: 'dawn', blend: dn, candle: a < 0 ? () => 1 : null, on: () => 0 });
  if (a < 0) { both(g => { g.save(); g.translate(Q.sx, Q.sy); dome(g, 960, 838, 1.72, .3); const n = t < 152.67 ? 0 : t < 153.33 ? 5 : t < 153.67 ? 10 : 17; g.lineJoin = 'round'; for (let i = 0; i < n; i++) { let x = 960 + (hash(i, 1) - .5) * 500, y = 220 + hash(i, 2) * 400, q = hash(i, 3) * TAU; const p = new Path2D(); p.moveTo(x, y); for (let j = 0; j < 6; j++) { q += (hash(i, j + 5) - .5) * 1.5; x += Math.cos(q) * 85; y += Math.sin(q) * 70; p.lineTo(x, y); } g.strokeStyle = '#ffb43a'; g.lineWidth = 22; g.stroke(p); g.strokeStyle = '#fffbe0'; g.lineWidth = 10; g.stroke(p); } g.restore(); if (n > 5) for (let i = 0; i < 9; i++) { const q = -PI + i / 8 * PI, w = .05; g.fillStyle = al('#ffe9a0', .3); g.beginPath(); g.moveTo(960, 560); g.lineTo(960 + Math.cos(q - w) * 1500, 560 + Math.sin(q - w) * 1500); g.lineTo(960 + Math.cos(q + w) * 1500, 560 + Math.sin(q + w) * 1500); g.fill(); } }); F.bars(.7); }
  else { for (let i = 0; i < 12; i++) { const q = -PI * .95 + i / 11 * PI * .9 + Math.sin(t * .3) * .05; c.fillStyle = al('#fff0b8', .16 * dn); c.beginPath(); c.moveTo(960, 800); c.lineTo(960 + Math.cos(q - .04) * 1700, 800 + Math.sin(q - .04) * 1700); c.lineTo(960 + Math.cos(q + .04) * 1700, 800 + Math.sin(q + .04) * 1700); c.fill(); }
    for (const s of SH) { const x = 960 + s.x * (1 + eo(clamp(a / 1.5)) * 1.1), y = 838 + s.y - a * 520 * s.v + 620 * a * a * (.6 + s.v * .6); if (y > 1300) continue; c.save(); c.translate(x, y); c.rotate(s.q * a); const C2 = { f: mix('#3a3860', '#c98a7a', dn * .6), s: mix('#17152f', '#6a3a5a', dn * .6), h: '#ffd98a', l: '#120a24', rim: '#ffe9a0' }; cel(c, poly([[-s.r, -s.r * .3], [-s.r * .1, -s.r * .8], [s.r * .9, -s.r * .4], [s.r * .6, s.r * .6], [-s.r * .5, s.r * .5]]), C2, { k: s.r * .3, h: 5 }); c.restore(); }
    if (t > 155.6 && t < 157.33) { const u = seg(t, 155.6, 157.33); light('dawn', () => cam({ x: 960, y: 540, z: 1 }, () => dusk({ ...DP.fall, x: 1220, y: lerp(-200, 900, u * u), s: .85, rot: -60 - u * 420 }, { air: 1, staff: 0 }))); } F.puff(1220, 900, t - 157.33, 1.3, 4, { f: '#fff0e4', sh: '#d8a8c0', l: '#8a5a80' }); B.snow(t, { wx: 40, n: 80, colr: '#fff6e8' }); } flashes(t, [154], 1, .5); if (t < 152.4) POST.flash = 1 - seg(t, 152, 152.4);
});
// 30 — naughty
[158.67, 159.33].forEach(q => ev(q, 'boot', .7)); ev(162.33, 'rummage', .8); ev(163.67, 'coal', 1.2); ev(165, 'stamp', 1);
shot(158, 166, (t, l) => {
  const Q = quake(t, [[163.67, 10, .25], [165, 14, .3]]), C = { x: 190, y: -128, z: 1.5 + .012 * l }; POST.vig = .15; vil(C, { ...Q, m: 'dawn', blend: 0, on: () => 0 });
  light('dawn', () => cam({ ...C, ...Q }, () => { c.fillStyle = 'rgba(150,100,160,.55)'; c.beginPath(); c.ellipse(200, GY + 14, 330, 46, 0, 0, TAU); c.fill(); const w = seg(t, 158, 159.6), x = lerp(-420, 95, w), sq = t > 163.67 ? Math.exp(-(t - 163.67) * 9) * Math.sin((t - 163.67) * 40) * 8 : 0;
    const lying = () => dusk({ ...DP.stand, x: 270, y: GY + 6 - Math.abs(sq), s: 1.22, dir: -1, rot: -86, lean: 4, hd: t > 164.6 && t < 165.3 ? 8 : 0, a1: [-34, -20], a2: [30, 60], l1: [-8, -2], l2: [12, 26], mouth: talk('d9', t), grin: 0, brow: -.6, lid: t > 163.67 ? 1 : .35, glow: t > 163.67 ? 1 : .35, wx: .2, wy: 1 }, { air: 1, staff: 0, smoke: 1 });
    const dig = t > 162 && t < 163, hold = t >= 163 && t < 163.33, S = w < 1 ? { ...walk((t - 158.67) / .667 * PI + PI / 2) } : SP.stand, aa = dig ? [-40 + Math.sin(t * 20) * 6, -60] : hold ? [78, 96] : t >= 163.33 && t < 164.4 ? [78, 88] : [-8, 14]; both(g => F.sack(g, x - 160, GY - 22, 1.1)); santa({ ...S, x, y: -26, a1: t > 162 ? K.lerpPose({ a: [-8, 14] }, { a: aa }, seg(t, 162, 162.2)).a : S.a1, open1: t >= 163.33, brow: t > 160 ? .1 : .6, lid: .75, hd: 12, mouth: talk('s8', t) * .8, wx: -.5, wy: .3 });
    lying(); const cx = x + 300, y0 = -170; if (t >= 163) { const y = t < 163.33 ? y0 : t < 163.67 ? lerp(y0, GY - 96, ei(seg(t, 163.33, 163.67))) : GY - 96 - Math.abs(Math.sin((t - 163.67) * 12)) * 22 * Math.exp(-(t - 163.67) * 6); both(g => F.coal(g, cx, y, .62, t < 163.67 ? (t - 163) * 2 : .7)); F.hit(cx, GY - 110, t - 163.67, .45, '#ffd34a', 2); F.puff(cx, GY - 60, t - 163.67, .35, 3, { life: .5, f: '#6a6478', sh: '#3a3548', l: '#17141f' }); } }));
  B.snow(t, { wx: 30, n: 60, colr: '#fff6e8' }); if (t > 165) { const k = lerp(2.2, 1, eo(seg(t, 165, 165.1))); c.save(); c.translate(1420, 300); c.rotate(-.14); c.scale(k, k); c.strokeStyle = '#c81e2a'; c.lineWidth = 14; c.strokeRect(-330, -120, 660, 190); F.txt(c, 'NAUGHTY', 0, 52, 176, { fill: '#c81e2a', sw: 0, ls: 6 }); c.restore(); }
});
// 31 — sunrise
ev(166, 'sleighbells', 1);
const sunrise = (t, u) => { POST.vig = .12; const C = { x: 0, y: -400 - 60 * u, z: 1 }; vil(C, { m: 'dawn', blend: 0, on: id => .75 * seg(t, 166.5 + hash(id, 1) * 1.5, 167 + hash(id, 1) * 1.5), tree: seg(t, 166.5, 167) }); };
const team = (t, x, y, s) => { const F1 = '#4a2040', bob = i => Math.sin(t * 5 - i * .7) * 12; both(g => { if (g === e) return; g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = F1; g.lineWidth = 5; g.stroke(curve([130, -40 + bob(5)], [500, -70 + bob(3)], [1010, -110 + bob(0)])); for (let i = 0; i < 8; i++) { const j = Math.floor(i / 2); F.deer(g, 330 + j * 215 + (i % 2) * 34, -60 - j * 16 + (i % 2) * 16 + bob(4 - j), .5, t * 11 + i * .9, { f: F1, flat: 1 }); } F.sleigh(g, 0, bob(5), 1, F1); g.restore(); }); const P = Array.from({ length: 14 }, (_, i) => [x - 190 * s - (13 - i) * 62, y + 20 + Math.sin(t * 5 - (13 - i) * .35) * 12]); F.streak(P, 16, '#ffd98a'); for (let i = 0; i < 26; i++) { const a = (t * .8 + hash(i, 1)) % 1, X = x - 190 * s - a * 800, Y = y + 20 + (hash(i, 2) - .5) * 90 + a * 80; both(g => B.star(g, X, Y, 12 * (1 - a) * (1 + Math.sin(t * 9 + i) * .4), 1 - a, '#fff0b0')); } };
shot(166, 172, (t, l) => { sunrise(t, l / 6); const u = l / 6; team(t, lerp(-1100, 900, u), lerp(560, 300, u), .82); B.snow(t, { wx: 40, n: 90, colr: '#fff8ec' }); flashes(t, [166], .3, .3); });
ev(173, 'finalbells', 1);
shot(172, 180, (t, l) => {
  sunrise(t, 1); team(t, lerp(900, 2500, seg(t, 172, 176.5)), lerp(300, 60, seg(t, 172, 176.5)), lerp(.82, .4, seg(t, 172, 176))); B.snow(t, { wx: 40, n: 90, colr: '#fff8ec' });
  const k = eo(seg(t, 173, 173.5)); c.globalAlpha = k; c.fillStyle = 'rgba(60,20,60,.28)'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; if (k > 0) { both(g => F.txt(g, 'MERRY CHRISTMAS', 960, 500 - 30 * (1 - k), 230, { fill: g === e ? al('#ffd34a', .3 * k) : '#fffaf0', stroke: g === e ? null : '#a81526', sw: g === e ? 0 : .13, a: k, ls: 6 })); F.txt(c, 'メリークリスマス', 960, 610, 62, { font: 'Dela', fill: '#ffd34a', stroke: '#6a1430', sw: .16, a: k }); } const k2 = seg(t, 174.3, 174.8); if (k2) F.txt(c, 'Duskwick will return in 364 days.', 960, 720, 46, { font: 'Barlow', fill: '#fff', stroke: '#4a1c48', sw: .2, a: k2 }); POST.flash = 0; const f = seg(t, 179.2, 179.95); if (f) { c.globalAlpha = f; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; for (const q of [e]) { q.globalAlpha = f; q.fillStyle = '#000'; q.fillRect(0, 0, W, H); q.globalAlpha = 1; } }
});

// =================================================== frame
const TXT = [[14.17, 16.98, 'DUSKWICK LORD OF NIGHT', 'c1'], [24.42, 27.98, 'SANTA CLAUS UNDEFEATED SINCE 280 AD', 'c2'], [35.44, 37.98, 'THE LONGEST NIGHT', 'ti'], [173.5, 179.2, 'MERRY CHRISTMAS', 'e1'], [174.8, 179.2, 'Duskwick will return in 364 days.', 'e2']];
export async function init() {
  VO = await (await fetch('voice/env.json')).json(); B.paint();
  LINES.forEach(([id, t0], i) => { const n = LINES[i + 1]?.[1] ?? 999; F.SUBS.push({ t0, t1: Math.min(Math.max(t0 + 1.8, t0 + VO[id].d + .6), n - .05), text: VO[id].text.replace('comes to an end', 'comes to an end'), who: id[0] }); EV.push({ t: t0, type: 'vo', id }); });
  HO.forEach(q => EV.push({ t: q, type: 'vo', id: 'ho' })); NAMES.forEach((_, i) => EV.push({ t: 132 + i + .04, type: 'vo', id: 'r' + (i + 1) }));
  window.DUR = 180; window.EV = EV.sort((a, b) => a.t - b.t); window.SUBS = F.SUBS; window.TEXTS = t => TXT.filter(q => t >= q[0] && t <= q[1]).map(q => ({ id: q[3], text: q[2], x0: 100, y0: 100, x1: 900, y1: 900 }));
  window.render = t => { t = Math.round(t * 24) / 24 + 1e-7; T = t; T2 = on2(t); Object.assign(POST, { bloom: 1, vig: .35, tint: null, flash: 0, flashc: '#fff' }); ST.light = 'night'; ST.L = LIGHTS.night.L; const s = SHOTS.find(q => t >= q.a && t < q.b) || SHOTS[SHOTS.length - 1]; begin(); s.fn(t, t - s.a); finish(); c.setTransform(1, 0, 0, 1, 0, 0); F.subs(t); };
}
