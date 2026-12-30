// Small deterministic helpers. Every frame depends only on t: no Math.random, no clocks.
import * as THREE from 'three';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const prog = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (t, a, b) => { const k = prog(t, a, b); return k * k * (3 - 2 * k); };
export const easeIn = k => k * k * k;
export const easeOut = k => 1 - Math.pow(1 - k, 3);
export const easeIO = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
export const backOut = k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
export const pop = (t, t0, d = .42) => t <= t0 ? 0 : backOut(prog(t, t0, t0 + d));
export const wob = (t, t0, amp = 1, f = 16, decay = 7) => t < t0 ? 0 : amp * Math.exp(-(t - t0) * decay) * Math.sin((t - t0) * f);
export const bump = (t, a, b) => (t <= a || t >= b) ? 0 : Math.sin(Math.PI * (t - a) / (b - a));
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const rng = seed => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
export const noise = (x, seed = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1; };
// piecewise keyframes: keys(t, [[t0,v0],[t1,v1,ease?],...]); values are numbers or arrays
export const keys = (t, ks, ease = easeIO) => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) {
    const k = (ks[i][2] || ease)(prog(t, ks[i - 1][0], ks[i][0])), a = ks[i - 1][1], b = ks[i][1];
    return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], k)) : lerp(a, b, k);
  }
  return ks[ks.length - 1][1];
};

const cache = new Map();
export const mat = (color, o = {}) => {
  const key = color + JSON.stringify(o);
  if (!cache.has(key)) cache.set(key, new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }));
  return cache.get(key);
};
export const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
export const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
export const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'string' ? mat(m) : m, x, y, z);
export const cyl = (rt, rb, h, seg, m, x, y, z) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof m === 'string' ? mat(m) : m, x, y, z);
// chunky icosphere, optionally jittered (shared corners stay welded)
export const ico = (r, detail, m, jitter = 0, seed = 1) => {
  const g = new THREE.IcosahedronGeometry(r, detail);
  if (jitter) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = Math.round(p.getX(i) * 91) * 7.3 + Math.round(p.getY(i) * 91) * 3.1 + Math.round(p.getZ(i) * 91) * 11.7 + seed * 13;
      const s = 1 + (hash(k) - .5) * jitter * 2;
      p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
    }
    g.computeVertexNormals();
  }
  return mesh(g, typeof m === 'string' ? mat(m) : m);
};
export const group = (...kids) => { const g = new THREE.Group(); kids.forEach(k => g.add(k)); return g; };
let glowTex;
export const glow = (color, size, x = 0, y = 0, z = 0, opacity = 1) => {
  if (!glowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.42)'); r.addColorStop(.6, 'rgba(255,255,255,.09)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); s.position.set(x, y, z); s.userData.o = opacity; return s;
};
export const canvasTex = (w, h, draw, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData = { g, c }; Object.assign(t, o); return t; };
export const sky = (...stops) => canvasTex(8, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); stops.forEach((s, i) => l.addColorStop(i / (stops.length - 1), s)); g.fillStyle = l; g.fillRect(0, 0, w, h); });
export const sign = (txt, w, h, { bg = '#fff6e0', fg = '#2b1730', px = 100, size = .62, lit = true, font = 'Lilita' } = {}) => { const lines = String(txt).split('\n'); const t = canvasTex(Math.round(w * px * 2), Math.round(h * px * 2), (g, W, H) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = H * size / lines.length; g.font = `${s}px ${font}`; const m = Math.max(...lines.map(q => g.measureText(q).width)); if (m > W * .9) { s *= W * .9 / m; g.font = `${s}px ${font}`; } lines.forEach((q, i) => g.fillText(q, W / 2, H / 2 + (i - (lines.length - 1) / 2) * s * 1.12 + s * .05)); }); const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? new THREE.MeshLambertMaterial({ map: t, transparent: !bg }) : new THREE.MeshBasicMaterial({ map: t, transparent: !bg })); o.receiveShadow = lit; return o; };
// flat triangulated ground with per-facet colour
export const facetPlane = (w, d, step, c1, c2, { jy = .06, seed = 1, y = null } = {}) => {
  const nx = Math.round(w / step), nz = Math.round(d / step), T = [], C = [], A = new THREE.Color(c1), B = new THREE.Color(c2);
  const P = (i, j) => { const e = i === 0 || j === 0 || i === nx || j === nz, x = -w / 2 + i * step + (e ? 0 : (hash(i * 5 + j * 41 + seed) - .5) * step * .7), z = -d / 2 + j * step + (e ? 0 : (hash(i * 19 + j * 3 + seed) - .5) * step * .7); return [x, y ? y(x, z) : (hash(i * 23 + j * 29 + seed) - .5) * jy, z]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), e = P(i, j + 1); for (const [q, s] of [[[a, e, c], 1], [[a, c, b], 2]]) { q.forEach(v => T.push(...v)); const col = A.clone().lerp(B, hash(i * 13 + j * 7 + s * 3 + seed)); for (let k = 0; k < 3; k++) C.push(col.r, col.g, col.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); o.receiveShadow = true; return o;
};
