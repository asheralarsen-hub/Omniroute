// The bomber (outside and inside), the ordinary plane it starts as, and the x-ray materials.
// B2 is modelled in metres (nose at z = 0, tail towards -z), then scaled so that 1 world unit = 5 m.
import * as THREE from 'three';
import { mat, basic, mesh, box, cyl, ico, group, clamp, lerp, hash, canvasTex } from './util.js';
export const M = .2, ZC = 10.5;                         // metres -> units, and the model's middle

// ---------- x-ray ----------
// solids are cut by SCAN, x-ray copies by its opposite, so a moving plane "develops" the picture
export const SCAN = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e4), SCANI = SCAN.clone().negate(), scanU = { value: 0 };
export const setScan = (n, d) => { SCAN.normal.set(...n); SCAN.constant = d; SCANI.copy(SCAN).negate(); };
export const noScan = xray => setScan([1, 0, 0], xray ? -1e4 : 1e4);
const xc = new Map();
export const xmat = (color, { base = .05, rim = .9, pow = 2.2, clip = true, solid = 0 } = {}) => {
  const k = [color, base, rim, pow, clip, solid].join(); if (xc.has(k)) return xc.get(k);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending, clipping: true, clippingPlanes: clip ? [SCANI] : [],
    uniforms: { c: { value: new THREE.Color(color) }, b: { value: base }, r: { value: rim }, p: { value: pow }, k: { value: 1 }, sd: { value: solid } },
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vN, vV; void main() { vec4 p4 = vec4(position, 1.); vec3 nn = normal;
      #ifdef USE_INSTANCING
        p4 = instanceMatrix * p4; nn = mat3(instanceMatrix) * nn;
      #endif
      vec4 mvPosition = modelViewMatrix * p4; vN = normalize(normalMatrix * nn); vV = normalize(-mvPosition.xyz);
      #include <clipping_planes_vertex>
      gl_Position = projectionMatrix * mvPosition; }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform vec3 c; uniform float b, r, p, k, sd; varying vec3 vN, vV; void main() {
      #include <clipping_planes_fragment>
      float d = abs(dot(normalize(vN), normalize(vV))), f = pow(1. - d, p);
      gl_FragColor = sd > 0. ? vec4(mix(c * (.38 + .5 * d), c * 1.15 + .12, f), clamp(b + r * f, 0., 1.) * k * sd) : vec4(c * (b + r * f) * k, 1.);
      #include <colorspace_fragment>
      }` });
  xc.set(k, m); return m;
};
// swap every material under o for an x-ray one
export const xrayed = (o, color, opt) => { o.traverse(q => { if (q.isMesh) { q.material = xmat(color, opt); q.castShadow = q.receiveShadow = false; } }); return o; };
export const clipSolid = o => { o.traverse(q => { if (q.isMesh) { q.material = q.material.clone(); q.material.clippingPlanes = [SCAN]; q.material.clipShadows = false; q.material.side = THREE.DoubleSide; } }); return o; };

// ---------- the flying wing ----------
const S33 = .649, LE = x => -Math.abs(x) * S33;
const TEP = [[0, -19.3], [3.3, -17.2], [6, -18.9], [13, -14.4], [21.6, -20], [26.2, -17.0]];
const TE = x => { x = Math.abs(x); for (let i = 1; i < TEP.length; i++) if (x <= TEP[i][0]) return lerp(TEP[i - 1][1], TEP[i][1], (x - TEP[i - 1][0]) / (TEP[i][0] - TEP[i - 1][0])); return -17; };
const foil = u => Math.sqrt(Math.max(0, u)) * Math.pow(Math.max(0, 1 - u), .92) / .392, gs = (x, w) => Math.exp(-((x / w) ** 2)), sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const topY = (x, z) => { const a = Math.abs(x), le = LE(x), te = TE(x), u = clamp((le - z) / Math.max(.01, le - te)), f = foil(u), tw = lerp(1.5, .55, sm(4, 15, a)) * lerp(1, .5, sm(19, 26, a));
  const dome = 1.75 * gs(a, 2.5) * sm(-.6, -5, z) * (1 - sm(-7, -18.6, z)), eng = 1.25 * Math.exp(-(((a - 6.15) / 2.05) ** 4)) * sm(-6.9, -8.0, z) * (1 - sm(-10.5, -17.4, z));
  return tw * .5 * f + dome * Math.min(1, f * 3) + eng * Math.min(1, f * 3); };
export const botY = (x, z) => { const a = Math.abs(x), le = LE(x), te = TE(x), u = clamp((le - z) / Math.max(.01, le - te)), f = foil(u), tw = lerp(1.2, .4, sm(4, 15, a)); return -(tw * .4 * f + .75 * gs(a, 6.5) * Math.min(1, f * 1.4)); };
const wrap = p => [p[0] * M, p[1] * M, (p[2] + ZC) * M];
export const at = (x, y, z) => new THREE.Vector3(...wrap([x, y, z]));

function skin(fn, vtop, flip) {
  const xs = []; const cuts = [0, 3.3, 6, 13, 21.6, 26.2], N = [10, 9, 16, 18, 10]; for (let i = 0; i < 5; i++) for (let k = 0; k < N[i]; k++) xs.push(lerp(cuts[i], cuts[i + 1], k / N[i])); xs.push(26.19);
  const X = [...xs.slice(1).reverse().map(x => -x), ...xs], nu = 44, P = [], UV = [], I = [];
  for (const x of X) for (let j = 0; j <= nu; j++) { const u = (1 - Math.cos(Math.PI * j / nu)) / 2, z = lerp(LE(x), TE(x), u); P.push(...wrap([x, fn(x, z), z])); UV.push((x + 27) / 54, (vtop ? .5 : 0) + .5 * (z + 21) / 22); }
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + nu + 1; if (flip) I.push(a, b, a + 1, b, b + 1, a + 1); else I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const GEO = {}; const geoTop = () => GEO.t || (GEO.t = skin(topY, true, false)), geoBot = () => GEO.b || (GEO.b = skin(botY, false, true));

let TEX; const skinTex = () => TEX || (TEX = canvasTex(4096, 3336, (g, W, H) => {
  const h2 = H / 2, px = (x, z, top) => [(x + 27) / 54 * W, (top ? 0 : h2) + (1 - (z + 21) / 22) * h2], line = (top, pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; for (const s of [-1, 1]) { g.beginPath(); pts.forEach((p, i) => { const q = px(p[0] * s, p[1], top); i ? g.lineTo(...q) : g.moveTo(...q); }); g.stroke(); } }, poly = (top, pts, c) => { g.fillStyle = c; for (const s of [-1, 1]) { g.beginPath(); pts.forEach((p, i) => { const q = px(p[0] * s, p[1], top); i ? g.lineTo(...q) : g.moveTo(...q); }); g.closePath(); g.fill(); } };
  g.fillStyle = '#434b57'; g.fillRect(0, 0, W, H);
  for (const top of [true, false]) {
    for (let i = 0; i < 260; i++) { const x = hash(i) * 26, z = -hash(i * 3 + 1) * 20, w = 1 + hash(i * 5) * 3, d = .5 + hash(i * 7) * 1.4; poly(top, [[x, z], [x + w, z - w * S33], [x + w, z - w * S33 - d], [x, z - d]], hash(i * 11) > .5 ? 'rgba(255,255,255,.028)' : 'rgba(0,0,0,.05)'); }
    poly(top, [[0, 0.2], [26.4, -17], [26.4, -18.1], [0, -1.05]], '#5b6573'); line(top, [[0, -1.05], [26.3, -18.1]], '#262c35', 7);          // leading edge strip
    for (const o of [2.7, 4.4]) line(top, [[0, -o - .6], [26, -o - .6 - 26 * S33]], 'rgba(24,28,35,.55)', 4);
    line(top, [[6, -17.9], [13, -13.35], [21.6, -18.95]], '#2a303a', 6); line(top, [[0, -18.1], [3.3, -16], [6, -17.8]], '#2a303a', 6);     // control surfaces
    for (const x of [9.6, 13, 17, 21]) line(top, [[x, LE(x) - .9], [x, TE(x)]], 'rgba(24,28,35,.6)', 4);
    for (const x of [15.2, 19]) line(top, [[x, TE(x)], [x, TE(x) + 1.05]], '#2a303a', 6);
  }
  const saw = (top, x0, x1, z, n, a) => { const p = []; for (let i = 0; i <= n; i++) p.push([lerp(x0, x1, i / n), z + (i % 2 ? a : -a)]); line(top, p, '#1e232b', 6); };
  saw(true, 0, 3.2, -8.2, 6, .22); saw(true, 0, 3.2, -14.8, 6, .22); line(true, [[3.2, -8], [3.2, -14.9]], '#1e232b', 6); saw(true, 4.2, 8.1, -12.4, 8, .22);
  // cockpit glass: four panes wrapped round the nose
  poly(true, [[.12, -3.0], [1.25, -3.45], [1.15, -4.35], [.12, -3.95]], '#0b0f16'); poly(true, [[1.45, -3.6], [2.15, -4.7], [1.95, -5.6], [1.35, -4.5]], '#0b0f16'); poly(true, [[.3, -3.15], [.75, -3.32], [.6, -3.95], [.28, -3.8]], 'rgba(150,205,240,.75)'); poly(true, [[1.55, -3.95], [1.8, -4.35], [1.7, -4.8], [1.5, -4.4]], 'rgba(150,205,240,.6)');
  // intakes: a dark mouth with a jagged top lip
  { const lip = [[4.15, -7.0], [8.15, -7.0]]; for (let i = 0; i <= 8; i++) lip.push([8.15 - i * .5, -7.95 + (i % 2 ? .28 : -.1)]); poly(true, lip, '#07090c'); line(true, lip.slice(2), '#6d7888', 6); }
  // exhaust troughs
  poly(true, [[4.3, -14.9], [8.0, -14.9], [7.3, -17.6], [6, -18.4], [4.8, -17.7]], '#22262d'); poly(true, [[4.7, -15.2], [7.6, -15.2], [7.0, -16.4], [5.2, -16.4]], '#101318');
  // belly: bomb-bay and wheel doors
  for (const [a, b] of [[.25, 1.75], [1.75, 3.25]]) { saw(false, a, b, -7.4, 4, .2); saw(false, a, b, -13.6, 4, .2); line(false, [[a, -7.4], [a, -13.6]], '#1e232b', 7); line(false, [[b, -7.4], [b, -13.6]], '#1e232b', 7); } saw(false, 5, 7.6, -9.8, 6, .2); saw(false, 5, 7.6, -13.4, 6, .2);
  g.fillStyle = '#8a94a3'; g.font = '700 74px Lilita'; g.textAlign = 'center'; const t = px(15.6, -13.1, true); g.save(); g.translate(...t); g.rotate(Math.atan2(S33 * h2 / 22, W / 54)); g.scale(-1, 1); g.fillText('DUCK PROOF', 0, 0); g.restore();
}, { anisotropy: 8, generateMipmaps: true }));

const rimmed = (m, rim) => { m.onBeforeCompile = s => { s.uniforms.rimC = rim; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 rimC;\nvoid main() {').replace('#include <opaque_fragment>', 'outgoingLight += rimC * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.2);\n#include <opaque_fragment>'); }; return m; };
export function makeB2() {
  const rim = { value: new THREE.Color('#5d7fa8') }, sm1 = rimmed(new THREE.MeshStandardMaterial({ map: skinTex(), roughness: .56, metalness: .08, clippingPlanes: [SCAN], side: THREE.DoubleSide }), rim);
  const top = mesh(geoTop(), sm1), bot = mesh(geoBot(), sm1), solid = group(top, bot);
  // x-ray hull and what is inside it
  const hull = group(mesh(geoTop(), xmat('#2f9dff', { base: .012, rim: .5, pow: 1.7 })), mesh(geoBot(), xmat('#2f9dff', { base: .008, rim: .25, pow: 2 }))), inside = group(), X = {};
  const xb = (w, h, d, c, x, y, z, o) => { const m = mesh(new THREE.BoxGeometry(w * M, h * M, d * M), xmat(c, o || { base: 0.75, rim: 0.25, pow: 1.2, solid: 1 }), ...wrap([x, y, z])); return m; };
  const xt = (pts, r, c, o, seg = 24, rs = 12) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => at(...p))), seg, r * M, rs, false), xmat(c, o || { base: 0.4, rim: 0.5, pow: 1.4, solid: 1 }));
  const add = (n, ...k) => { const g = group(...k); X[n] = g; inside.add(g); return g; };
  // skeleton of the wing: spars along the span, ribs across it
  { const g = add('frame'); for (const s of [-1, 1]) { for (const o of [1.9, 3.6]) for (let i = 0; i < 9; i++) { const a = 3 + i * 2.4, b = a + 2.4; if (LE(b) - o < TE(b) + .7) continue; g.add(xt([[a * s, .02, LE(a) - o], [b * s, .02, LE(b) - o]], .11, '#6fd0ff', { base: 0.5, rim: 0.3, pow: 1, solid: 1 }, 1, 5)); } for (let x = 9.6; x < 25; x += 1.7) g.add(xt([[x * s, 0, LE(x) - .3], [x * s, 0, TE(x) + .3]], .08, '#58b8f0', { base: 0.42, rim: 0.3, pow: 1, solid: 1 }, 1, 5)); } }
  add('fuel', ...[-1, 1].flatMap(s => [10.4, 13.2, 16].map((x, i) => { const b = xb(2.3, .55, 2.9 - i * .35, '#ffb347', x * s, 0, LE(x) - 2.75, { base: 0.3, rim: 0.4, pow: 1.4, solid: 1 }); b.rotation.y = s * .575; return b; })));
  // four engines, their fans, S ducts and exhausts
  const fans = []; for (const s of [-1, 1]) for (const [k, ex] of [[0, 5.05], [1, 7.25]]) { const e = makeEngine(fans); e.scale.setScalar(M * .95); e.position.copy(at(ex * s, .55, -11.4)); add(`eng${s < 0 ? 1 - k : 2 + k}`, e); }
  add('ducts', ...[-1, 1].flatMap(s => [5.05, 7.25].map(x => xt([[x * s, 1.45, -7.7], [x * s, 1.4, -8.6], [x * s, .7, -9.8], [x * s, .55, -11.2]], .72, '#ffe14a', { base: 0.28, rim: 0.7, pow: 1.3, solid: 1 }))));
  add('pipes', ...[-1, 1].flatMap(s => [5.05, 7.25].map(x => xt([[x * s, .55, -13.6], [x * s, .75, -14.6], [(x > 6 ? 6.75 : 5.5) * s, 1.0, -16.2]], .5, '#ff7a3c', { base: 0.35, rim: 0.6, pow: 1.3, solid: 1 }))));
  // two bomb bays with round launchers
  const drums = [-1, 1].map(s => { const d = group(cylX(.26, 5.4, '#9fdcff')); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = bomb(); b.position.set(Math.cos(a) * .78, Math.sin(a) * .78, 0); d.add(b); } d.scale.setScalar(M * .8); d.position.copy(at(1.65 * s, -.1, -10.6)); return d; }); add('bay', ...drums);
  // four flight computers in the middle
  add('brain', ...[[-1.1, -6.9], [-.37, -6.9], [.37, -6.9], [1.1, -6.9]].map(([x, z]) => xb(.62, .8, 1.0, '#7dff9a', x, .35, z, { base: 0.92, rim: 0.1, pow: 1, solid: 1 })));
  add('crew', ...[-.8, .8].flatMap(x => [xb(.8, .18, .8, '#ff9ecb', x, .45, -4.5), xb(.8, 1.0, .18, '#ff9ecb', x, .95, -4.95)]));
  const nerves = add('nerves'); for (const s of [-1, 1]) for (const [x, z] of [[18, -15.8], [15, -13.9], [11, -13.4], [6, -16.6]]) nerves.add(xt([[.4 * s, .3, -7.2], [3 * s, .3, -8.4], [x * .7 * s, .15, z * .82], [x * s, .05, z]], .07, '#7dff9a', { base: 0.75, rim: 0.25, pow: 1, solid: 1 }, 14, 5));
  const xr = group(hull, inside); xr.traverse(q => { if (q.isMesh) { q.castShadow = q.receiveShadow = false; q.renderOrder = 2; } }); hull.children.forEach(q => { q.renderOrder = 1; });
  const root = group(solid, xr);
  return { root, solid, xr, hull, X, rim, fans, drums, spin(t) { fans.forEach((f, i) => { f.rotation.z = t * 17 + i; }); drums.forEach((d, i) => { d.rotation.z = t * .8 * (i ? -1 : 1); }); } };
}
const cylX = (r, h, c) => { const m = mesh(new THREE.CylinderGeometry(r, r, h, 12), xmat(c, { base: 0.7, rim: 0.3, pow: 1.3, solid: 1 })); m.rotation.x = Math.PI / 2; return m; };
function bomb() { const X = xmat('#ff5a4a', { base: 0.8, rim: 0.2, pow: 1.3, solid: 1 }), b = group(mesh(new THREE.CapsuleGeometry(.3, 2.6, 4, 10), X)); b.children[0].rotation.x = Math.PI / 2; for (let i = 0; i < 2; i++) { const f = mesh(new THREE.BoxGeometry(i ? .06 : .9, i ? .9 : .06, .6), X, 0, 0, -1.75); b.add(f); } return b; }

// jet engine, fan facing +z, about 4 long. solid: false gives the x-ray one
export function makeEngine(fans, solid = false) {
  const g = group(), m = (c, o) => solid ? mat(c, { flatShading: false }) : xmat(c, o), F = m('#ffd04a', { base: 0.95, rim: 0.05, pow: 1, solid: 1 }), C = m('#ff8a3c', { base: 0.22, rim: 0.75, pow: 1.3, solid: 1 }), H = m('#ff4a3c', { base: 0.4, rim: 0.55, pow: 1.2, solid: 1 });
  const disc = (r, n, z, w, M0) => { const f = group(); for (let i = 0; i < n; i++) { const p = group(mesh(new THREE.BoxGeometry(w, r * .86, .06), M0, 0, r * .55, 0)); p.children[0].rotation.y = .62; p.rotation.z = i / n * Math.PI * 2; f.add(p); } const hub = mesh(new THREE.ConeGeometry(r * .24, r * .5, 14), M0, 0, 0, .12); hub.rotation.x = Math.PI / 2; f.add(hub); f.position.z = z; fans.push(f); return f; };
  g.add(disc(1, 18, 0, .2, F), disc(.72, 14, -1.0, .14, C), disc(.62, 14, -1.5, .14, C), disc(.7, 12, -2.6, .16, H));
  const tube = (r0, r1, l, z, M0) => { const t = mesh(new THREE.CylinderGeometry(r0, r1, l, 24, 1, true), M0, 0, 0, z); t.rotation.x = Math.PI / 2; return t; }; if (!solid) g.add(tube(1.05, 1.05, .9, -.1, C), tube(1.05, .78, 1.2, -1.15, C), tube(.78, .85, 1.0, -2.25, H), tube(.85, .62, .9, -3.2, H)); const sh = tube(.1, .1, 3.2, -1.5, F); g.add(sh);
  return g;
}

// ---------- the ordinary plane ----------
export function makeJet() {
  const W = '#dfe6ee', W2 = '#c3cedb', R = '#ff8a3c', D = '#2b3340', root = group(), P = {};
  const body = group(cyl(.42, .42, 4.6, 12, W, 0, 0, 0)); body.children[0].rotation.x = Math.PI / 2; const nose = mesh(new THREE.SphereGeometry(.42, 12, 8), mat(W), 0, 0, 2.3); nose.scale.z = 2; const tailc = mesh(new THREE.ConeGeometry(.42, 1.7, 12), mat(W), 0, .06, -3.1); tailc.rotation.x = -Math.PI / 2; const wind = box(.62, .2, .34, D, 0, .27, 2.5); wind.rotation.x = .5; body.add(nose, tailc, wind, box(.86, .1, 4.6, R, 0, -.02, 0)); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) body.add(box(.03, .13, .15, D, s * .41, .13, 1.6 - i * .42));
  const slab = (pts, th, c) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2); return mesh(g, mat(c)); };
  const wing = s => { const w = slab([[0, .95], [3.7, -1.0], [3.7, -1.55], [1.2, -.75], [0, -.75]], .11, W2), g = group(w); w.rotation.x = Math.PI / 2; w.scale.y = 1; w.scale.x = s; w.scale.z = -1; g.position.set(s * .3, -.1, .2); g.rotation.z = s * .06; for (const [x, z] of [[1.25, .35], [2.35, -.25]]) { const e = group(cyl(.24, .2, .85, 10, W, 0, 0, 0), cyl(.19, .19, .87, 10, D, 0, 0, 0)); e.children.forEach(q => { q.rotation.x = Math.PI / 2; }); e.position.set(s * x, -.32, z); g.add(e); } return g; };
  const fin = slab([[0, 0], [1.25, 0], [.25, 1.75], [-.35, 1.75]], .11, R), tail = group(fin); fin.rotation.y = Math.PI / 2; fin.position.set(0, 0, 0); tail.position.set(0, .3, -2.35);
  const stab = s => { const w = slab([[0, .4], [1.3, -.35], [1.3, -.65], [0, -.35]], .08, W2); w.rotation.x = Math.PI / 2; w.scale.x = s; w.scale.z = -1; w.position.set(s * .2, .15, -3.05); return w; };
  P.body = body; P.wl = wing(-1); P.wr = wing(1); P.tail = tail; P.stabs = group(stab(-1), stab(1)); for (const k in P) root.add(P[k]); return { root, ...P, fin };
}
export const finShape = (c, xray) => { const s = new THREE.Shape([[0, 0], [1.25, 0], [.25, 1.75], [-.35, 1.75]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: .11, bevelEnabled: false }); g.translate(-.45, -.8, -.055); return mesh(g, xray ? xmat(c, { base: .95, rim: .05, pow: 1, solid: 1 }) : mat(c)); };
