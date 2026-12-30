// Realistic surfaces: physically based materials with scanned textures wrapped from three sides (no UV maps needed), grime,
// procedural skin and feather bumps, and smooth meshes grown from blended blobs.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { hash, rng } from './util.js';
export const TEX = {};
const TL = new THREE.TextureLoader();
export const loadTex = async (name, srgb) => { if (TEX[name]) return TEX[name]; const t = await TL.loadAsync(`./assets/${name}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 1; return TEX[name] = t; };
export const tex = name => TEX[name];
export const loadSurface = n => Promise.all([loadTex(`${n}_diff`, 1), loadTex(`${n}_nor_gl`), loadTex(`${n}_rough`)]);

// a tiling height field -> normal map
const heightTex = (N, f, k = 2) => { const h = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = f(x / N, y / N); const d = new Uint8Array(N * N * 4), at = (x, y) => h[((y + N) % N) * N + (x + N) % N]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = (at(x - 1, y) - at(x + 1, y)) * k * N / 64, b = (at(x, y - 1) - at(x, y + 1)) * k * N / 64, l = Math.hypot(a, b, 1), i = (y * N + x) * 4; d[i] = (a / l * .5 + .5) * 255; d[i + 1] = (b / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = at(x, y) * 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 1; t.needsUpdate = true; return t; };
const cells = (n, seed, jit = .8) => { const P = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) P.push([(i + .5 + (hash(i * 7.1 + j * 13.7 + seed) - .5) * jit + (j % 2) * .5) / n, (j + .5 + (hash(i * 3.3 + j * 5.9 + seed) - .5) * jit) / n]); return (u, v) => { let a = 9, b = 9; const ci = Math.floor(u * n), cj = Math.floor(v * n); for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const i = (ci + di + n) % n, j = (cj + dj + n) % n, p = P[j * n + i]; let x = Math.abs(p[0] % 1 - u), y = Math.abs(p[1] - v); x = Math.min(x, 1 - x); y = Math.min(y, 1 - y); const d = Math.hypot(x, y) * n; if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b]; }; };
const made = {}, once = (k, f) => made[k] || (made[k] = f());
// pebbly reptile scales: raised cells with creases between them
export const scalesNor = () => once('scales', () => { const c = cells(22, 3, .62), w = cells(7, 9, .9); return heightTex(512, (u, v) => { const [a, b] = c(u, v), e = Math.min(1, (b - a) * 2.6), [p, q] = w(u, v); return .72 * Math.pow(e, .55) * (1 - .25 * a) + .28 * Math.min(1, (q - p) * 4); }, 1.15); });
// overlapping rows of soft feathers
export const feathersNor = () => once('feathers', () => heightTex(512, (u, v) => { const n = 7; let best = 0, top = -1; for (let dj = 0; dj < 3; dj++) for (let di = -1; di <= 1; di++) { const row = Math.floor(v * n) + dj, off = (((row % n) + n) % n % 2) * .5, ci = Math.floor(u * n + off) + di, wob = (hash(((ci % n) + n) % n * 3.1 + ((row % n) + n) % n * 7.7) - .5) * .3, x = u * n + off - ci - .5 + wob, y = row + .25 - v * n; const w = .62, l = 1.45, yy = y / l; if (yy < -.55 || yy > 1) continue; const e = 1 - Math.hypot(x / w, yy < 0 ? yy * 1.9 : yy * .9); if (e <= 0) continue; const z = -row * 10 - Math.abs(x) * .01; const h = .25 + .5 * Math.min(1, e * 2.6) * (.55 + .45 * (1 - yy)) + .014 * Math.sin((Math.abs(x) * 1.2 + y * .9) * 40) * Math.min(1, e * 4) + (Math.abs(x) < .025 ? .05 : 0); if (top < 0 || z < top - .5) { best = h; top = z; if (top > 0) top = 0; } } return best; }, .6));
export const grainNor = () => once('grain', () => { const c = cells(48, 5, 1); return heightTex(512, (u, v) => { const [a, b] = c(u, v); return .5 + .3 * (b - a) - .2 * a; }, .5); });

// a tiling cloudy texture, for dirt and clouds. r = fine, g = coarse
export const noiseTex = () => once('noise', () => { const N = 512, d = new Uint8Array(N * N * 4), lat = (x, y, P, s) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => vh(((a % P) + P) % P, ((b % P) + P) % P, s), L = (a, b, k) => a + (b - a) * k; return L(L(q(i, j), q(i + 1, j), u), L(q(i, j + 1), q(i + 1, j + 1), u), v); }, f = (u, v, P, o, s) => { let t = 0, a = .5, n = 0; for (let k = 0; k < o; k++) { t += a * lat(u * P, v * P, P, s + k); n += a; a *= .5; P *= 2; } return t / n; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = 255 * f(x / N, y / N, 6, 6, 1); d[i + 1] = 255 * f(x / N, y / N, 5, 4, 20); d[i + 2] = 255 * f(x / N, y / N, 3, 3, 40); d[i + 3] = 255; } const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; });

// ---------- materials ----------
export const FOGGY = { value: 0 };
const cache = new Map();
/** pbr({ color, rough, metal, surf: 'clean_asphalt', s: repeats per unit, n: bump strength, tint: how much of the texture's colour, grime, clear, ... }) */
export const pbr = (o = {}) => {
  if (typeof o === 'string') o = { color: o };
  const key = JSON.stringify(o); if (cache.has(key)) return cache.get(key);
  const { color = '#ffffff', rough = .6, metal = 0, surf, bump, s = 1, n = 1, tint = 1, gain = 1, grime = 0, gcol = '#2a241c', gs = .6, clear = 0, clearRough = .08, world = false, vc = false, emissive, ei = 1, env = 1, side, op, sheen, trans, belly, flat } = o;
  const phys = clear > 0 || sheen || trans, m = new (phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color, roughness: rough, metalness: metal, vertexColors: vc, envMapIntensity: env });
  if (clear) { m.clearcoat = clear; m.clearcoatRoughness = clearRough; } if (sheen) { m.sheen = sheen; m.sheenRoughness = .6; m.sheenColor = new THREE.Color('#ffffff'); }
  if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = ei; } if (side) m.side = THREE.DoubleSide; if (op !== undefined) { m.transparent = true; m.opacity = op; m.depthWrite = false; }
  const map = surf && TEX[`${surf}_diff`], nor = surf ? TEX[`${surf}_nor_gl`] : bump === 'scales' ? scalesNor() : bump === 'feathers' ? feathersNor() : bump === 'grain' ? grainNor() : null, ro = surf && TEX[`${surf}_rough`]; if (surf && !map) throw new Error('surface not loaded: ' + surf);
  if (nor || grime || belly) {
    const U = { tMap: { value: map }, tNor: { value: nor }, tRo: { value: ro }, tS: { value: s }, tN: { value: n }, tTint: { value: tint }, tGain: { value: gain }, tG: { value: grime }, tGC: { value: new THREE.Color(gcol) }, tGS: { value: gs }, tNz: { value: grime ? noiseTex() : null } };
    m.userData.U = U; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 vTP, vTN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        ${world ? 'vTP = (modelMatrix * vec4(position, 1.)).xyz; vTN = mat3(modelMatrix) * normal;' : 'vTP = position; vTN = normal;'}
        #ifdef USE_INSTANCING
          vTP = (instanceMatrix * vec4(position, 1.)).xyz; vTN = mat3(instanceMatrix) * normal;
        #endif`);
      sh.fragmentShader = `varying vec3 vTP, vTN; uniform sampler2D tMap, tNor, tRo, tNz; uniform float tS, tN, tTint, tGain, tG, tGS; uniform vec3 tGC; ${world ? '' : 'uniform mat3 normalMatrix;'}
        ` + sh.fragmentShader.replace('#include <map_fragment>', `vec3 tw = ${flat ? 'vec3(0., 1., 0.)' : 'pow(abs(normalize(vTN)), vec3(5.))'}; tw /= tw.x + tw.y + tw.z; vec3 tp = vTP * tS; float grm = 0.;
          ${map ? (flat ? 'vec3 tc = texture2D(tMap, tp.xz).rgb * mix(1., .55 + .9 * texture2D(tMap, tp.xz * .13).r / max(.05, tGain * .3), .35);' : 'vec3 tc = texture2D(tMap, tp.zy).rgb * tw.x + texture2D(tMap, tp.xz).rgb * tw.y + texture2D(tMap, tp.xy).rgb * tw.z;') + ' diffuseColor.rgb *= mix(vec3(1.), tc * tGain, tTint);' : ''}
          ${grime ? '{ vec2 g1 = (vTP.xy + vTP.zx * vec2(.71, .83)) * tGS * .19, g2 = (vTP.yz + vTP.xy * vec2(.77, .67)) * tGS * .83; grm = smoothstep(.36, .72, texture2D(tNz, g1).r * .62 + texture2D(tNz, g2).r * .42); } diffuseColor.rgb = mix(diffuseColor.rgb, tGC, grm * tG);' : ''}`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness; ${ro ? 'roughnessFactor *= .35 + 1.0 * (tw.y > .5 ? texture2D(tRo, tp.xz).g : tw.x > .5 ? texture2D(tRo, tp.zy).g : texture2D(tRo, tp.xy).g);' : ''} ${grime ? 'roughnessFactor = min(1., roughnessFactor + grm * tG * .5);' : ''}`)
        .replace('#include <normal_fragment_maps>', nor && flat ? `{ vec3 q = texture2D(tNor, tp.xz).xyz * 2. - 1.; vec3 dl = mat3(viewMatrix) * vec3(q.x, 0., q.y); normal = normalize(normal + tN * dl); }` : nor ? `{ vec3 tnx = texture2D(tNor, tp.zy).xyz * 2. - 1., tny = texture2D(tNor, tp.xz).xyz * 2. - 1., tnz = texture2D(tNor, tp.xy).xyz * 2. - 1.; vec3 dl = vec3(0., tnx.y, tnx.x) * tw.x + vec3(tny.x, 0., tny.y) * tw.y + vec3(tnz.x, tnz.y, 0.) * tw.z; dl = ${world ? 'mat3(viewMatrix)' : 'normalMatrix'} * dl; normal = normalize(normal + tN * (dl - normal * dot(dl, normal))); }` : ''); };
    m.customProgramCacheKey = () => [!!map, !!nor, !!ro, !!grime, world, !!flat].join();
  }
  cache.set(key, m); return m;
};
export const M = c => typeof c === 'string' ? pbr({ color: c }) : c;
export const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, M(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
export const rbox = (w, h, d, m, x, y, z, r = .04, seg = 3) => mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z);
export const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
export const cyl = (rt, rb, h, m, x, y, z, seg = 40, open = false) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), m, x, y, z);
export const ball = (r, m, x, y, z, a = 40, b = 28) => mesh(new THREE.SphereGeometry(r, a, b), m, x, y, z);
export const lathe = (pts, m, seg = 48) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), m);
export const V3 = (...a) => new THREE.Vector3(...a);
export const tube = (pts, r, m, seg = 60, rs = 12, closed = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), closed), seg, r, rs, closed), m);
// a straight rod between two points
export const rod = (a, b, r, m, seg = 14) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), m); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; };
export const extrude = (pts, depth, m, bevel = 0, o = {}) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 16, ...o }); g.translate(0, 0, -(depth - bevel * 2) / 2); return mesh(g, m); };
// skin stretched over a row of rings; every ring is a list of [x, y, z] with the same length
export const loft = (rings, m, { closed = true, caps = true, crease = 0 } = {}) => { const n = rings[0].length, P = [], I = [], UV = [], w = closed ? n : n - 1; rings.forEach((r, i) => r.forEach((p, j) => { P.push(...p); UV.push(j / n, i / (rings.length - 1)); })); for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < w; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; I.push(a, b, c, b, d, c); }
  if (caps && closed) for (const [i, f] of [[0, 1], [rings.length - 1, 0]]) { const c = [0, 1, 2].map(k => rings[i].reduce((s, p) => s + p[k], 0) / n), o = P.length / 3; P.push(...c); UV.push(.5, i ? 1 : 0); rings[i].forEach(p => { P.push(...p); UV.push(0, 0); }); for (let j = 0; j < n; j++) { const a = o + 1 + j, b = o + 1 + (j + 1) % n; f ? I.push(o, b, a) : I.push(o, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, m); };
export const mergeGeo = parts => { const P = [], N = []; for (const o of parts) { const g0 = o.geometry || o, g = g0.index ? g0.toNonIndexed() : g0.clone(); if (o.isMesh) { o.updateMatrixWorld(true); g.applyMatrix4(o.matrixWorld); } P.push(g.attributes.position.array); N.push(g.attributes.normal.array); } const cat = L => { const r = new Float32Array(L.reduce((s, a) => s + a.length, 0)); let k = 0; for (const a of L) { r.set(a, k); k += a.length; } return r; }, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(cat(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(cat(N), 3)); return g; };
// bake a group into one mesh per material, so a model of hundreds of parts draws in a few calls
export const bake = root => { root.updateMatrixWorld(true); const by = new Map(), inv = root.matrixWorld.clone().invert(); root.traverse(q => { if (!q.isMesh || q.isInstancedMesh) return; const k = q.material; if (!by.has(k)) by.set(k, []); const g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(), mw = inv.clone().multiply(q.matrixWorld); g.applyMatrix4(mw); if (mw.determinant() < 0) for (const a of ['position', 'normal']) { const v = g.attributes[a], n = v.count; for (let i = 0; i < n; i += 3) for (let c = 0; c < 3; c++) { const t = v.array[(i + 1) * 3 + c]; v.array[(i + 1) * 3 + c] = v.array[(i + 2) * 3 + c]; v.array[(i + 2) * 3 + c] = t; } } by.get(k).push(g); }); const out = new THREE.Group(); for (const [m, L] of by) { const cat = (a, k) => { const r = new Float32Array(L.reduce((s, g) => s + g.attributes.position.count * k, 0)); let o = 0; for (const g of L) { if (g.attributes[a]) r.set(g.attributes[a].array, o); o += g.attributes.position.count * k; } return new THREE.BufferAttribute(r, k); }, g = new THREE.BufferGeometry(); g.setAttribute('position', cat('position', 3)); g.setAttribute('normal', cat('normal', 3)); g.setAttribute('uv', cat('uv', 2)); if (m.vertexColors) g.setAttribute('color', cat('color', 3)); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = !m.transparent; out.add(o); } return out; };

// ---------- smooth bodies grown from blended blobs ----------
export const sd = {
  ell: (c, r) => p => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]); return k1 ? k0 * (k0 - 1) / k1 : -Math.min(...r); },
  cap: (a, b, ra, rb = ra) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return p => { const h = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l)); return Math.hypot(p[0] - a[0] - d[0] * h, p[1] - a[1] - d[1] * h, p[2] - a[2] - d[2] * h) - ra - (rb - ra) * h; }; },
  rbox: (c, b, r) => p => { const x = Math.abs(p[0] - c[0]) - b[0] + r, y = Math.abs(p[1] - c[1]) - b[1] + r, z = Math.abs(p[2] - c[2]) - b[2] + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; },
  smin: (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * .25; }, smax: (a, b, k) => -sd.smin(-a, -b, k),
  union: (k, ...f) => p => { let d = f[0](p); for (let i = 1; i < f.length; i++) d = sd.smin(d, f[i](p), k); return d; }, sub: (a, b, k = .05) => p => sd.smax(a(p), -b(p), k),
};
/** blob(distance function, [min, max], cell size, material, colour(p, n) => [r, g, b]) using surface nets */
export const blob = (f, [lo, hi], h, m, col) => { const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz), id = (x, y, z) => x + nx * (y + ny * z), p = [0, 0, 0];
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { p[0] = lo[0] + x * h; p[1] = lo[1] + y * h; p[2] = lo[2] + z * h; D[id(x, y, z)] = f(p); }
  const V = new Int32Array(nx * ny * nz).fill(-1), P = [], I = []; const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], c = i => [i & 1, i >> 1 & 1, i >> 2 & 1];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) { const d = []; let s = 0; for (let i = 0; i < 8; i++) { const [a, b, e] = c(i); d.push(D[id(x + a, y + b, z + e)]); if (d[i] < 0) s++; } if (!s || s === 8) continue; let q = [0, 0, 0], k = 0; for (const [a, b] of E) if ((d[a] < 0) !== (d[b] < 0)) { const t = d[a] / (d[a] - d[b]), A = c(a), B = c(b); for (let i = 0; i < 3; i++) q[i] += A[i] + (B[i] - A[i]) * t; k++; } V[id(x, y, z)] = P.length / 3; P.push(lo[0] + (x + q[0] / k) * h, lo[1] + (y + q[1] / k) * h, lo[2] + (z + q[2] / k) * h); }
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const a = D[id(x, y, z)] < 0; for (const [dx, dy, dz, u, v] of [[1, 0, 0, [0, 1, 0], [0, 0, 1]], [0, 1, 0, [0, 0, 1], [1, 0, 0]], [0, 0, 1, [1, 0, 0], [0, 1, 0]]]) { if ((D[id(x + dx, y + dy, z + dz)] < 0) === a) continue; const q = (i, j) => V[id(x - u[0] * i - v[0] * j, y - u[1] * i - v[1] * j, z - u[2] * i - v[2] * j)], A = q(0, 0), B = q(1, 0), C = q(1, 1), G = q(0, 1); if (A < 0 || B < 0 || C < 0 || G < 0) continue; a ? I.push(A, B, C, A, C, G) : I.push(A, C, B, A, G, C); } }
  const N = new Float32Array(P.length), K = col ? new Float32Array(P.length) : null, e = h * .5; for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]], g = [f([x + e, y, z]) - f([x - e, y, z]), f([x, y + e, z]) - f([x, y - e, z]), f([x, y, z + e]) - f([x, y, z - e])], l = Math.hypot(...g) || 1; g.forEach((q, j) => { N[i + j] = q / l; }); if (K) K.set(col([x, y, z], g.map(q => q / l)), i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (K) g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(I); return mesh(g, m); };
export const rgb = c => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; };
export const mix3 = (a, b, k) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k);
// displaced boulder / asteroid
export const fbm = (x, y, z, o = 4, seed = 0) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + seed, y * f + seed * 1.7, z * f + seed * 2.3); a *= .5; f *= 2.03; } return s; };
const vh = (i, j, k) => { let n = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export const vnoise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const L = (a, b, t) => a + (b - a) * t; return L(L(L(vh(i, j, k), vh(i + 1, j, k), u), L(vh(i, j + 1, k), vh(i + 1, j + 1, k), u), v), L(L(vh(i, j, k + 1), vh(i + 1, j, k + 1), u), L(vh(i, j + 1, k + 1), vh(i + 1, j + 1, k + 1), u), v), w); };
export { rng };
