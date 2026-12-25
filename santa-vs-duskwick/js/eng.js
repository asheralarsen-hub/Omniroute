// Engine: canvases, maths, cel shading, tubes and cloth. Everything is a pure function of time.
export const W = 1920, H = 1080, ES = 1 / 3;
export const cv = document.getElementById('c'); cv.width = W; cv.height = H;
export const c = cv.getContext('2d', { alpha: false });
export const mkc = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
const ecv = mkc(W * ES, H * ES); export const e = ecv.getContext('2d', { alpha: false });
const b1 = mkc(320, 180), b2 = mkc(160, 90), b1x = b1.getContext('2d'), b2x = b2.getContext('2d');

export const PI = Math.PI, TAU = PI * 2, D = PI / 180;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = t => t * t * (3 - 2 * t), eo = t => 1 - (1 - t) ** 3, ei = t => t * t * t, eo5 = t => 1 - (1 - t) ** 5;
export const eio = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
export const back = (t, s = 1.7) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
export const hash = (n, m = 0) => { let h = Math.imul((n | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((m | 0) + 0x7F4A7C15, 0xC2B2AE35); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; h = Math.imul(h, 0x297A2D39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
export const rng = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const on2 = t => Math.floor(t * 12 + 1e-6) / 12, on3 = t => Math.floor(t * 8 + 1e-6) / 8;
export const vn = (x, s = 0) => { const i = Math.floor(x), f = ss(x - i); return lerp(hash(i, s), hash(i + 1, s), f) * 2 - 1; };

// ---- colour
export const hex = h => h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h.match(/[\d.]+/g).slice(0, 3).map(Number);
export const rgb = (a, al = 1) => `rgba(${a.map(v => Math.round(clamp(v, 0, 255))).join(',')},${al})`;
export const mix = (a, b, k) => { a = hex(a); b = hex(b); return rgb(a.map((v, i) => lerp(v, b[i], k))); };
export const al = (h, a) => rgb(hex(h), a);
const mul = (h, m) => rgb(hex(h).map((v, i) => v * m[i]));
export const LIGHTS = {
  night: { lit: [.80, .84, 1.0], sh: [.40, .38, .66], line: [.16, .13, .30], rim: '#8fd8ff', L: [-.7, -.7] },
  warm: { lit: [1, .95, .84], sh: [.60, .40, .50], line: [.26, .12, .20], rim: '#ffc46a', L: [.75, -.6] },
  day: { lit: [1, 1, 1], sh: [.66, .60, .80], line: [.22, .16, .28], rim: '#ffffff', L: [-.6, -.8] },
  gold: { lit: [1.06, 1.0, .86], sh: [.86, .50, .34], line: [.40, .14, .08], rim: '#fff3b0', L: [.2, -.95] },
  dark: { lit: [.40, .42, .62], sh: [.17, .17, .32], line: [.06, .05, .14], rim: '#6fa8ff', L: [-.5, -.8] },
  ember: { lit: [.86, .66, .50], sh: [.30, .20, .34], line: [.12, .06, .12], rim: '#ffb050', L: [.85, .2] },
  dawn: { lit: [1.02, .94, .86], sh: [.72, .54, .70], line: [.28, .14, .26], rim: '#ffe0a0', L: [.7, -.6] },
};
const pc = new Map();
export function col(base, light) { // -> {f,s,h,l}
  const k = base + light; let v = pc.get(k); if (v) return v;
  const T = LIGHTS[light], f = mul(base, T.lit); v = { f, s: mul(base, T.sh), h: mix(f, '#ffffff', .42), l: mul(mix(base, '#806070', .25), T.line.map(q => q * 1.7)), rim: T.rim };
  pc.set(k, v); return v;
}
// ---- state for silhouettes
export const ST = { sil: null, light: 'night', L: [-.7, -.7] };
export const withSil = (s, fn) => { const o = ST.sil; ST.sil = s; try { fn(); } finally { ST.sil = o; } };

// ---- camera, dual canvas
let gs = [c, e];
export const both = fn => { fn(c); fn(e); };
export function cam(o, fn) {
  const { x = 0, y = 0, z = 1, r = 0, sx = 0, sy = 0 } = o;
  for (const g of gs) { g.save(); g.translate(W / 2 + sx, H / 2 + sy); g.rotate(r); g.scale(z, z); g.translate(-x, -y); }
  fn(); for (const g of gs) g.restore();
}
export const xf = (fn0, fn) => { for (const g of gs) { g.save(); fn0(g); } fn(); for (const g of gs) g.restore(); };
export const shake = (t, amp, f = 24, s = 0) => { const k = Math.floor(t * f + 1e-6); return { sx: (hash(k, 11 + s) - .5) * 2 * amp, sy: (hash(k, 23 + s) - .5) * 2 * amp }; };
export function begin(bg = '#000') { for (const g of gs) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; } c.fillStyle = bg; c.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H); e.setTransform(ES, 0, 0, ES, 0, 0); ST.sil = null; }
export const POST = { bloom: 1, vig: .35, tint: null, flash: 0, flashc: '#fff', mono: 0 };
let vigc;
export function finish() {
  if (POST.bloom > 0) {
    b1x.globalCompositeOperation = 'copy'; b1x.filter = 'blur(3px)'; b1x.drawImage(ecv, 0, 0, 320, 180);
    b2x.globalCompositeOperation = 'copy'; b2x.filter = 'blur(7px)'; b2x.drawImage(ecv, 0, 0, 160, 90);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.globalCompositeOperation = 'screen';
    c.globalAlpha = clamp(.85 * POST.bloom); c.drawImage(b1, 0, 0, W, H); c.globalAlpha = clamp(.95 * POST.bloom); c.drawImage(b2, 0, 0, W, H); c.restore();
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  if (POST.tint) { c.globalCompositeOperation = POST.tint[2] || 'soft-light'; c.globalAlpha = POST.tint[1]; c.fillStyle = POST.tint[0]; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
  if (POST.vig > 0) {
    if (!vigc) { vigc = mkc(W / 4, H / 4); const g = vigc.getContext('2d'), q = g.createRadialGradient(W / 8, H / 8, H * .13, W / 8, H / 8, W * .155); q.addColorStop(0, 'rgba(8,4,24,0)'); q.addColorStop(1, 'rgba(8,4,24,.85)'); g.fillStyle = q; g.fillRect(0, 0, W / 4, H / 4); }
    c.globalAlpha = POST.vig; c.drawImage(vigc, 0, 0, W, H);
  }
  if (POST.flash > 0) { c.globalAlpha = clamp(POST.flash); c.fillStyle = POST.flashc; c.fillRect(0, 0, W, H); }
  c.restore();
}

// ---- paths
export const px = g => { const m = g.getTransform(); return Math.hypot(m.a, m.b) / (g === e ? ES : 1); };
export const lwOf = g => { const s = px(g); return (1.5 + 1.35 * Math.min(s, 3.2)) / s; };
export const poly = (pts, closed = true) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };
export function spline(pts, closed = true, k = .5) {
  const p = new Path2D(), n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]; p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), d = at(i + 1), f = at(i + 2), s = k / 3 * 2; p.bezierCurveTo(b[0] + (d[0] - a[0]) * s / 2, b[1] + (d[1] - a[1]) * s / 2, d[0] - (f[0] - b[0]) * s / 2, d[1] - (f[1] - b[1]) * s / 2, d[0], d[1]); }
  if (closed) p.closePath(); return p;
}
export function samp(pts, n = 7) { // catmull-rom samples
  const o = [], N = pts.length, at = i => pts[clamp(i, 0, N - 1)];
  for (let i = 0; i < N - 1; i++) { const a = at(i - 1), b = at(i), d = at(i + 1), f = at(i + 2); for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(k => .5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - f[k]) * t2 + (3 * b[k] - a[k] - 3 * d[k] + f[k]) * t3)).concat(i + t)); } }
  o.push([...at(N - 1), N - 1]); return o;
}
export function tube(pts, rad, o = {}) { // smooth limb with varying radius; o.bump = scallops (fur); o.cap0/1 = round ends
  const S = samp(pts, o.n || 7), A = [], B = [], { cap0 = 1, cap1 = 1, bump = 0, bf = 1, seed = 0 } = o; let len = 0;
  S.forEach((q, i) => {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = Math.floor(q[2]), f = q[2] - k;
    if (i) len += Math.hypot(q[0] - S[i - 1][0], q[1] - S[i - 1][1]);
    let r = lerp(rad[k], rad[Math.min(k + 1, rad.length - 1)], f); const nx = -dy / l, ny = dx / l;
    const ba = bump ? 1 + bump * (Math.abs(Math.sin(len * bf / r + seed)) - .5) : 1, bb = bump ? 1 + bump * (Math.abs(Math.sin(len * bf / r + seed + 1.3)) - .5) : 1;
    A.push([q[0] + nx * r * ba, q[1] + ny * r * ba]); B.push([q[0] - nx * r * bb, q[1] - ny * r * bb]);
  });
  const p = new Path2D(), n = S.length - 1, ang = (a, b) => Math.atan2(S[b][1] - S[a][1], S[b][0] - S[a][0]);
  const cap = (q, a, r) => { for (let i = 1; i < 8; i++) { const t = a - PI * i / 8, rr = r * (bump ? 1 + bump * (Math.abs(Math.sin(i * 1.18)) - .5) : 1); p.lineTo(q[0] + Math.cos(t) * rr, q[1] + Math.sin(t) * rr); } };
  A.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]));
  const rE = rad[rad.length - 1]; if (cap1 && rE > .5) cap(S[n], ang(n - 1, n) + PI / 2, rE);
  for (let i = n; i >= 0; i--) p.lineTo(B[i][0], B[i][1]);
  if (cap0 && rad[0] > .5) cap(S[0], ang(0, 1) - PI / 2, rad[0]);
  p.closePath(); p.S = S; return p;
}
export const circ = (x, y, r, ry = r, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, r, ry, rot, 0, TAU); return p; };

