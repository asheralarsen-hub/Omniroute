// The two fighters: one rig each, drawn from the same head functions in every shot.
import { cel, line, curve, spline, poly, tube, circ, chain, col, ST, LIGHTS, lwOf, px, hash, lerp, clamp, D, PI, TAU, rot, e, c, al, both, mix } from './eng.js';

import { cane } from './fx.js';
const dir = a => [Math.sin(a * D), Math.cos(a * D)];
const add = (p, a, l) => { const d = dir(a); return [p[0] + d[0] * l, p[1] + d[1] * l]; };

export const BASE = { lean: 4, hd: 0, a1: [20, 80], a2: [40, 110], l1: [-18, -26], l2: [24, 6], f1: 0, f2: 0, rot: 0, x: 0, y: 0, s: 1, fs1: 1, fs2: 1, st: 150, wx: -1, wy: .15, brow: 1, lid: .8, mouth: 0, grin: 0, glow: 0 };
export function lerpPose(a, b, k) { const o = {}; for (const q in { ...a, ...b }) { const u = a[q] ?? BASE[q] ?? b[q], v = b[q] ?? BASE[q] ?? a[q]; o[q] = Array.isArray(u) ? u.map((n, i) => lerp(n, v[i], k)) : typeof u === 'number' ? lerp(u, v, k) : k < .5 ? u : v; } return o; }
// keyframe track: [[t, pose, ease?], ...]
export function track(t, K) { if (t <= K[0][0]) return { ...BASE, ...K[0][1] }; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const a = K[i - 1], b = K[i], k = (t - a[0]) / (b[0] - a[0]); return { ...BASE, ...lerpPose(a[1], b[1], (b[2] || (q => q * q * (3 - 2 * q)))(k)) }; } return { ...BASE, ...K[K.length - 1][1] }; }
// height of the lower foot under the pelvis, to plant a pose on the ground
export const footY = (p, k = 'santa') => { const [a, b] = k === 'santa' ? [84, 84] : [98, 100]; const f = l => Math.cos(l[0] * D) * a + Math.cos(l[1] * D) * b; return Math.max(f(p.l1), f(p.l2)) + (k === 'santa' ? 21 : 14); };

function enter(g, p) { g.save(); g.translate(p.x, p.y); g.scale(p.s * (p.dir || 1), p.s); g.rotate((p.rot || 0) * D); const L = LIGHTS[ST.light].L, a = -(p.rot || 0) * D, lx = L[0] * (p.dir || 1), l = rot(lx, L[1], a); const o = ST.L; ST.L = l; return () => { ST.L = o; g.restore(); }; }

