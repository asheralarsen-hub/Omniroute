// Chunky building blocks: flat colours, few corners, visible facets. A film may ask for a finely detailed shape;
// these builders cut the number of corners down, so that everything ends up in the same low-poly style.
import * as THREE from 'three';
const few = (n, k, lo, hi) => Math.max(lo, Math.min(hi, Math.round(n * k)));
// n evenly spread picks out of a list, always with the first and the last
const pick = (L, n) => L.length <= n ? L : Array.from({ length: n }, (_, i) => L[Math.round(i * (L.length - 1) / (n - 1))]);

// ---------- colour ----------
// paint-box colours: a little lighter and stronger than the real thing, and greys that lean towards blue
const H = {}, vivid = c => { const q = new THREE.Color(c); q.getHSL(H, THREE.SRGBColorSpace); return H.s < .1 ? q.setHSL(.63, Math.max(.1, H.s), H.l * .84 + .1, THREE.SRGBColorSpace) : q.setHSL(H.h, Math.min(1, H.s * 1.15), H.l * .9 + .07, THREE.SRGBColorSpace); };
const cache = new Map();
/** clay('#c33') or clay({ color, emissive, ei, op, side, vc }) */
export const clay = (o = {}) => { if (typeof o === 'string') o = { color: o }; const key = JSON.stringify(o); if (cache.has(key)) return cache.get(key); const { color = '#ffffff', emissive, ei = 1, op, side, vc } = o, m = new THREE.MeshLambertMaterial({ color: vc ? '#ffffff' : vivid(color), flatShading: true, vertexColors: !!vc }); if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = ei; } if (side) m.side = THREE.DoubleSide; if (op !== undefined) { m.transparent = true; m.opacity = op; m.depthWrite = false; } cache.set(key, m); return m; };
// something printed: a sign, a number plate, a ticket
export const paper = o => new THREE.MeshLambertMaterial(o);
const M = c => typeof c === 'string' ? clay(c) : c;
export const mix3 = (a, b, k) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k);

// ---------- shapes ----------
export const V3 = (...a) => new THREE.Vector3(...a);
export const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, M(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !o.material.transparent; return o; };
export const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
export const cyl = (rt, rb, h, m, x, y, z, seg = 40) => mesh(new THREE.CylinderGeometry(rt, rb, h, few(seg, .3, 5, 14)), m, x, y, z);
export const ball = (r, m, x, y, z) => mesh(new THREE.IcosahedronGeometry(r, 1), m, x, y, z);
export const capsule = (r, l, m, x, y, z) => mesh(new THREE.CapsuleGeometry(r, l, 2, 8), m, x, y, z);
export const hoop = (r, t, m, x, y, z, arc) => mesh(new THREE.TorusGeometry(r, t, 5, 16, arc), m, x, y, z);
export const lathe = (pts, m, seg = 48) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), few(seg, .3, 6, 18)), m);
export const tube = (pts, r, m, seg = 60, rs = 12, closed = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), closed), few(seg, .35, 5, 110), r, few(rs, .5, 4, 6), closed), m);
export const rod = (a, b, r, m, seg = 14) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = mesh(new THREE.CylinderGeometry(r, r, d.length(), few(seg, .4, 4, 8)), m); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; };
export const extrude = (pts, depth, m, bevel = 0) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 5 }); g.translate(0, 0, -(depth - bevel * 2) / 2); return mesh(g, m); };
// skin stretched over a row of rings; every ring is a list of [x, y, z] with the same length. rows and cols: how many to keep
export const loft = (rings, m, { closed = true, caps = true, rows = 11, cols = 14 } = {}) => { rings = pick(rings, rows).map(r => { if (r.length <= cols) return r; if (!closed) return pick(r, cols); const k = Math.ceil(r.length / cols); return r.filter((_, i) => i % k === 0); });
  const n = rings[0].length, P = [], I = [], w = closed ? n : n - 1; rings.forEach(r => r.forEach(p => P.push(...p))); for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < w; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; I.push(a, b, c, b, d, c); }
  if (caps && closed) for (const [i, f] of [[0, 1], [rings.length - 1, 0]]) { const c = [0, 1, 2].map(k => rings[i].reduce((s, p) => s + p[k], 0) / n), o = P.length / 3; P.push(...c); for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; f ? I.push(o, b, a) : I.push(o, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, m); };
// bake a group into one mesh per material, so a model of hundreds of parts draws in a few calls
const join = (L, a, k) => { const r = new Float32Array(L.reduce((s, g) => s + g.attributes.position.count * k, 0)); let o = 0; for (const g of L) { if (g.attributes[a]) r.set(g.attributes[a].array, o); o += g.attributes.position.count * k; } return new THREE.BufferAttribute(r, k); };
export const bake = root => { root.updateMatrixWorld(true); const by = new Map(), inv = root.matrixWorld.clone().invert(); root.traverse(q => { if (!q.isMesh || q.isInstancedMesh) return; const k = q.material; if (!by.has(k)) by.set(k, []); const g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(), mw = inv.clone().multiply(q.matrixWorld); g.applyMatrix4(mw); if (mw.determinant() < 0) for (const a of ['position', 'normal']) { const v = g.attributes[a], n = v.count; for (let i = 0; i < n; i += 3) for (let c = 0; c < 3; c++) { const t = v.array[(i + 1) * 3 + c]; v.array[(i + 1) * 3 + c] = v.array[(i + 2) * 3 + c]; v.array[(i + 2) * 3 + c] = t; } } by.get(k).push(g); }); const out = new THREE.Group(); for (const [m, L] of by) { const g = new THREE.BufferGeometry(); g.setAttribute('position', join(L, 'position', 3)); g.setAttribute('normal', join(L, 'normal', 3)); if (m.map) g.setAttribute('uv', join(L, 'uv', 2)); if (m.vertexColors) g.setAttribute('color', join(L, 'color', 3)); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = !m.transparent; out.add(o); } return out; };

// ---------- lumpy noise ----------
const vh = (i, j, k) => { let n = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export const vnoise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const L = (a, b, t) => a + (b - a) * t; return L(L(L(vh(i, j, k), vh(i + 1, j, k), u), L(vh(i, j + 1, k), vh(i + 1, j + 1, k), u), v), L(L(vh(i, j, k + 1), vh(i + 1, j, k + 1), u), L(vh(i, j + 1, k + 1), vh(i + 1, j + 1, k + 1), u), v), w); };
export const fbm = (x, y, z, o = 4, seed = 0) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + seed, y * f + seed * 1.7, z * f + seed * 2.3); a *= .5; f *= 2.03; } return s; };
// a stone with knocked-off corners
export const chunkGeo = (() => { const h = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = .72 + .5 * h(Math.round(p.getX(i) * 91) * 7.3 + Math.round(p.getY(i) * 91) * 3.1 + Math.round(p.getZ(i) * 91) * 11.7); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } g.computeVertexNormals(); return g; })();
