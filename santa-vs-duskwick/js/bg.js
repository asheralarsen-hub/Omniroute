// Painted plates (once, at load) + the living lights of the village.
import { mkc, rng, hash, lerp, clamp, TAU, PI, c, e, both, xf, al, mix, W, H, seg } from './eng.js';
const lin = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([k, v]) => q.addColorStop(k, v)); return q; };
const soft = (g, x, y, r, colr, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, al(colr, a)); q.addColorStop(.55, al(colr, a * .42)); q.addColorStop(1, al(colr, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
function cloud(g, x, y, w, h, R, lit, body, sh, n = 26) { // airbrushed cumulus
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, r = h * (.35 + R() * .5) * (1 - Math.abs(u) * .55); soft(g, x + u * w, y - R() * h * .35 * (1 - Math.abs(u)), r, sh, .30); }
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, r = h * (.28 + R() * .4) * (1 - Math.abs(u) * .6); soft(g, x + u * w * .95, y - h * .18 - R() * h * .4 * (1 - Math.abs(u)), r, body, .42); }
  for (let i = 0; i < n * .7; i++) { const u = R() * 2 - 1, r = h * (.12 + R() * .2) * (1 - Math.abs(u) * .6); soft(g, x + u * w * .85, y - h * .42 - R() * h * .4 * (1 - Math.abs(u)), r, lit, .55); }
}
const PAL = {
  night: { sky: [[0, '#070a26'], [.35, '#141c56'], [.7, '#2c3a86'], [1, '#6a63b8']], star: 1, hill: ['#3a4490', '#28306e', '#1c2256'], snow: '#a9b8ee', snowS: '#5863b0', wall: ['#4a3a63', '#3c3f70', '#53405c', '#364a72'], timber: '#1d1838', pane: '#141437', pine: ['#1d3560', '#142850'], lit: '#c8dcff', cl: ['#9fb4f0', '#4a58a8', '#232c6c'] },
  dark: { sky: [[0, '#020208'], [.5, '#070816'], [1, '#121430']], star: 0, hill: ['#0e1028', '#0a0c20', '#070818'], snow: '#2a2f58', snowS: '#14172f', wall: ['#15122a', '#13152e', '#181328', '#11182e'], timber: '#070611', pane: '#05050f', pine: ['#0a1022', '#070b1a'], lit: '#3a4478', cl: ['#262c54', '#12152e', '#080a18'] },
  dawn: { sky: [[0, '#3f5fb0'], [.35, '#9a86c8'], [.62, '#f29aa0'], [.84, '#ffc078'], [1, '#ffe9a8']], star: 0, hill: ['#c98aa8', '#a06a9c', '#7c5590'], snow: '#ffe6d8', snowS: '#b48cc0', wall: ['#a85c58', '#8c6a86', '#b87858', '#7a6a94'], timber: '#4a2c44', pane: '#ffd98a', pine: ['#4c5f7c', '#3a4c68'], lit: '#fff6e0', cl: ['#fff0d8', '#ffc0a0', '#c88cb0'] },
};
export const HOUSES = []; { const R = rng(7); // near row (z=1) and mid row (z=.62)
  for (const z of [.62, 1]) for (const s of [-1, 1]) { let x = z === 1 ? 560 : 330; for (let i = 0; i < (z === 1 ? 5 : 7); i++) { const w = (z === 1 ? 330 : 210) * (.85 + R() * .35), h = (z === 1 ? 300 : 210) * (.8 + R() * .5); HOUSES.push({ z, x: s * (x + w / 2), w, h, rf: w * (.55 + R() * .25), k: Math.floor(R() * 4), id: HOUSES.length, ch: R() > .4 ? (R() > .5 ? .28 : -.28) : 0 }); x += w * (1.05 + R() * .25); } } }