const M = (x, y) => new DOMMatrix([1, 0, 0, 1, x, y]);
// flat fill + hard shadow crescent + hard highlight + thin rim + coloured outline
export function cel(g, p, C, o = {}) {
  const lw = (o.lw ?? 1) * lwOf(g);
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (ST.sil) { g.fillStyle = g.strokeStyle = ST.sil; g.fill(p); g.lineWidth = lw; g.stroke(p); return; }
  if (g === e) { g.fillStyle = g.strokeStyle = '#000'; g.fill(p); g.lineWidth = lw; g.stroke(p); return; }
  const [lx, ly] = ST.L, k = o.k ?? 9, inv = (dx, dy, f) => { const q = new Path2D(); q.rect(-4e3, -4e3, 8e3, 8e3); q.addPath(p, M(dx, dy)); g.fillStyle = f; g.fill(q, 'evenodd'); };
  g.fillStyle = C.f; g.fill(p); g.save(); g.clip(p);
  if (k) inv(lx * k, ly * k, C.s);
  if (o.h) inv(-lx * o.h, -ly * o.h, o.hc || C.h);
  if (o.rim !== 0) { const r = (o.rim ?? 1) * 4.4 / px(g); inv(lx * r, ly * r * .35, C.rim); }
  if (o.in) o.in(g);
  g.restore();
  if (o.lw !== 0) { g.strokeStyle = o.lc || C.l; g.lineWidth = lw; g.stroke(p); }
}
export const line = (g, p, C, w = 1) => { if (g === e && !ST.sil) return; g.strokeStyle = ST.sil || C; g.lineWidth = w * lwOf(g); g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(p); };
export const curve = (...pts) => spline(pts, false, .5);
// cloth or hair chain following the wind with a travelling wave
export function chain(x, y, a, n, len, t, { amp = .22, sp = 9, ph = .7, bend = 0, seed = 0 } = {}) {
  const o = [[x, y]]; let ang = a; for (let i = 0; i < n; i++) { const w = Math.sin(t * sp - i * ph + seed) * amp * (.35 + i / n); ang = a + bend * i / n; x += Math.cos(ang + w) * len; y += Math.sin(ang + w) * len; o.push([x, y]); } return o;
}
export const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