// ===================================================== SANTA
const RED = '#d3222f', WHITE = '#f3f1f4', BLACK = '#2e2a3a', SKIN = '#f0b48e', GOLD = '#f2b632';
export function santaHead(g, o) { // R = 100 units, facing +x
  const { t = 0, wx = -1, wy = .15, brow = 1, lid = .8, mouth = 0, grin = 0, glow = 0, hat = 1 } = o, Lt = ST.light, C = b => col(b, Lt), wh = C(WHITE), sk = C(SKIN), rd = C(o.red || RED);
  const fl = (i, a = 6) => Math.sin(t * 11 - i * .9) * a * (.5 + Math.abs(wx) * .6), wa = Math.atan2(wy + .12, wx);
  // hat tail
  if (hat) { const q = chain(-34, -112, wa - .25 * Math.sign(-wx), 5, 48, t, { amp: .3, sp: 10, bend: .35 * -Math.sign(wx) }); cel(g, tube(q, [54, 44, 34, 25, 17, 12]), rd, { k: 15 }); const z = q[5]; cel(g, tube([[z[0] - 5, z[1]], [z[0] + 5, z[1] + 1]], [25, 25], { bump: .3, bf: 2 }), wh, { k: 10 }); }
  // back hair
  for (let i = 0; i < 4; i++) cel(g, tube([[-52, -18 + i * 18], [-84 + wx * 8, 6 + i * 22 + fl(i, 3)], [-108 + wx * 22 + i * 6, 34 + i * 26 + fl(i + 1)]], [22, 16, 0]), wh, { k: 9 });
  // face
  cel(g, spline([[-52, -44], [20, -58], [80, -46], [84, -16], [80, 4], [90, 22], [86, 44], [40, 82], [-30, 70], [-56, 20]]), sk, {
    k: 13, in: g => { g.fillStyle = al(sk.s, .85); g.fill(spline([[-60, -60], [90, -60], [92, -30], [60, -26], [28, -14], [-10, -26], [-60, -10]])); g.fillStyle = al('#e0523c', .35); g.fill(circ(-2, 34, 26, 13, -.1)); g.fill(circ(84, 30, 12, 10)); }
  });
  // eyes
  const eye = (x0, x1, y, h, far) => {
    const w = x1 - x0, m = (x0 + x1) / 2, op = lid * h, tilt = brow * 4, up = curve([x0, y + 1 - tilt * .8], [m, y - op], [x1, y + 3 + tilt * .5]);
    if (lid < .12) { line(g, curve([x0, y], [m, y + 5], [x1, y + 1]), sk.l, 1.7); return; }
    const p = new Path2D(); p.moveTo(x0, y + 1 - tilt * .8); p.quadraticCurveTo(m, y - op * 2, x1, y + 3 + tilt * .5); p.quadraticCurveTo(m, y + 13, x0, y + 1 - tilt * .8); p.closePath();
    if (g === e && !ST.sil) { if (glow > 0) { g.fillStyle = al('#ffc850', glow); g.fill(p); } return; }
    if (ST.sil) return;
    g.fillStyle = glow > .5 ? '#fff3c4' : mix(WHITE, wh.s, .3); g.fill(p); g.save(); g.clip(p);
    const ix = m + (far ? 1 : 3), r = far ? 8.5 : 10.5; g.fillStyle = glow > .5 ? '#ffb41e' : '#2d6fc4'; g.fill(circ(ix, y, r, r * 1.15)); g.fillStyle = glow > .5 ? '#fff8dc' : '#142a5c'; g.fill(circ(ix, y, r * .5, r * .62)); g.fillStyle = '#fff'; g.fill(circ(ix - 3, y - 5, 3)); g.fill(circ(ix + 4, y + 5, 1.6));
    g.fillStyle = al('#1c1436', .4); g.fillRect(x0, y - 30, w, 24 - op * .4); g.restore();
    line(g, up, '#2a1424', 2.3); line(g, curve([x0 + 5, y + 6], [m, y + 9], [x1 - 3, y + 6]), sk.l, .8);
  };
  eye(-10, 34, 2, 15, 0); eye(52, 79, 0, 14, 1);
  line(g, curve([-18, 14], [-6, 20], [8, 21]), sk.l, .7); // bag
  if (!ST.sil && g !== e) { g.strokeStyle = '#a8433c'; g.lineWidth = 1.5 * lwOf(g); g.stroke(curve([-26, -14], [-16, 14], [-18, 40])); g.stroke(curve([-30, 8], [-12, 4])); g.stroke(curve([-28, 24], [-9, 22])); } // scar
  // beard
  const T = [[-88, 74], [-80, 128], [-46, 182], [2, 226], [52, 196], [88, 144], [106, 92]], V = [[-62, 18], [-64, 84], [-46, 130], [-14, 164], [30, 168], [62, 136], [86, 94], [92, 38]];
  const tip = (q, i) => { const d = q[1] / 200; return [q[0] + wx * 42 * d + fl(i, 7) * d, q[1] + wy * 40 * d - Math.abs(wx) * 14 * d + fl(i + 2, 4)]; };
  const b = new Path2D(); b.moveTo(-60, -10); b.quadraticCurveTo(-68, 4, V[0][0], V[0][1]); T.forEach((q, i) => { const z = tip(q, i), n = V[i + 1], v = V[i]; b.quadraticCurveTo((v[0] + q[0]) / 2 - 10, (v[1] + z[1]) / 2 + 6, z[0], z[1]); b.quadraticCurveTo((n[0] + z[0]) / 2 + 2, (n[1] + z[1]) / 2 + 12, n[0] + wx * 10 * n[1] / 200, n[1]); });
  b.quadraticCurveTo(88, 30, 82, 40); b.quadraticCurveTo(58, 52, 40, 54); b.quadraticCurveTo(-8, 66, -30, 40); b.quadraticCurveTo(-42, 18, -40, -14); b.closePath();
  cel(g, b, wh, { k: 17, in: g => { g.strokeStyle = wh.s; g.lineWidth = 1.6 * lwOf(g); for (let i = 0; i < 6; i++) { const v = V[i + 1], z = tip(T[i], i); g.stroke(curve([lerp(v[0], 20, .5), 74 + (i % 2) * 12], [lerp(v[0], z[0], .35), lerp(80, z[1], .55)], [lerp(v[0], z[0], .85), lerp(80, z[1], .86)])); } } });
  // mouth
  if (mouth > .03 && !(g === e)) { const h = 8 + mouth * 34, p = new Path2D(); p.moveTo(22, 62); p.quadraticCurveTo(50, 54, 82, 58); p.quadraticCurveTo(84, 62 + h * .7, 58, 62 + h); p.quadraticCurveTo(26, 62 + h * .9, 22, 62); p.closePath(); if (!ST.sil) { g.fillStyle = '#5c1524'; g.fill(p); g.save(); g.clip(p); g.fillStyle = '#fff'; g.fillRect(18, 50, 70, 17); g.fillStyle = '#d8606a'; g.fill(circ(56, 66 + h, 22, h * .42)); g.restore(); line(g, p, wh.l, .9); } }
  // moustache
  const m1 = fl(3, 3); const mu = new Path2D(); mu.moveTo(58, 42); mu.bezierCurveTo(36, 32, 8, 42, -4, 56); mu.bezierCurveTo(-14, 62, -30, 58, -44 + wx * 5, 40 + m1); mu.bezierCurveTo(-42 + wx * 5, 74, -8, 88, 22, 78); mu.bezierCurveTo(40, 74, 54, 64, 60, 56); mu.closePath();
  const mf = new Path2D(); mf.moveTo(58, 42); mf.bezierCurveTo(76, 36, 92, 44, 114, 32 + m1); mf.bezierCurveTo(112, 58, 98, 72, 82, 70); mf.bezierCurveTo(70, 69, 62, 62, 60, 56); mf.closePath(); cel(g, mf, wh, { k: 10 }); cel(g, mu, wh, { k: 11, in: g => { g.strokeStyle = wh.s; g.lineWidth = 1.3 * lwOf(g); g.stroke(curve([48, 52], [16, 62], [-18, 66])); } });
  // nose
  const n = new Path2D(); n.moveTo(42, 2); n.bezierCurveTo(52, 2, 62, 8, 72, 18); n.bezierCurveTo(84, 28, 80, 46, 64, 45); n.bezierCurveTo(52, 50, 34, 46, 34, 32); n.bezierCurveTo(34, 24, 42, 22, 42, 2); n.closePath();
  if (g !== e || ST.sil) { const nk = col('#ee9c7c', Lt); cel(g, n, nk, { k: 9, lw: 0, rim: 0 }); line(g, curve([52, 4], [68, 14], [80, 30], [70, 44], [54, 46], [38, 44], [34, 33]), sk.l, 1); if (!ST.sil) { g.fillStyle = al('#fff', .7); g.fill(circ(66, 22, 5, 3.4, .6)); } }
  // brows
  const bw = (ix, iy, ox, oy, w) => cel(g, poly([[ix, iy + w * .5], [ix - 2, iy - w * .7], [lerp(ix, ox, .45), lerp(iy, oy, .45) - w * 1.2], [lerp(ix, ox, .6), lerp(iy, oy, .6) - w * .8], [lerp(ix, ox, .82), lerp(iy, oy, .82) - w * 1.35], [ox, oy - w * .5], [lerp(ix, ox, .8), lerp(iy, oy, .8) + w * .45], [lerp(ix, ox, .4), lerp(iy, oy, .4) + w * .75]]), wh, { k: 5, rim: 0, lw: .9 });
  bw(40, -13 + brow * 6, -26, -20 - brow * 8, 13); bw(50, -13 + brow * 5, 88, -22 - brow * 8, 11);
  // hat
  if (hat) { cel(g, spline([[-84, -40], [-92, -84], [-70, -126], [-16, -148], [42, -138], [82, -100], [92, -48], [0, -40]]), rd, { k: 22, h: 6, in: g => { g.strokeStyle = rd.s; g.lineWidth = 2.4 * lwOf(g); g.stroke(curve([-60, -120], [-40, -96], [-44, -66])); g.stroke(curve([-10, -140], [2, -110], [-6, -84])); } }); cel(g, tube([[-86, -32], [-34, -54], [34, -60], [94, -44]], [21, 23, 23, 19], { bump: .26, bf: 2, n: 18 }), wh, { k: 13 }); }
}