const GX = 3000, GY = 1500, GO = 1180; // plate size, ground line inside the plate
function house(g, h, P, R) {
  const x = GX / 2 + h.x, y = GO + (h.z === 1 ? 24 : 0), w = h.w, H0 = h.h, rf = h.rf, wc = P.wall[h.k];
  g.fillStyle = lin(g, 0, y - H0, 0, y, [[0, wc], [1, mix(wc, P.timber, .45)]]); g.fillRect(x - w / 2, y - H0, w, H0);
  g.beginPath(); g.moveTo(x - w / 2, y - H0); g.lineTo(x, y - H0 - rf); g.lineTo(x + w / 2, y - H0); g.fill();
  g.save(); g.beginPath(); g.rect(x - w / 2, y - H0 - rf, w, H0 + rf); g.clip(); soft(g, x + w * .4, y - H0 * .3, w * .6, P.timber, .5); soft(g, x - w * .5, y - H0, w * .6, P.lit, .14); g.restore();
  g.fillStyle = P.timber; const b = w * .035; for (const u of [-.5, -.17, .17, .47]) g.fillRect(x + u * w, y - H0, b, H0); g.fillRect(x - w / 2, y - H0 - b, w, b * 1.4); g.fillRect(x - w / 2, y - H0 * .5, w, b);
  if (h.ch) { const cx = x + h.ch * w; g.fillStyle = mix(wc, P.timber, .6); g.fillRect(cx - w * .06, y - H0 - rf * .95, w * .12, rf * .7); g.fillStyle = P.snow; g.beginPath(); g.ellipse(cx, y - H0 - rf * .95, w * .085, w * .045, 0, 0, TAU); g.fill(); }
  // snow roof with an uneven, dripping lower edge
  const o = w * .09, th = w * .1; g.fillStyle = lin(g, x - w / 2, y - H0 - rf, x + w / 2, y - H0, [[0, P.snow], [.5, P.snow], [.52, P.snowS], [1, mix(P.snowS, P.snow, .3)]]);
  g.beginPath(); g.moveTo(x - w / 2 - o, y - H0 + o * .6); g.quadraticCurveTo(x - w * .25, y - H0 - rf * .62 - th, x, y - H0 - rf - th); g.quadraticCurveTo(x + w * .25, y - H0 - rf * .62 - th, x + w / 2 + o, y - H0 + o * .6);
  for (let i = 0; i <= 10; i++) { const k = i / 10, s = k < .5 ? 1 - k * 2 : k * 2 - 1, X = x + (w / 2 + o) * (1 - 2 * k), Y = y - H0 + o * .6 - (rf + o * .6) * (1 - s) + th * (.35 + .6 * ((i % 2) ? R() : .2)); g.lineTo(X, Y); } g.closePath(); g.fill();
  for (const q of wins(h)) { g.fillStyle = P.timber; g.fillRect(x + q[0] - q[2] / 2 - 5, y + q[1] - q[3] / 2 - 5, q[2] + 10, q[3] + 10); g.fillStyle = P.pane; g.fillRect(x + q[0] - q[2] / 2, y + q[1] - q[3] / 2, q[2], q[3]); g.fillStyle = P.timber; g.fillRect(x + q[0] - 1.5, y + q[1] - q[3] / 2, 3, q[3]); g.fillRect(x + q[0] - q[2] / 2, y + q[1] - 1.5, q[2], 3); g.fillStyle = P.snow; g.beginPath(); g.ellipse(x + q[0], y + q[1] + q[3] / 2 + 3, q[2] * .62, 6, 0, 0, TAU); g.fill(); }
  g.fillStyle = P.snow; g.beginPath(); g.ellipse(x, y + 4, w * .62, w * .06, 0, 0, TAU); g.fill();
}
const wins = h => { const a = [], s = h.w / 330; for (const u of [-.33, 0, .33]) a.push([u * h.w, -h.h * .75, 44 * s, 58 * s]); a.push([-.33 * h.w, -h.h * .25, 44 * s, 58 * s], [.33 * h.w, -h.h * .25, 44 * s, 58 * s], [0, -h.h - h.rf * .35, 34 * s, 40 * s]); return a; };
function pine(g, x, y, h, P, R) { for (let i = 0; i < 5; i++) { const k = i / 5, w = h * .36 * (1 - k * .8), Y = y - h * k * .82; g.fillStyle = lin(g, x - w, 0, x + w, 0, [[0, mix(P.pine[0], P.lit, .12)], [1, P.pine[1]]]); g.beginPath(); g.moveTo(x, Y - h * .34); g.lineTo(x + w, Y); g.quadraticCurveTo(x, Y + h * .05, x - w, Y); g.fill(); g.fillStyle = al(P.snow, .85); g.beginPath(); g.moveTo(x, Y - h * .34); g.quadraticCurveTo(x - w * .3, Y - h * .1, x - w, Y); g.quadraticCurveTo(x - w * .5, Y - h * .05, x - w * .3, Y - h * .07); g.quadraticCurveTo(x - w * .05, Y - h * .12, x + w * .15, Y - h * .16); g.fill(); } }
export const TREE_H = 820, TREE_TOP = 742;
function bigTree(g, P, R) { const x = GX / 2, y = GO + 10, h = TREE_H; for (let i = 0; i < 8; i++) { const k = i / 8, w = 270 * (1 - k * .86), Y = y - 60 - (h - 60) * k * .86; g.fillStyle = lin(g, x - w, 0, x + w, 0, [[0, mix(P.pine[0], P.lit, .1)], [.6, P.pine[1]], [1, mix(P.pine[1], '#000008', .4)]]); g.beginPath(); g.moveTo(x, Y - 190 * (1 - k * .4)); const n = 7; for (let j = 0; j <= n; j++) { const u = 1 - 2 * j / n; g.lineTo(x + w * u, Y + 26 * (1 - u * u) + (j % 2 ? 16 : -6)); } g.fill(); g.fillStyle = al(P.snow, .7); for (let j = 0; j < 4; j++) { const u = -.85 + j * .45 + R() * .1; g.beginPath(); g.ellipse(x + w * u * .8, Y + 4 - Math.abs(u) * 6 - 20 * (1 - Math.abs(u)), w * .13, 8 * (1 - k * .5), u * .5, 0, TAU); g.fill(); } } g.fillStyle = P.timber; g.fillRect(x - 26, y - 44, 52, 48); }
export const V = {};
export function paint() {
  for (const m of ['night', 'dark', 'dawn']) {
    const P = PAL[m], R = rng(31), L = V[m] = {};
    const sky = L.sky = mkc(W + 200, 1500), s = sky.getContext('2d'); s.fillStyle = lin(s, 0, 0, 0, 1300, P.sky); s.fillRect(0, 0, W + 200, 1500);
    if (P.star) for (let i = 0; i < 520; i++) { const y = R() ** 1.4 * 1000, r = R() ** 5 * 2.6 + .7; s.fillStyle = `rgba(225,235,255,${.35 + R() * .6})`; s.beginPath(); s.arc(R() * 2120, y, r, 0, TAU); s.fill(); }
    for (let i = 0; i < 9; i++) cloud(s, R() * 2100, 640 + R() * 480, 260 + R() * 260, 90 + R() * 70, R, ...P.cl);
    if (m === 'dawn') { soft(s, 1690, 640, 900, '#fff0b0', .9); soft(s, 1690, 640, 330, '#fffbe8', 1); s.fillStyle = '#fffdf2'; s.beginPath(); s.arc(1690, 640, 104, 0, TAU); s.fill(); }
    const far = L.far = mkc(GX, GY), f = far.getContext('2d'); P.hill.forEach((q, i) => { f.fillStyle = lin(f, 0, GO - 460 + i * 130, 0, GO + 60, [[0, mix(q, P.snow, .5)], [.45, q], [1, mix(q, P.snowS, .35)]]); f.beginPath(); f.moveTo(0, GY); let x = 0; const base = GO - 330 + i * 120; f.lineTo(0, base); while (x < GX) { const w = 160 + R() * 240, u = 70 + R() * (190 - i * 50); f.lineTo(x + w * .5, base - u); f.lineTo(x + w, base + R() * 20); x += w; } f.lineTo(GX, GY); f.fill(); });
    for (let i = 0; i < 70; i++) pine(f, R() * GX, GO + 10 + R() * 14, 70 + R() * 90, P, R);
    const mid = L.mid = mkc(GX, GY), d = mid.getContext('2d'); d.fillStyle = lin(d, 0, GO - 20, 0, GY, [[0, P.snow], [.35, mix(P.snow, P.snowS, .6)], [1, P.snowS]]); d.fillRect(0, GO - 4, GX, GY); HOUSES.filter(h => h.z < 1).forEach(h => house(d, h, P, R)); for (let i = 0; i < 12; i++) { const x = R() * GX; if (Math.abs(x - GX / 2) > 380) pine(d, x, GO + 14, 150 + R() * 120, P, R); } bigTree(d, P, R);
    const near = L.near = mkc(GX, GY), n = near.getContext('2d'); n.fillStyle = lin(n, 0, GO + 10, 0, GY, [[0, P.snow], [.25, mix(P.snow, P.snowS, .45)], [1, P.snowS]]); n.beginPath(); n.moveTo(0, GY); n.lineTo(0, GO + 20); for (let x = 0; x <= GX; x += 60) n.lineTo(x, GO + 22 + Math.sin(x * .006) * 9 + Math.sin(x * .021) * 4); n.lineTo(GX, GY); n.fill();
    for (let i = 0; i < 60; i++) { const x = R() * GX, y = GO + 50 + R() * 260; n.fillStyle = al(R() > .5 ? P.snowS : P.lit, .22); n.beginPath(); n.ellipse(x, y, 60 + R() * 160, 4 + R() * 9, 0, 0, TAU); n.fill(); } HOUSES.filter(h => h.z === 1).forEach(h => house(n, h, P, R));
  }
  for (const m in V) { V[m].occ = {}; for (const k of ['far', 'mid', 'near']) { const q = V[m].occ[k] = mkc(GX / 3, GY / 3), g = q.getContext('2d'); g.drawImage(V[m][k], 0, 0, GX / 3, GY / 3); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, GX, GY); } }
  // cloud seas for the fight in the sky
  for (const [k, P] of [['nightC', PAL.night], ['dawnC', PAL.dawn]]) { const L = V[k] = [], R = rng(5); for (let j = 0; j < 3; j++) { const q = mkc(2600, 620), g = q.getContext('2d'), N = 5 + j, ph = R() * 9, top = x => 250 - 130 * Math.abs(Math.sin(x / 2600 * PI * N + ph)) ** 1.6 - 34 * Math.sin(x / 2600 * TAU * 3 + ph), balls = []; for (let i = 0; i < 420; i++) { const x = R() * 2600, d = R() ** 1.3; balls.push([x, top(x) + 30 + d * 330, 34 + R() * 52 + d * 60, d]); } balls.sort((a, b) => a[1] - b[1]); const sh = [[P.cl[1], P.cl[0], 0], [P.cl[2], P.cl[1], .35]]; for (const [x, y, r, d] of balls) for (const X of [x - 2600, x, x + 2600]) { if (X < -r || X > 2600 + r) continue; const b = mix(P.cl[1], P.cl[2], d * .9), l = mix(mix(P.cl[0], '#ffffff', k === 'dawnC' ? .3 : .12), P.cl[1], Math.min(1, d * 1.5)), f = g.createRadialGradient(X - r * .3, y - r * .45, r * .1, X, y, r); f.addColorStop(0, l); f.addColorStop(.5, mix(l, b, .45)); f.addColorStop(.93, b); f.addColorStop(1, al(b, 0)); g.fillStyle = f; g.beginPath(); g.arc(X, y, r, 0, TAU); g.fill(); } g.globalCompositeOperation = 'destination-over'; g.fillStyle = P.cl[2]; g.fillRect(0, 430, 2600, 190); L.push(q); } }
}
// draw a plate with parallax. World: ground y=0, x=0 is the great tree
const plate = (im, x, y, z, p, a = 1) => { c.save(); c.globalAlpha *= a; c.translate(W / 2, H / 2); const s = 1 + (z - 1) * p; c.scale(s, s); c.translate(-x * p - GX / 2, -GO - y * lerp(.25, 1, p)); c.drawImage(im, 0, 0); c.restore(); };
const layer = (x, y, z, p, fn) => { const s = 1 + (z - 1) * p; xf(g => { g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-x * p, -y * lerp(.25, 1, p)); }, fn); };
const BULB = ['#ff5a4a', '#ffd24a', '#5ae08a', '#58b4ff', '#ff8ad8'];
// on(id) -> 0..1 how lit house id is; tree 0..1; warm = candle mode (only small flames)
export function village(m, C, o = {}) {
  const { x = 0, y = -300, z = 1, t = 0, on = () => 1, tree = 1, blend = 0, m2, candle = null, sx = 0, sy = 0, sky = 1 } = { ...C, ...o }, L = V[m], B = m2 && blend > 0 ? V[m2] : null;
  c.save(); e.save(); c.translate(sx, sy); e.translate(sx, sy);
  if (sky) { const yy = clamp(-300 - y * .12 - 60, -400, 0); c.drawImage(L.sky, -100 - x * .02, yy); if (B) { c.globalAlpha = blend; c.drawImage(B.sky, -100 - x * .02, yy); c.globalAlpha = 1; } if (m === 'night' && !o.nomoon) moon(1420 - x * .03, 250 - y * .1 - 40, 105); if (o.behind) o.behind(); }
  const pl = (k, p) => { plate(L[k], x, y, z, p); if (B) plate(B[k], x, y, z, p, blend); const s = 1 + (z - 1) * p; e.save(); e.translate(W / 2, H / 2); e.scale(s, s); e.translate(-x * p - GX / 2, -GO - y * lerp(.25, 1, p)); e.drawImage(L.occ[k], 0, 0, GX, GY); e.restore(); };
  pl('far', .35);
  pl('mid', .62); layer(x, y, z, .62, () => { HOUSES.filter(h => h.z < 1).forEach(h => lights(h, on(h.id), t, candle)); treeLights(tree, t); if (o.onTree) o.onTree(); });
  if (o.midfx) o.midfx();
  if (!o.nonear) { pl('near', 1); layer(x, y, z, 1, () => HOUSES.filter(h => h.z === 1).forEach(h => lights(h, on(h.id), t, candle))); }
  c.restore(); e.restore();
}
export const treePt = (x, y, z, p) => { const s = 1 + (z - 1) * .62; return [W / 2 + s * (p[0] - x * .62), H / 2 + s * (p[1] - y * lerp(.25, 1, .62))]; };
function lights(h, k, t, candle) {
  const y0 = h.z === 1 ? 24 : 0; if (k > .01 && !candle) {
    wins(h).forEach((q, i) => both(g => { g.fillStyle = g === e ? al('#ff9a30', .55 * k) : al('#ffc45e', k); g.fillRect(h.x + q[0] - q[2] / 2, y0 + q[1] - q[3] / 2, q[2], q[3]); if (g === c) { g.fillStyle = al('#fff0b8', .75 * k); g.fillRect(h.x + q[0] - q[2] * .3, y0 + q[1], q[2] * .6, q[3] * .42); g.fillStyle = al('#3a2038', k); g.fillRect(h.x + q[0] - 1.5, y0 + q[1] - q[3] / 2, 3, q[3]); g.fillRect(h.x + q[0] - q[2] / 2, y0 + q[1] - 1.5, q[2], 3); } }));
    const n = h.z === 1 ? 13 : 9, o = h.w * .09; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, X = h.x + u * (h.w / 2 + o), Y = y0 - h.h - h.rf * (1 - Math.abs(u)) + 16 + 7 * Math.abs(Math.sin(i * 1.6)), tw = .6 + .4 * Math.sin(t * 5 + i * 2.1 + h.id); const q = BULB[i % 5]; both(g => { g.fillStyle = al(q, k * tw); g.beginPath(); g.arc(X, Y, (g === e ? 9 : 5.5) * h.z ** .5, 0, TAU); g.fill(); }); }
  }
  if (candle) wins(h).slice(0, 5).forEach((q, i) => { const a = candle(h.id, i); if (a > .01) flame(h.x + q[0], y0 + q[1] + q[3] * .36, .22 * h.w / 330 * 2.2, t + i + h.id, a, q); });
}
export function flame(x, y, s, t, a = 1, win) { // a small warm candle
  both(g => { if (win) { g.fillStyle = al('#ff9a3a', (g === e ? .28 : .5) * a); g.fillRect(x - win[2] / 2, y - win[3] * .86, win[2], win[3]); } const w = Math.sin(t * 9) * 3 + Math.sin(t * 23) * 1.5; g.save(); g.translate(x, y); g.scale(s, s); if (g === c) { g.fillStyle = al('#fff0dc', a); g.fillRect(-7, -4, 14, 40); }
    g.fillStyle = al('#ff9a2e', a); g.beginPath(); g.moveTo(0, 2); g.bezierCurveTo(-20, -8, -12, -34, w, -62); g.bezierCurveTo(12, -34, 20, -8, 0, 2); g.fill(); g.fillStyle = al('#fff3b0', a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-9, -8, -6, -20, w * .5, -36); g.bezierCurveTo(6, -20, 9, -8, 0, 0); g.fill(); if (g === e) { g.fillStyle = al('#ff8a20', .35 * a); g.beginPath(); g.arc(0, -24, 60, 0, TAU); g.fill(); } g.restore(); });
}
function treeLights(k, t) { if (k <= .01) return; const R = rng(77), n = 120; for (let i = 0; i < n; i++) { const v = R(), y = -70 - v * (TREE_H - 130), w = 250 * (1 - v * .88), x = (R() * 2 - 1) * w, q = BULB[i % 5], tw = .55 + .45 * Math.sin(t * 4 + i * 1.7); both(g => { g.fillStyle = al(q, k * tw); g.beginPath(); g.arc(x, y + 24 * (1 - (x / w) ** 2), g === e ? 9 : 5.5, 0, TAU); g.fill(); }); } both(g => star(g, 0, -TREE_TOP - 22, 50, k)); }
export function star(g, x, y, r, k = 1, colr = '#ffe27a') { g.fillStyle = al(colr, k); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); if (g === c) { g.fillStyle = al('#fffbe0', k); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = (i % 2 ? r * .45 : r) * .55; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); } }
export function moon(x, y, r, k = 1) { both(g => { if (g === e) { g.fillStyle = al('#8fa8ff', .5 * k); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); return; } g.save(); g.globalAlpha = k; g.fillStyle = '#e8eeff'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.clip(); g.fillStyle = 'rgba(150,165,225,.55)'; for (const [a, b, q] of [[-.3, -.2, .3], [.25, .1, .22], [-.1, .45, .25], [.4, -.45, .14], [-.55, .3, .13]]) { g.beginPath(); g.arc(x + a * r, y + b * r, q * r, 0, TAU); g.fill(); } g.restore(); }); }
export function clouds(k, x, y, o = {}) { // cloud sea, 3 parallax layers; y = horizon on screen
  const L = V[k]; L.forEach((im, j) => { const p = [.25, .55, 1.1][j], s = [.75, 1, 1.45][j], w = Math.floor(2600 * s); let X = -(((x * p) % w) + w) % w; for (; X < W; X += w) c.drawImage(im, X, y + [-60, 20, 90][j] - (o.dy || 0) * p * .2, w + 1, 620 * s); });
}
export function snow(t, o = {}) { // three depths, wraps, drifts with the wind
  const { n = 170, wx = 60, vy = 130, a = .8, x = 0, y = 0, colr = '#eef3ff', big = 1 } = o; c.fillStyle = colr;
  for (let i = 0; i < n; i++) { const d = .35 + hash(i, 3) ** 2 * 1.5, X = ((hash(i, 1) * 2200 + t * wx * d + Math.sin(t * 1.3 + i) * 22 - x * d) % 2200 + 2200) % 2200 - 140, Y = ((hash(i, 2) * 1240 + t * vy * d - y * d) % 1240 + 1240) % 1240 - 80; c.globalAlpha = a * (.4 + .5 * Math.min(1, d)); c.beginPath(); c.ellipse(X, Y, 3.1 * d * big, 3.1 * d * big + Math.abs(vy) * d * .006, Math.atan2(-wx, vy), 0, TAU); c.fill(); } c.globalAlpha = 1;
}
export function sky(m, y = 0, x = 0) { c.drawImage(V[m].sky, -100 - x, y); }