function glove(g, p, a, k, Lt, open, knuck = 1) { // fist at p, forearm angle a
  const C = col('#38324a', Lt); g.save(); g.translate(p[0], p[1]); g.rotate(-a * D + PI / 2); g.scale(k, k);
  if (open) { for (let i = 0; i < 4; i++) cel(g, tube([[14, -14 + i * 9], [32, -20 + i * 13], [50, -24 + i * 16]], [9, 8, 5]), C, { k: 4 }); cel(g, spline([[-12, -22], [18, -24], [26, 0], [18, 22], [-12, 20]]), C, { k: 8 }); cel(g, tube([[4, 14], [14, 30], [28, 38]], [10, 9, 6]), C, { k: 4 }); }
  else { cel(g, spline([[-14, -21], [12, -26], [32, -22], [38, -4], [34, 18], [14, 26], [-14, 20]], true, .55), C, { k: 9, h: 3.4 }); for (let i = 0; i < 3; i++) line(g, curve([22, -12 + i * 11], [34, -11 + i * 11]), C.l, .9); cel(g, tube([[2, 10], [18, 15], [28, 8]], [9, 9, 7]), C, { k: 4, rim: 0 }); }
  g.restore();
}
const fur = (g, a, b, r, Lt, s = 0, k = 8) => cel(g, tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], [r, r * 1.08, r], { bump: .3, bf: 1.9, n: 10, seed: s }), col(WHITE, Lt), { k });

export function santa(g, p, o = {}) {
  p = { ...BASE, ...p }; const t = o.t || 0, Lt = ST.light, out = enter(g, p), C = b => col(b, Lt), rd = C(RED), bk = C(BLACK), wh = C(WHITE), far = b => col(mix(b, '#3a2850', .28), Lt);
  const T = (x, y) => rot(x, y, p.lean * D), fl = Math.sin(t * 9) * 6;
  const leg = (h, l, f, C2, B2, W2) => {
    const k = add(h, l[0], 84), a = add(k, l[1], 84); cel(g, tube([h, k, a], [39, 31, 24]), C2, { k: 15 });
    const m = [lerp(k[0], a[0], .34), lerp(k[1], a[1], .34)]; const ba = l[1];
    cel(g, tube([m, [lerp(m[0], a[0], .6), lerp(m[1], a[1], .6)], a], [30, 27, 24]), B2, { k: 11, h: 3 });
    g.save(); g.translate(a[0], a[1]); g.rotate((f - 0) * D); const q = new Path2D(); q.moveTo(-23, -14); q.quadraticCurveTo(-30, 14, -26, 21); q.lineTo(52, 21); q.quadraticCurveTo(60, 4, 40, -5); q.quadraticCurveTo(26, -8, 22, -18); q.closePath(); cel(g, q, B2, { k: 9, h: 3 }); line(g, curve([-26, 13], [54, 13]), B2.l, .9); g.restore();
    const n = dir(ba + 90); cel(g, tube([[m[0] - n[0] * 27, m[1] - n[1] * 27], [m[0] + n[0] * 27, m[1] + n[1] * 27]], [15, 15], { bump: .3, bf: 1.9, n: 14 }), W2, { k: 7 });
  };
  const arm = (s, a, k, open, C2, isFar, held) => {
    const el = add(s, a[0], 74), w = add(el, a[1], 60 + 14 * k), n = dir(a[1] + 90), hnd = add(w, a[1], 24 * k); if (held) held(hnd, a[1]);
    cel(g, tube([s, el, w], [40, 31, 25 * Math.sqrt(k)]), C2, { k: 14, in: g => { g.strokeStyle = C2.s; g.lineWidth = 2 * lwOf(g); g.stroke(curve([el[0] - 12, el[1] - 16], [el[0] + 2, el[1] - 4], [el[0] + 16, el[1] - 12])); } });
    glove(g, hnd, a[1], k, Lt, open);
    const c0 = add(el, a[1], 52 + 8 * k); cel(g, tube([[c0[0] - n[0] * 24 * k, c0[1] - n[1] * 24 * k], [c0[0] + n[0] * 24 * k, c0[1] + n[1] * 24 * k]], [15 * Math.sqrt(k), 15 * Math.sqrt(k)], { bump: .3, bf: 1.9, n: 14 }), isFar ? far(WHITE) : wh, { k: 7 });
    return hnd;
  };
  const s1 = T(-34, -112), s2 = T(52, -112), H1 = [-20, 0], H2 = [26, 0];
  // coat tail behind
  const wa = Math.atan2(p.wy + .5, p.wx); const ct = chain(-30, -10, wa, 4, 36, t, { amp: .22 }); cel(g, tube(ct, [34, 40, 42, 40, 34]), col('#a8182c', Lt), { k: 18 });
  const J = {}; J.h2 = arm(s2, p.a2, p.fs2, p.open2, far(RED), 1, o.held2);
  leg(H2, p.l2, p.f2, far('#b81d2c'), far(BLACK), far(WHITE)); leg(H1, p.l1, p.f1, C('#b81d2c'), bk, wh);
  // skirt of the coat
  const a1 = Math.max(p.l1[0], p.l2[0]), a2 = Math.min(p.l1[0], p.l2[0]), hr = add([36, 6], a1 * .9, 58), hl = add([-34, 6], a2 * .9, 58); hr[0] += 14; hl[0] -= 16 - p.wx * 8; const hm = [(hl[0] + hr[0]) / 2, Math.max(hl[1], hr[1]) + 6 + fl * .4];
  const wl = T(-54, -22), wr = T(66, -22); const sk = new Path2D(); sk.moveTo(...wl); sk.quadraticCurveTo(wl[0] - 10, wl[1] + 26, ...hl); sk.quadraticCurveTo(hm[0], hm[1] + 8, ...hr); sk.quadraticCurveTo(wr[0] + 8, wr[1] + 20, ...wr); sk.closePath();
  cel(g, sk, rd, { k: 16, in: g => { g.strokeStyle = rd.s; g.lineWidth = 2.6 * lwOf(g); g.stroke(curve([wl[0] + 34, wl[1] + 10], [lerp(hl[0], hr[0], .3), hm[1] - 20])); g.stroke(curve([wr[0] - 44, wr[1] + 10], [lerp(hl[0], hr[0], .62), hm[1] - 14])); } });
  cel(g, tube([hl, hm, hr], [14, 15, 14], { bump: .3, bf: 1.9, n: 14 }), wh, { k: 8 });
  // torso
  const tp = [[-50, 2], [-64, -42], [-70, -92], [-52, -132], [-8, -146], [40, -142], [74, -116], [86, -74], [82, -34], [62, 2]].map(q => T(...q)), tor = spline(tp);
  cel(g, tor, rd, { k: 22, h: 5, in: g => {
    g.strokeStyle = rd.s; g.lineWidth = 2.6 * lwOf(g); g.stroke(curve(T(-30, -70), T(-8, -58), T(22, -64))); g.stroke(curve(T(-44, -48), T(-20, -44)));
    const q = poly([T(-90, -34), T(110, -40), T(110, -12), T(-90, -8)]); g.fillStyle = bk.f; g.fill(q); g.fillStyle = bk.s; g.fill(poly([T(-90, -34), T(-20, -36), T(-26, -10), T(-90, -8)])); line(g, curve(T(-90, -34), T(110, -40)), bk.l, 1); line(g, curve(T(-90, -8), T(110, -12)), bk.l, 1);
  } });
  cel(g, tube([T(40, -140), T(62, -96), T(66, -46)], [14, 15, 14], { bump: .3, bf: 1.9, n: 12 }), wh, { k: 7 });
  const bu = poly([T(38, -46), T(78, -47), T(78, -6), T(38, -5)]); cel(g, bu, C(GOLD), { k: 5, h: 3 }); if (!ST.sil && g !== e) { g.fillStyle = bk.f; g.fill(poly([T(47, -37), T(69, -38), T(69, -15), T(47, -14)])); g.fillStyle = C(GOLD).f; g.fill(poly([T(50, -29), T(66, -29), T(66, -24), T(50, -24)])); }
  fur(g, T(-46, -134), T(56, -142), 17, Lt, 1);
  // head
  const nb = T(8, -138); g.save(); g.translate(...nb); g.rotate((p.lean * .4 + p.hd) * D); g.translate(12, -30); g.scale(.4, .4); santaHead(g, { ...p, t, red: RED }); g.restore();
  J.head = [nb[0] + 12, nb[1] - 30];
  J.h1 = arm(s1, p.a1, p.fs1, p.open1, rd, 0, o.cane ? h => cane(g, h, p.st) : o.held1);
  out(); return J;
}
// foreshortened fist flying at the lens, R=100
export function bigFist(g, Lt = ST.light) {
  const C = col('#38324a', Lt), wh = col(WHITE, Lt), rd = col(RED, Lt);
  cel(g, tube([[-150, 190], [-80, 100]], [120, 96]), rd, { k: 34 }); cel(g, tube([[-150, 60], [-70, 118], [10, 150]], [44, 48, 42], { bump: .3, bf: 1.9, n: 14 }), wh, { k: 18 });
  cel(g, spline([[-96, -70], [-20, -104], [70, -92], [104, -30], [96, 54], [40, 98], [-50, 94], [-104, 36]], true, .55), C, { k: 30, h: 9 });
  for (let i = 0; i < 4; i++) { const x = -62 + i * 44, y = -34 + i * 5 - (i == 1 ? 10 : 0); cel(g, spline([[x - 22, y - 30], [x + 18, y - 32], [x + 25, y + 10], [x + 16, y + 44], [x - 18, y + 42], [x - 25, y + 8]], true, .6), C, { k: 11, h: 5 }); }
  cel(g, tube([[-84, 28], [-30, 62], [44, 56]], [26, 27, 21]), C, { k: 13, h: 5 });
}

// ===================================================== DUSKWICK
const DSK = '#b5add8', HAIR = '#2c2154', COAT = '#3a3278', LIN = '#7a2f8e', IRON = '#5a5674', WAX = '#e2d6c2', CY = '#5df0ff';
export function duskHead(g, o) {
  const { t = 0, wx = -1, wy = .1, brow = 1, lid = .8, mouth = 0, grin = .4, glow = 1, flame = 0, smoke = 1 } = o, Lt = ST.light, C = b => col(b, Lt), sk = C(DSK), hr = C(HAIR), ir = C(IRON), wx_ = C(WAX), wa = Math.atan2(wy + .1, wx);
  for (let i = 0; i < 6; i++) { const q = chain(-34 + i * 4, -56 + i * 22, wa + (i - 2) * .16 * (wx < 0 ? -1 : 1), 4, 38 - i * 2, t, { amp: .2, sp: 8, seed: i * .8 }); cel(g, tube(q, [24, 22, 17, 9, 0]), hr, { k: 9, h: 3 }); }
  const f = new Path2D(); f.moveTo(-46, -66); f.lineTo(62, -72); f.quadraticCurveTo(77, -40, 66, -12); f.lineTo(79, 12); f.quadraticCurveTo(72, 48, 60, 74); f.lineTo(45, 124); f.lineTo(25, 120); f.quadraticCurveTo(-12, 92, -36, 46); f.quadraticCurveTo(-54, 10, -46, -66); f.closePath();
  cel(g, f, sk, { k: 14, in: g => {
    g.fillStyle = sk.s; g.fill(poly([[-40, 14], [-6, 42], [10, 62], [26, 122], [-10, 100], [-50, 50]])); g.fill(poly([[46, -4], [68, 40], [50, 48], [43, 28]]));
    g.fillStyle = al('#4a2a86', .55); g.fill(spline([[-24, -14], [12, -22], [44, 0], [42, 18], [10, 22], [-20, 10]])); g.fill(spline([[50, -4], [70, -16], [82, -10], [78, 8], [56, 16]]));
  } });
  const jaw = mouth * 20;
  if (g !== e || ST.sil) {
    if (!ST.sil) {
      if (mouth > .05 || grin > .6) { const h = 5 + mouth * 26 + Math.max(0, grin - .6) * 14, m = new Path2D(); m.moveTo(0, 60 - grin * 8); m.quadraticCurveTo(34, 72, 68, 60 - grin * 4); m.quadraticCurveTo(54, 72 + h, 34, 74 + h); m.quadraticCurveTo(12, 72 + h * .8, 0, 60 - grin * 8); m.closePath(); g.fillStyle = '#1c0a2a'; g.fill(m); g.save(); g.clip(m); g.fillStyle = '#efeaff'; const z = new Path2D(); for (let i = 0; i < 8; i++) { const x = 2 + i * 9; z.moveTo(x - 5, 54); z.lineTo(x, 76 + (i % 2) * 3); z.lineTo(x + 5, 54); } g.fill(z); const z2 = new Path2D(); for (let i = 0; i < 6; i++) { const x = 10 + i * 9; z2.moveTo(x - 5, 80 + h); z2.lineTo(x, 66 + h); z2.lineTo(x + 5, 80 + h); } g.fill(z2); g.restore(); line(g, m, sk.l, 1.2); }
      else line(g, curve([2, 64 - grin * 10], [30, 74], [66, 62 - grin * 5]), sk.l, 1.7);
      line(g, curve([-12, 50], [-6, 60 - grin * 6], [0, 66]), sk.l, .9);
    }
    line(g, poly([[48, -4], [68, 38], [50, 47]], false), sk.l, 1.2);
  }
  // eyes
  const eye = (p, ix, iy, r, up) => {
    if (lid < .12) { line(g, up, '#120a24', 2); return; } if (ST.sil && ST.sil !== '#000') { return; }
    if (g === e) { if (glow > 0) { g.save(); g.clip(p); g.fillStyle = al(CY, glow); g.fill(circ(ix, iy, r * 1.4)); g.restore(); } return; }
    if (ST.sil) { return; } g.fillStyle = '#0d0822'; g.fill(p); g.save(); g.clip(p); if (glow > .02) { g.fillStyle = mix('#1a3a5c', CY, glow); g.fill(circ(ix, iy, r)); g.fillStyle = '#eaffff'; g.fill(circ(ix, iy, r * .28, r * .8)); } g.restore(); line(g, up, '#120a24', 2.4);
  };
  const op = 9 * lid + 4, p1 = new Path2D(); p1.moveTo(-14, -9 - brow * 4); p1.quadraticCurveTo(14, -4 - op * 1.5, 40, 10); p1.quadraticCurveTo(8, 18, -14, -9 - brow * 4); p1.closePath(); eye(p1, 17, 0, 8.6, curve([-18, -12 - brow * 4], [14, -4 - op * .7], [41, 10]));
  const p2 = new Path2D(); p2.moveTo(52, 9); p2.quadraticCurveTo(64, -4 - op * 1.2, 79, -10 - brow * 4); p2.quadraticCurveTo(78, 10, 52, 9); p2.closePath(); eye(p2, 66, -1, 7.4, curve([51, 9], [65, -4 - op * .6], [81, -12 - brow * 4]));
  if (g !== e || ST.sil) { const bC = col('#191034', Lt); cel(g, poly([[46, -2], [10, -24 - brow * 3], [-26, -30 - brow * 9], [4, -12 - brow * 3]]), bC, { k: 0, rim: 0, lw: .6 }); cel(g, poly([[50, -2], [66, -20 - brow * 2], [88, -28 - brow * 8], [70, -10 - brow * 2]]), bC, { k: 0, rim: 0, lw: .6 }); }
  // front locks
  cel(g, tube([[-42, -60], [-52, -10], [-44, 40 + Math.sin(t * 8) * 4], [-56 + wx * 14, 96]], [15, 17, 11, 0]), hr, { k: 7, h: 3 });
  // crown of dead candles
  const cx = [-56, -34, -8, 20, 46, 70], ch = [44, 74, 100, 88, 62, 42];
  for (const i of [0, 5, 1, 4, 3, 2]) {
    const x = cx[i], y = -74 - (i > 2 ? 4 : 0), a = (x - 6) / 300, tx = x + Math.sin(a) * ch[i], ty = y - ch[i]; cel(g, tube([[x, y], [tx, ty]], [11, 9.5], { cap1: 0 }), wx_, { k: 7 }); cel(g, spline([[tx - 11, ty - 2], [tx + 11, ty - 3], [tx + 12, ty + 12], [tx + 6, ty + 26], [tx + 2, ty + 12], [tx - 4, ty + 18], [tx - 12, ty + 10]]), wx_, { k: 4, rim: 0, lw: .8 }); line(g, curve([tx, ty - 2], [tx + 2, ty - 14]), '#1a1426', 2);
    if (flame > 0) { const q = tube([[tx, ty - 8], [tx + wx * 6, ty - 34 * flame], [tx + wx * 22 + Math.sin(t * 20 + i) * 6, ty - 74 * flame]], [10 * flame, 12 * flame, 0]); g.fillStyle = ST.sil || (g === e ? al(CY, .8) : '#8df6ff'); g.fill(q); if (g !== e && !ST.sil) { g.fillStyle = '#4a1fa8'; g.fill(tube([[tx, ty - 10], [tx + wx * 4, ty - 26 * flame], [tx + wx * 10, ty - 44 * flame]], [5, 7 * flame, 0])); } }
    else if (smoke && g === c && !ST.sil) { g.strokeStyle = 'rgba(170,180,230,.38)'; g.lineWidth = 3.2 * lwOf(g); g.stroke(curve([tx + 2, ty - 16], [tx + wx * 12 + Math.sin(t * 3 + i) * 6, ty - 46], [tx + wx * 34 + Math.sin(t * 3 + i + 1) * 12, ty - 84], [tx + wx * 66 + Math.sin(t * 3 + i + 2) * 16, ty - 112])); }
  }
  cel(g, poly([[-70, -86], [-46, -76], [10, -72], [58, -80], [82, -92], [80, -62], [56, -52], [8, -46], [-46, -50], [-68, -60]]), ir, { k: 8, h: 4 });
  for (const [x, y, l] of [[-38, -64, 46], [0, -58, 26], [38, -60, 40], [66, -72, 22]]) cel(g, spline([[x - 10, y - 14], [x + 10, y - 14], [x + 8, y + 2], [x + 6, y + l], [x, y + l + 7], [x - 6, y + l], [x - 7, y + 4]]), wx_, { k: 4, lw: .8, rim: 0 });
}
// the weapon: an iron candle-snuffer on a long pole, drawn along angle a from the hand
export function snuffer(g, p, a, k = 1, o = {}) {
  const Lt = ST.light, ir = col(IRON, Lt), d = dir(a), n = dir(a + 90), P = (u, v) => [p[0] + d[0] * u * k + n[0] * v * k, p[1] + d[1] * u * k + n[1] * v * k];
  cel(g, tube([P(-150, 0), P(215, 0)], [7 * k, 7 * k]), col('#6b4a5e', Lt), { k: 4 }); cel(g, poly([P(-150, -9), P(-206, 0), P(-150, 9)]), ir, { k: 4, h: 2 });
  cel(g, tube([P(196, 0), P(236, 12), P(250, 50), P(232, 78)], [8 * k, 8 * k, 7 * k, 6 * k]), ir, { k: 4 });
  const cone = poly([P(224, 66), P(240, 66), P(262, 104), P(302, 176), P(160, 176), P(202, 104)]); cel(g, cone, ir, { k: 16, h: 6 });
  cel(g, tube([P(154, 178), P(308, 178)], [10 * k, 10 * k]), ir, { k: 5, h: 3 });
  const gl = o.glow ?? .7; if (gl > 0 && !ST.sil) { g.strokeStyle = g === e ? al(CY, gl) : mix('#38507c', '#a8fbff', gl); g.lineWidth = 2.4 * lwOf(g); g.stroke(poly([P(196, 128), P(212, 148), P(224, 126), P(238, 150), P(252, 126), P(268, 148)], false)); }
  return P(232, 176);
}
export function dusk(g, p, o = {}) {
  p = { ...BASE, grin: .4, glow: 1, ...p }; const t = o.t || 0, Lt = ST.light, out = enter(g, p), C = b => col(b, Lt), ct = C(COAT), ir = C(IRON), far = b => col(mix(b, '#140c30', .35), Lt), T = (x, y) => rot(x, y, p.lean * D), J = {};
  const wa = Math.atan2(p.wy + .55, p.wx);
  const tail = (x, y, a, w, len, C2, s) => { const q = chain(x, y, a, 5, len, t, { amp: .26, sp: 8, seed: s, bend: .1 }); const S = tube(q, [w, w * 1.15, w * 1.1, w * .9, w * .55, 0]); cel(g, S, C2, { k: 13 }); const z = q[3]; cel(g, tube([z, [q[4][0] + 16, q[4][1] + 18], [q[5][0] + 34, q[5][1] + 10]], [w * .6, w * .4, 0]), C2, { k: 8 }); };
  tail(-6, -28, wa + .15, 34, 52, C(LIN), 0); tail(-16, -26, wa - .22, 32, 58, ct, 1);
  const leg = (h, l, f, C2, B2) => { const k = add(h, l[0], 98), a = add(k, l[1], 100); cel(g, tube([h, k, a], [24, 18, 12]), C2, { k: 9 }); g.save(); g.translate(...a); g.rotate(f * D); cel(g, poly([[-14, -30], [14, -30], [20, -6], [66, 10], [62, 14], [-16, 14], [-12, -4]]), B2, { k: 7, h: 2 }); g.restore(); cel(g, poly([add(k, l[1] + 100, 15), add(k, l[1] - 100, 20), add(k, l[1], 34)]), B2, { k: 5, h: 2 }); };
  const claw = (q, a, k, open, C2) => { g.save(); g.translate(...q); g.rotate(-a * D + PI / 2); g.scale(k, k); if (open) { for (let i = 0; i < 4; i++) cel(g, tube([[8, -10 + i * 7], [26, -20 + i * 13], [38, -22 + i * 14], [58, -14 + i * 10]], [6.5, 6, 4.5, 0]), C2, { k: 3, h: 1.6 }); cel(g, tube([[0, 8], [10, 24], [30, 30]], [7, 6, 0]), C2, { k: 3 }); cel(g, spline([[-12, -14], [12, -16], [18, 0], [12, 15], [-12, 13]]), C2, { k: 6, h: 2 }); } else { cel(g, poly([[-12, -15], [10, -18], [26, -14], [32, 0], [26, 14], [8, 18], [-12, 14]]), C2, { k: 7, h: 3 }); for (let i = 0; i < 3; i++) line(g, curve([14, -8 + i * 8], [28, -7 + i * 7]), C2.l, .8); } g.restore(); };
  const arm = (s, a, k, open, C2, I2, held) => { const el = add(s, a[0], 84), w = add(el, a[1], 70 + 10 * k), h = add(w, a[1], 18 * k); if (held) held(h, a[1]); cel(g, tube([s, el, w], [26, 18, 15]), C2, { k: 10 }); const n = dir(a[1] + 90), q = add(el, a[1], 22), r = add(w, a[1], 6); cel(g, poly([[q[0] - n[0] * 14, q[1] - n[1] * 14], [r[0] - n[0] * 26, r[1] - n[1] * 26], r, [r[0] + n[0] * 26, r[1] + n[1] * 26], [q[0] + n[0] * 14, q[1] + n[1] * 14]]), C2, { k: 9 }); claw(h, a[1], k, open, I2); cel(g, poly([add(el, a[1] + 180, 26), add(el, a[1] + 90, 17), add(el, a[1], 16), add(el, a[1] - 90, 17)]), I2, { k: 5, h: 2 }); return h; };
  const s1 = T(-26, -114), s2 = T(36, -114), staff = o.staff !== 0 ? (h => { J.cone = snuffer(g, h, p.st, o.sk || 1, { glow: o.sg }); }) : null;
  J.h2 = arm(s2, p.a2, p.fs2, p.open2, far(COAT), far(IRON), o.staffHand === 2 ? staff : null);
  leg([18, 0], p.l2, p.f2, far('#231b48'), far(IRON)); leg([-12, 0], p.l1, p.f1, C('#231b48'), ir);
  // collar spikes behind the head
  cel(g, poly([T(-34, -122), T(-74, -190), T(-10, -146)]), C(LIN), { k: 9 }); cel(g, poly([T(30, -130), T(62, -186), T(48, -118)]), C(LIN), { k: 9 });
  // torso
  cel(g, spline([[-26, 10], [-28, -30], [-46, -86], [-36, -124], [0, -134], [36, -128], [50, -92], [28, -34], [28, 10]].map(q => T(...q))), ct, { k: 15, h: 3, in: g => { g.fillStyle = C(LIN).f; g.fill(poly([T(16, -132), T(38, -126), T(28, -30), T(18, -30)])); g.strokeStyle = ct.s; g.lineWidth = 2.2 * lwOf(g); g.stroke(curve(T(-30, -70), T(-10, -60), T(12, -66))); } });
  for (let i = 0; i < 3; i++) cel(g, circ(...T(12 - i * 1.5, -96 + i * 24), 5), C(GOLD), { k: 2, rim: 0, lw: .8 });
  cel(g, tube([T(-30, -28), T(0, -22), T(30, -30)], [9, 10, 9]), ir, { k: 5, h: 2 });
  // front tails
  tail(...T(-14, -16), Math.PI / 2 + .25 - p.wx * .45, 24, 40, ct, 2); tail(...T(20, -16), Math.PI / 2 - .1 - p.wx * .4, 19, 38, C(LIN), 3);
  // wax mantle
  const dr = [[-62, -92], [-54, -58], [-44, -90], [-30, -40], [-18, -88], [-2, -62], [10, -92], [24, -52], [36, -94], [50, -74], [60, -102]].map((q, i) => T(q[0], q[1])); const mt = new Path2D(); const q0 = T(-58, -118); mt.moveTo(...q0); dr.forEach((q, i) => { const pr = i ? dr[i - 1] : q0; mt.bezierCurveTo(pr[0] + (i % 2 ? -4 : 5), lerp(pr[1], q[1], .6), q[0] - 7, lerp(pr[1], q[1], .5), ...q); }); mt.quadraticCurveTo(...T(58, -130), ...T(34, -138)); mt.quadraticCurveTo(...T(0, -150), ...T(-34, -138)); mt.quadraticCurveTo(...T(-58, -134), ...q0); mt.closePath(); cel(g, mt, C(WAX), { k: 9, h: 3 });
  const nb = T(4, -142); g.save(); g.translate(...nb); g.rotate((p.lean * .4 + p.hd) * D); g.translate(4, -36); g.scale(.38, .38); duskHead(g, { ...p, t, flame: o.flame, smoke: o.smoke }); g.restore(); J.head = [nb[0], nb[1] - 36];
  J.h1 = arm(s1, p.a1, p.fs1, p.open1, ct, ir, o.staffHand === 2 ? null : staff);
  out(); return J;
}
// world position of a point returned by a rig
export const wpt = (p, q) => { const r = rot(q[0], q[1], (p.rot || 0) * D); return [p.x + r[0] * p.s * (p.dir || 1), p.y + r[1] * p.s]; };
