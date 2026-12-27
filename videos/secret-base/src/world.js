// The dollhouse: lawn on top, cut-away soil, shaft, and the base with every prop as its own animatable piece.
import * as THREE from 'three';
import { mat, basic, mesh, box, cyl, ico, group, glow, clamp, lerp, prog, pop, hash, rng, noise, easeOut, backOut } from './util.js';

export const HX = 1.9, HZ = -2.1;                                  // hatch centre
export const SH = { l: .95, r: 2.85 }, ROOM = { l: -3.3, r: 3.3, t: -3.6, b: -10 }, BACK = -4.2;
const PAL = ['#ff8a3c', '#ffd04a', '#ff6f91', '#4fc3b0', '#fff1cf', '#8f7ae0', '#e2574c'];

const LAYERS = [[-.0, '#7a4b34'], [-1.5, '#94603f'], [-3.2, '#7e4d3b'], [-5.4, '#6b4040'], [-8, '#573743'], [-10.6, '#472f42'], [-99, '#3b2a3d']];
const soilColor = (y, n) => { let i = 0; const yy = y + (n - .5) * .5; while (i < LAYERS.length - 1 && yy < LAYERS[i + 1][0]) i++; const c = new THREE.Color(LAYERS[i][1]); return c.multiplyScalar(.9 + n * .22); };

function facets(tris, colors, m) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}
const vmat = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o });

export function buildWorld(scene) {
  const W = { scene }; const R = rng(77);

  // ---------- lights ----------
  W.hemi = new THREE.HemisphereLight('#ffffff', '#27405a', 1.5); scene.add(W.hemi);
  W.sun = new THREE.DirectionalLight('#fff6e0', 2.3); W.sun.position.set(-5, 13, 11); W.sun.target.position.set(0, -3, -2); scene.add(W.sun, W.sun.target);
  W.sun.castShadow = true; W.sun.shadow.mapSize.set(2048, 2048); W.sun.shadow.intensity = .72; W.sun.shadow.bias = -.0006; W.sun.shadow.normalBias = .03;
  Object.assign(W.sun.shadow.camera, { left: -9, right: 9, top: 11, bottom: -9, near: 1, far: 40 });
  W.lamp = new THREE.SpotLight('#ffbe72', 0, 16, 1.12, .7, 1.1); W.lamp.position.set(-.1, -3.75, .2); W.lamp.target.position.set(-.1, -10, -2.1); scene.add(W.lamp, W.lamp.target);
  W.lamp.castShadow = true; W.lamp.shadow.mapSize.set(1024, 1024); W.lamp.shadow.bias = -.0015; W.lamp.shadow.normalBias = .03; W.lamp.shadow.intensity = .7; W.lamp.shadow.camera.near = .3;
  W.fill = new THREE.PointLight('#ff9a4a', 0, 11, 1.3); W.fill.position.set(-1.4, -7.6, .9); scene.add(W.fill);
  W.neonL = new THREE.PointLight('#ff5fa8', 0, 5.5, 1.4); W.neonL.position.set(.55, -5.6, -3.2); scene.add(W.neonL);
  W.arcL = new THREE.PointLight('#57e0ff', 0, 4.5, 1.4); scene.add(W.arcL);

  // ---------- backdrop: the photo's mint checker ----------
  { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#86dfba' : '#5cc7ae'; g.fillRect(i * 256, j * 256, 256, 256); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(9, 7);
    W.sky = new THREE.Mesh(new THREE.PlaneGeometry(63, 28), basic('#ffffff', { map: tx })); W.sky.position.set(1.2, 13.4, -17); scene.add(W.sky); }

  // ---------- lawn ----------
  const surf = new THREE.Group(); scene.add(surf); W.surf = surf;
  const xs = []; for (let i = -15; i <= 18; i++) xs.push(i * .95);
  const zs = [0, -.6, -1.2, -2.1, -3, -4, -5.1, -6.3, -7.7, -9.3, -11.2, -13.6, -17];
  const lawnMesh = open => {
    const T = [], C = [], pt = (i, j) => { const x = xs[i], z = zs[j], lock = j < 5 && x > .9 && x < 2.9 || j === 0; return lock ? [x, 0, z] : [x + (hash(i * 7 + j * 31) - .5) * .4, hash(i * 3 + j * 17) * .09 - .03, z + (hash(i * 11 + j * 5) - .5) * .3]; };
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
      const mx = (xs[i] + xs[i + 1]) / 2; if (mx > SH.l && mx < SH.r && j < 4 && (j > 1 || open)) continue;
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
      for (const [q, s] of [[[a, b, c], 1], [[a, c, d], 2]]) { q.forEach(v => T.push(...v)); const n = hash(i * 13 + j * 7 + s * 3), col = new THREE.Color('#a4dc62').lerp(new THREE.Color('#83c750'), n); for (let k = 0; k < 3; k++) C.push(col.r, col.g, col.b); }
    }
    const o = facets(T, C, vmat()); o.castShadow = true; o.material.shadowSide = THREE.DoubleSide; return o;
  };
  W.lawnA = lawnMesh(false); W.lawnB = lawnMesh(true); surf.add(W.lawnA, W.lawnB);

  // ---------- soil face, cut by a stencil of the current cavity ----------
  const cut = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc };
  { const T = [], C = [], st = .62, nx = 44, ny = 26, x0 = -13.6;
    const P = (i, j) => { const e = j === 0; return [x0 + i * st + (e ? 0 : (hash(i * 5 + j * 41) - .5) * .42), -j * st + (e ? 0 : (hash(i * 19 + j * 3) - .5) * .42), e ? 0 : -hash(i * 23 + j * 29) * .16]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      for (const q of [[a, d, c], [a, c, b]]) { q.forEach(v => T.push(...v)); const n = hash(i * 3 + j * 57 + (q[1] === d ? 5 : 0)), col = soilColor((q[0][1] + q[1][1] + q[2][1]) / 3, n); for (let k = 0; k < 3; k++) C.push(col.r, col.g, col.b); } }
    W.soil = facets(T, C, vmat(cut)); W.soil.renderOrder = 2; scene.add(W.soil); }
  { // grass lip hanging over the cut
    const T = [], C = []; let x = -13.6; let i = 0;
    while (x < 13.6) { const w = .3 + hash(i * 9) * .3, d = .22 + hash(i * 4 + 2) * .34, c1 = new THREE.Color(i % 2 ? '#74bb47' : '#8acb55'), z = .06; T.push(x, .01, z, x + w * .5, -d, z + .02, x + w, .01, z); T.push(x + w * .5, -d, z - .02, x + w * 1.5, -d * .7, z - .03, x + w, .01, z - .03); const c2 = new THREE.Color('#5da63c'); for (let k = 0; k < 3; k++) C.push(c1.r, c1.g, c1.b); for (let k = 0; k < 3; k++) C.push(c2.r, c2.g, c2.b); x += w; i++; }
    W.lip = facets(T, C, vmat({ ...cut, side: THREE.DoubleSide })); W.lip.renderOrder = 2; scene.add(W.lip); }
  { // stones, bones, a worm
    const G = new THREE.Group(); G.renderOrder = 2; scene.add(G);
    const sm = c => mat(c, cut), put = (o, x, y, z = 0) => { o.position.set(x, y, z); o.traverse(q => { q.renderOrder = 2; q.castShadow = false; }); G.add(o); return o; };
    for (let i = 0; i < 46; i++) { const x = -7 + hash(i * 3.3) * 14, y = -.9 - hash(i * 8.1) * 13; if (x > SH.l - .5 && x < SH.r + .5 && y > ROOM.t - .4) continue; if (x > ROOM.l - .5 && x < ROOM.r + .5 && y < ROOM.t + .5 && y > ROOM.b - .5) continue; const o = ico(.12 + hash(i * 5.7) * .24, 0, sm(['#a8968c', '#8d7f86', '#c4a98c', '#6f6476'][i % 4]), .1, i); o.rotation.set(i, i * 2, 0); o.scale.z = .5; put(o, x, y, .02); }
    const bone = (x, y, r) => { const b = group(cyl(.06, .06, .62, 6, sm('#f3e6c8'))); for (const s of [-1, 1]) for (const q of [-1, 1]) { const k = ico(.095, 1, sm('#f3e6c8')); k.position.set(q * .07, s * .33, 0); b.add(k); } b.rotation.z = r; put(b, x, y, .07); };
    bone(-1.2, -1.5, 1.1); bone(-1.75, -13.4, .5);
    { // gator-shaped fossil skull
      const f = new THREE.Group(), B = sm('#f3e6c8'), D = sm('#4a3340'); const s = ico(.42, 1, B, .05); s.scale.z = .3; const n = ico(.42, 1, B, .05, 3); n.scale.set(1.35, .5, .3); n.position.set(.5, -.16, .02); const j = ico(.4, 1, B, .05, 4); j.scale.set(1.2, .26, .25); j.position.set(.42, -.5, 0); j.rotation.z = -.16; const e = ico(.14, 1, D); e.position.set(.05, .08, .13); e.scale.z = .3;
      f.add(s, n, j, e); for (let i = 0; i < 4; i++) { const t = mesh(new THREE.ConeGeometry(.045, .15, 4), B, .22 + i * .2, -.36, .08); t.rotation.x = Math.PI; f.add(t); } f.rotation.z = .16; put(f, -1.75, -2.15, .1); }
    W.worm = []; const wg = new THREE.Group(); for (let i = 0; i < 7; i++) { const s = ico(.1 - i * .004, 1, sm('#ff8fa0')); wg.add(s); W.worm.push(s); } for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshBasicMaterial({ color: '#1d0b28', ...cut }), s * .04, .04, .085); W.worm[0].add(e); } put(wg, -1.15, -2.95, .1);
  }

  // ---------- cavity: stencil shape + dirt walls, rebuilt when the profile changes ----------
  const back = (() => { const T = [], C = [], st = .7; for (let i = 0; i < 12; i++) for (let j = 0; j < 17; j++) { const P = (a, b) => [-4.1 + a * st + (hash(a * 7 + b * 13) - .5) * .4, b === 0 ? -.06 : -.35 - b * st + (hash(a * 3 + b * 29) - .5) * .4, BACK - hash(a * 11 + b * 17) * .22]; const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); for (const q of [[a, d, c], [a, c, b]]) { q.forEach(v => T.push(...v)); const col = soilColor((q[0][1] + q[2][1]) / 2, hash(i * 3 + j * 5 + (q[1] === d ? 1 : 0))).multiplyScalar(.82); for (let k = 0; k < 3; k++) C.push(col.r, col.g, col.b); } } const o = facets(T, C, vmat()); scene.add(o); return o; })(); W.back = back;
  const sten = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp })); sten.renderOrder = -10; sten.frustumCulled = false; scene.add(sten);
  const walls = new THREE.Mesh(new THREE.BufferGeometry(), vmat({ side: THREE.DoubleSide })); walls.receiveShadow = true; W.walls = walls; W.sten = sten; walls.frustumCulled = false; scene.add(walls);
  // cap: throws the shade that keeps the open side of the base dark, itself invisible
  const cap = new THREE.Mesh(new THREE.PlaneGeometry(9, 11), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); cap.position.set(0, -5.75, .02); cap.castShadow = true; scene.add(cap); W.cap = cap;
  let lastKey = '';
  W.setCavity = (d, room, open) => {      // d: shaft depth, room: 0..1 carved width, open: cut the lip too
    const key = [d.toFixed(3), room.toFixed(3), open].join(); if (key === lastKey) return; lastKey = key;
    const top = open ? .3 : -.42, poly = [], jag = (x, y, s) => [x + (hash(s) - .5) * .16, y + (hash(s + 9) - .5) * .16];
    const edge = (a, b, seed) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .55)); for (let i = 0; i < n; i++) { const k = i / n, x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k); poly.push(i === 0 ? [x, y] : jag(x, y, seed + Math.round((a[0] === b[0] ? y : x) * 1.82))); } };
    const b = Math.max(-d, ROOM.b), l = lerp(SH.l, ROOM.l, room), r = lerp(SH.r, ROOM.r, room), ct = lerp(b + 1.2, ROOM.t, clamp(room * 1.25));
    if (room > 0) { edge([SH.l, top], [SH.l, ct], 10); edge([SH.l, ct], [l, ct], 40); edge([l, ct], [l, b], 70); edge([l, b], [r, b], 100); edge([r, b], [r, ct], 130); edge([r, ct], [SH.r, ct], 160); edge([SH.r, ct], [SH.r, top], 190); }
    else { edge([SH.l, top], [SH.l, b], 10); edge([SH.l, b], [SH.r, b], 100); edge([SH.r, b], [SH.r, top], 190); }
    edge([SH.r, top], [SH.l, top], 220);
    sten.geometry.dispose(); sten.geometry = new THREE.ShapeGeometry(new THREE.Shape(poly.map(p => new THREE.Vector2(...p))));
    const T = [], C = [], Z = [0, -.7, -1.5, -2.4, -3.3, BACK - .1];
    for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; if (p[1] > top - .1 && q[1] > top - .1) continue;
      for (let k = 0; k < Z.length - 1; k++) { const off = (s, kk) => kk === 0 ? 0 : (hash(s * 5 + kk * 17) - .5) * .14, a = [p[0] + off(p[0] + p[1], k), p[1] + off(p[1] * 3, k), Z[k]], b2 = [q[0] + off(q[0] + q[1], k), q[1] + off(q[1] * 3, k), Z[k]], c = [q[0] + off(q[0] + q[1], k + 1), q[1] + off(q[1] * 3, k + 1), Z[k + 1]], dd = [p[0] + off(p[0] + p[1], k + 1), p[1] + off(p[1] * 3, k + 1), Z[k + 1]];
        for (const [t, s] of [[[a, b2, c], 0], [[a, c, dd], 1]]) { t.forEach(v => T.push(v[0], Math.min(v[1], -.05), v[2])); const col = soilColor((t[0][1] + t[1][1]) / 2, hash(Math.round(p[0] * 7) + Math.round(p[1] * 13) + k * 3 + s)).multiplyScalar(1.02 - k * .05); for (let n = 0; n < 3; n++) C.push(col.r, col.g, col.b); } } }
    walls.geometry.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); walls.geometry = g;
  };

  // ---------- surface dressing ----------
  const tuft = (x, z, s = 1, c = '#5fae3f') => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const b = mesh(new THREE.ConeGeometry(.05, .3 + hash(x * 9 + i) * .2, 3), mat(i % 2 ? c : '#79c24c'), (i - 1.5) * .07, .14, hash(i + z) * .1); b.rotation.z = -(i - 1.5) * .22; g.add(b); } g.position.set(x, 0, z); g.scale.setScalar(s); return g; };
  const flower = (x, z, c, s = 1) => { const g = group(cyl(.025, .025, .36, 4, '#4d9a3a', 0, .18, 0)); for (let i = 0; i < 5; i++) { const p = ico(.075, 0, mat(c)); p.position.set(Math.cos(i * 1.257) * .1, .4 + Math.sin(i * 1.257) * .1, 0); p.scale.z = .5; g.add(p); } const m = ico(.06, 0, mat('#ffd04a')); m.position.set(0, .4, .04); g.add(m); g.position.set(x, 0, z); g.scale.setScalar(s); return g; };
  for (let i = 0; i < 60; i++) { const x = -8 + hash(i * 2.9) * 16, z = -.25 - hash(i * 6.1) * 9; if (x > SH.l - .25 && x < SH.r + .25 && z > -3.3) continue; surf.add(tuft(x, z, .8 + hash(i) * .5)); }
  [[-1.6, -1.1, '#ff6f91'], [-.7, -3.7, '#fff1cf'], [3.7, -1.6, '#ffd04a'], [-2.7, -2.5, '#8f7ae0'], [4.3, -3.9, '#ff6f91'], [.2, -.5, '#fff1cf'], [3.35, -.4, '#ff8a3c']].forEach(a => surf.add(flower(a[0], a[1], a[2], 1.1)));
  { // fence, house, trees
    for (let i = -14; i < 18; i++) { const x = i * .62; const p = group(box(.34, 1.15, .1, '#fff4dc', 0, .57, 0), mesh(new THREE.CylinderGeometry(.001, .24, .24, 4), mat('#fff4dc'), 0, 1.26, 0)); p.children[1].rotation.y = Math.PI / 4; p.children[1].scale.z = .3; p.position.set(x, 0, -7.4); surf.add(p); }
    surf.add(box(20, .13, .07, '#efe0c0', 1, .85, -7.5), box(20, .13, .07, '#efe0c0', 1, .4, -7.5));
    const h = group(box(4.2, 2.6, 3, '#ffe3b0', 0, 1.3, 0), box(.9, 1.6, .1, '#b8573a', -.9, .8, 1.52), box(1, .9, .1, '#7fd8e8', .95, 1.5, 1.52), box(1.16, .12, .16, '#fff4dc', .95, 1.0, 1.55)); const roof = mesh(new THREE.CylinderGeometry(.01, 3.35, 2.1, 4), mat('#e2673c'), 0, 3.62, 0); roof.rotation.y = Math.PI / 4; roof.scale.z = .82; const ch = box(.5, 1.4, .5, '#b8573a', 1.2, 4, 0); h.add(roof, ch); h.position.set(-5.0, 0, -11); surf.add(h); W.houseWin = h.children[2];
    const tree = (x, z, s, c) => { const t = group(cyl(.18, .26, 1.5, 6, '#9a6240', 0, .75, 0)); const a = ico(1.15, 1, mat(c), .08, x); a.position.y = 2.3; const b = ico(.8, 1, mat(c), .08, z); b.position.set(.7, 1.75, .3); const d = ico(.72, 1, mat(c), .08, s); d.position.set(-.72, 1.85, .1); t.add(a, b, d); t.position.set(x, 0, z); t.scale.setScalar(s); surf.add(t); };
    tree(7.6, -9.6, 1.35, '#4fb0a0'); tree(8.6, -11, 1.6, '#3f9d92'); tree(-7.8, -10, 1.5, '#4fb0a0'); tree(-6.1, -8.6, .9, '#6ac3a0');
    const bush = (x, z, s) => { const b = new THREE.Group(); [[0, .42, 0, .55], [.5, .32, .1, .42], [-.5, .3, .12, .4], [.12, .7, -.1, .36]].forEach((q, i) => { const o = ico(q[3], 1, mat(i % 2 ? '#4d9f4a' : '#59ad50'), .08, i + 2); o.position.set(q[0], q[1], q[2]); b.add(o); }); b.position.set(x, 0, z); b.scale.setScalar(s); surf.add(b); };
    bush(4.6, -2.4, 1.15); bush(-3.2, -4.6, 1.3); bush(-4.2, -1.4, 1);
  }

  W.crust = box(2.7, .5, 1.35, '#6a412e', HX, -.33, -3.7); W.crust.castShadow = false; scene.add(W.crust); W.plug = box(2.2, .3, 2.2, '#5e3a2a', HX, -.42, HZ); W.plug.castShadow = false; scene.add(W.plug);

  // ---------- hatch lid (hinge at its back edge) ----------
  { const L = new THREE.Group(); L.position.set(HX, 0, -3); scene.add(L); W.lid = L;
    const w = 1.89, T = [], C = [], pts = [[-w / 2, 0], [0, 0], [w / 2, 0], [-w / 2, .9], [.06, .86], [w / 2, .9], [-w / 2, 1.79], [0, 1.79], [w / 2, 1.79]];
    [[0, 3, 4], [0, 4, 1], [1, 4, 2], [2, 4, 5], [3, 6, 4], [4, 6, 7], [4, 7, 5], [5, 7, 8]].forEach((q, i) => { q.forEach(k => T.push(pts[k][0], .005, pts[k][1])); const col = new THREE.Color('#a4dc62').lerp(new THREE.Color('#83c750'), hash(i * 5.3)); for (let k = 0; k < 3; k++) C.push(col.r, col.g, col.b); });
    const top = facets(T, C, vmat()); L.add(top);
    const slab = box(w, .1, 1.79, '#6fa844', 0, -.055, .895), wood = box(w - .1, .08, 1.66, '#c98a4e', 0, -.145, .89), br = box(.16, .06, 1.5, '#a96d38', .5, -.2, .89), br2 = box(.16, .06, 1.5, '#a96d38', -.5, -.2, .89); L.add(slab, wood, br, br2);
    const f = flower(-.58, .45, '#ff6f91', 1.15); L.add(f, tuft(.55, .5, 1.1), tuft(-.2, 1.35, .9), tuft(.7, 1.4, .8)); W.lidStuff = L.children.slice(5); }

  // ---------- the base, piece by piece ----------
  const base = new THREE.Group(); scene.add(base); W.base = base;
  const wood = ['#c58a50', '#b97d46', '#cf965b', '#b07440'];
  W.wall = []; for (let i = 0; i < 14; i++) { const w = 6.6 / 14; const p = box(w - .025, 6.4, .1, ['#9c6644', '#8f5b3d', '#a87150'][i % 3], ROOM.l + w * (i + .5), -6.8, BACK + .12); base.add(p); W.wall.push(p); }
  W.floor = []; for (let i = 0; i < 11; i++) { const w = 6.6 / 11; const p = box(w - .03, .14, 4.1, wood[i % 4], ROOM.l + w * (i + .5), ROOM.b + .02, -2.1); base.add(p); W.floor.push(p); }
  const beamM = '#d79a5a', beamD = '#bf8147';
  const post = x => { const p = group(box(.3, 6.3, .34, beamM, 0, 0, 0), box(.42, .3, .46, beamD, 0, -3.0, 0), box(.42, .3, .46, beamD, 0, 2.95, 0)); p.position.set(x, -6.85, -.32); base.add(p); return p; };
  W.postL = post(-3.1); W.postR = post(3.1);
  W.top = group(box(4.05, .3, .36, beamM, -1.18, 0, 0), box(.45, .3, .36, beamM, 3.08, 0, 0)); W.top.position.set(0, -3.74, -.32); base.add(W.top);
  W.brace = group(); for (const s of [-1, 1]) { const b = box(.2, 1.15, .22, beamD, s * 2.72, -4.18, -.32); b.rotation.z = -s * .8; if (s < 0) W.brace.add(b); } base.add(W.brace);
  // shaft trim + ladder
  W.ladder = new THREE.Group(); { const l = W.ladder; for (const s of [-1, 1]) l.add(box(.1, 9.8, .1, '#e0a865', s * .34, -5.05, 0)); for (let i = 0; i < 19; i++) l.add(box(.68, .08, .08, '#c98a4e', 0, -.5 - i * .5, .02)); l.position.set(HX + .02, 0, BACK + .42); base.add(l); }
  // loft
  W.loft = new THREE.Group(); { const l = W.loft; l.position.set(-1.95, -6.55, -2.3); l.add(box(2.75, .2, 3.4, '#cf965b', 0, 0, 0), box(2.8, .26, .2, beamD, 0, -.02, 1.66), box(.18, 3.4, .18, beamD, 1.22, -1.75, -1.45), cyl(.035, .035, 2.8, 5, '#f0dcae', 1.22, 1.4, 1.5));
    const deco = W.loftDeco = new THREE.Group(); l.add(deco);
    const m = box(2.0, .3, 1.7, '#fff1dc', -.2, .26, .5), bk = box(1.4, .16, 1.78, '#ff8a3c', .16, .42, .5), pl = ico(.36, 1, mat('#4fc3b0')); pl.scale.set(.8, .5, 1.25); pl.position.set(-.95, .56, .5); deco.add(m, bk, pl);
    const pf = new THREE.Group(); pf.add(box(1.25, .95, .07, '#f0c27a', 0, 0, 0)); const pc = document.createElement('canvas'); pc.width = 128; pc.height = 96; const g = pc.getContext('2d'); g.fillStyle = '#86dfba'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#5cc7ae'; g.fillRect(0, 0, 64, 40); g.fillRect(64, 40, 64, 56); g.fillStyle = '#ffd04a'; g.beginPath(); g.arc(88, 34, 17, 0, 7); g.fill(); g.fillStyle = '#46bd5f'; g.beginPath(); g.moveTo(0, 96); g.lineTo(40, 48); g.lineTo(72, 80); g.lineTo(96, 60); g.lineTo(128, 96); g.fill(); const px = new THREE.CanvasTexture(pc); px.colorSpace = THREE.SRGBColorSpace; const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.08, .78), new THREE.MeshLambertMaterial({ map: px })); pic.position.z = .045; pf.add(pic); pf.position.set(-.2, 1.6, -1.6); pf.rotation.z = .04; deco.add(pf);
    const pot = group(cyl(.19, .14, .3, 6, '#e2673c', 0, .15, 0)); for (let i = 0; i < 6; i++) { const f = ico(.2, 0, mat(i % 2 ? '#59ad50' : '#74c25a')); f.scale.set(.42, 1.5, .24); f.position.set(Math.cos(i) * .13, .5 + (i % 3) * .06, Math.sin(i) * .13); f.rotation.z = -Math.cos(i) * .6; pot.add(f); } pot.position.set(1.0, .1, 1.1); deco.add(pot); base.add(l); }
  // string lights
  W.bulbs = []; W.wires = new THREE.Group(); base.add(W.wires);
  { const swag = (a, b, sag, n, z, seed) => { const P = []; for (let i = 0; i <= n * 2; i++) { const k = i / (n * 2); P.push(new THREE.Vector3(lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * sag, z)); } W.wires.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), n * 4, .018, 4), mat('#3d2a35')));
      for (let i = 0; i < n; i++) { const p = P[i * 2 + 1], m = basic('#ffe7a8'), b = ico(.085, 1, m); b.castShadow = b.receiveShadow = false; b.scale.y = 1.25; b.position.copy(p).y -= .13; const s = cyl(.035, .035, .08, 5, '#3d2a35', p.x, p.y - .03, p.z); const g = glow('#ffb04d', 1.15, p.x, p.y - .13, p.z + .1, .62); W.wires.add(b, s, g); W.bulbs.push({ m, g, i: W.bulbs.length, seed }); } };
    swag([-3.15, -3.98], [.75, -3.95], .55, 7, -.5, 1); swag([.75, -3.95], [3.15, -4.0], .42, 4, -.5, 2); swag([-3.2, -6.66], [-.62, -6.66], .1, 6, -.52, 3); }
  // rug (mint checker, like the photo)
  { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff1dc'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? '#86dfba' : '#4db8a2'; g.fillRect(16 + i * 80, 14 + j * 76, 80, 76); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; W.rugTex = tx;
    W.rug = new THREE.Group(); W.rugFlat = new THREE.Mesh(new THREE.BoxGeometry(1, .05, 2.3), [mat('#4db8a2'), mat('#4db8a2'), new THREE.MeshLambertMaterial({ map: tx }), mat('#333333'), mat('#fff1dc'), mat('#fff1dc')]); W.rugFlat.receiveShadow = true; W.rugRoll = cyl(.2, .2, 2.32, 8, '#4db8a2', 0, .2, 0); W.rugRoll.rotation.x = Math.PI / 2; W.rug.add(W.rugFlat, W.rugRoll); W.rug.position.set(-2.55, ROOM.b + .11, -1.75); base.add(W.rug); }
  // pillows
  const pillowGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = v => Math.sign(v) * Math.pow(Math.abs(v), .55); const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.max(Math.abs(x), Math.abs(z)); p.setXYZ(i, f(x) * .5, y * .24 * (1.1 - r * .35), f(z) * .5); } g.computeVertexNormals(); return g; })();
  W.pillows = []; const pr = rng(5);
  for (let i = 0; i < 26; i++) { const ring = i < 9 ? 0 : i < 17 ? 1 : i < 23 ? 2 : 3, a = i * 2.4, rad = [1.0, .72, .42, .2][ring] * (.75 + pr() * .4); const o = mesh(pillowGeo, mat(['#ff8a3c', '#ffd04a', '#ff6f91', '#4fc3b0', '#fff1cf', '#8f7ae0'][i % 6])); const s = .78 + pr() * .24; o.scale.set(s, s * 1.15, s); W.pillows.push({ o, i, x: HX - .02 + (ring === 3 ? [-.62, .66, .05][i - 23] : Math.cos(a) * rad * .92), z: ring === 3 ? [-2.25, -2.3, -2.9][i - 23] : -1.75 + Math.sin(a) * rad * .95, y: ROOM.b + .22 + ring * .25, ry: pr() * 6, rx: (pr() - .5) * .5, rz: (pr() - .5) * .5, s }); base.add(o); }
  // beanbag
  W.bag = ico(1, 1, mat('#ff7f3a'), .05, 12); W.bag.scale.set(1.08, .66, .98); W.bag.position.set(-1.0, ROOM.b + .6, -1.75); base.add(W.bag);
  // crate (somebody is hiding in it)
  W.crate = new THREE.Group(); { const c = W.crate, a = '#d79a5a', b = '#bf8147'; for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { c.add(box(.92, .2, .06, i % 2 ? a : '#cf965b', 0, .13 + i * .23, s * .42), box(.06, .2, .84, i % 2 ? a : '#cf965b', s * .44, .13 + i * .23, 0)); } for (const q of [-1, 1]) c.add(box(.1, .74, .1, b, s * .42, .37, q * .42)); } c.position.set(.24, ROOM.b + .09, -2.3); c.rotation.y = -.12; c.scale.set(1.18, 1.05, 1.18); base.add(c); }
  // snack wall
  W.shelf = new THREE.Group(); W.shelf.position.set(-2.1, ROOM.b, BACK + .55); base.add(W.shelf); W.snacks = [];
  { const s = W.shelf; s.add(box(.1, 2.75, .6, '#b97d46', -1.0, 1.375, 0), box(.1, 2.75, .6, '#b97d46', 1.0, 1.375, 0)); const rows = [.2, .84, 1.48, 2.12]; rows.forEach(y => s.add(box(2.0, .09, .6, '#e0a865', 0, y, 0)));
    const sr = rng(31); rows.forEach((y, r) => { let x = -.86; let n = 0; while (x < .8) { const k = Math.floor(sr() * 5), c = PAL[Math.floor(sr() * PAL.length)], g = new THREE.Group(); let w = .24;
        if (k === 0) { g.add(cyl(.12, .12, .3, 8, c, 0, .15, 0), cyl(.13, .13, .07, 8, '#fff1cf', 0, .33, 0)); w = .28; } else if (k === 1) { g.add(box(.26, .46, .18, c, 0, .23, 0), box(.27, .13, .19, '#fff1cf', 0, .28, 0)); w = .31; } else if (k === 2) { g.add(cyl(.09, .09, .26, 8, c, 0, .13, 0), cyl(.075, .09, .03, 8, '#d9d3cf', 0, .275, 0)); w = .22; } else if (k === 3) { const t = mesh(new THREE.TorusGeometry(.12, .065, 5, 9), mat(c), 0, .185, 0); g.add(t); w = .4; t.scale.set(1, 1, 1); } else { const t = ico(.14, 1, mat(c)); t.position.y = .13; g.add(t, cyl(.014, .014, .1, 4, '#59ad50', 0, .3, 0)); w = .31; }
        g.position.set(x + w / 2, y + .045, .06); x += w + .02; s.add(g); W.snacks.push({ g, k: (r * 7 + n) }); n++; } });
    const sign = box(1.5, .34, .1, '#ff6f91', 0, 2.86, .2); sign.castShadow = false; const c = document.createElement('canvas'); c.width = 384; c.height = 84; const g = c.getContext('2d'); g.fillStyle = '#ff6f91'; g.fillRect(0, 0, 384, 84); g.fillStyle = '#fff6e0'; g.font = '64px Lilita'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SNACKS', 192, 46); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.48, .32), basic('#ffffff', { map: tx })); pl.position.set(0, 2.86, .256); s.add(sign, pl); }
  // arcade cabinet
  { const A = W.arcade = new THREE.Group(); const side = s => { const sh = new THREE.Shape([[-.45, 0], [.45, 0], [.45, .95], [.62, 1.08], [.5, 1.25], [.22, 1.4], [.1, 2.1], [.38, 2.2], [.38, 2.55], [-.45, 2.55]].map(p => new THREE.Vector2(...p))); const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: .08, bevelEnabled: false }), mat('#6b4fc4'), s * .5 - .04, 0, 0); m.rotation.y = -Math.PI / 2; m.position.x = s * .5 + .04; return m; };
    A.add(side(-1), side(1), box(.94, .95, .8, '#4a3590', 0, .475, 0), box(.94, 1.6, .5, '#2f2360', 0, 1.7, -.2)); const pan = box(.94, .08, .5, '#ff6f91', 0, 1.12, .32); pan.rotation.x = .3; A.add(pan); const st = group(cyl(.025, .025, .2, 5, '#3d2a35', 0, .1, 0)); const kn = ico(.075, 1, mat('#ff5040')); kn.position.y = .22; st.add(kn); st.position.set(-.24, 1.15, .36); A.add(st); W.stick = st; [['#ffd04a', .1], ['#4fe0c0', .26]].forEach(([c, x]) => A.add(cyl(.06, .06, .05, 8, c, x, 1.19, .36)));
    const sc = document.createElement('canvas'); sc.width = 96; sc.height = 80; W.scr = sc.getContext('2d'); W.scrTex = new THREE.CanvasTexture(sc); W.scrTex.colorSpace = THREE.SRGBColorSpace; W.scrTex.magFilter = THREE.NearestFilter; const p = new THREE.Mesh(new THREE.PlaneGeometry(.84, .68), basic('#ffffff', { map: W.scrTex })); p.position.set(0, 1.76, .17); p.rotation.x = -.17; A.add(p);
    const mc = document.createElement('canvas'); mc.width = 256; mc.height = 84; const g = mc.getContext('2d'); g.fillStyle = '#ffd04a'; g.fillRect(0, 0, 256, 84); g.fillStyle = '#6b2fb0'; g.font = '58px Lilita'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CHOMP', 128, 46); const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace; const mq = new THREE.Mesh(new THREE.PlaneGeometry(.92, .32), basic('#ffffff', { map: mt })); mq.position.set(0, 2.375, .385); A.add(mq); W.arcGlow = glow('#57e0ff', 2.0, 0, 1.76, .4, .4); A.add(W.arcGlow);
    A.position.set(.35, ROOM.b + .09, -3.35); A.rotation.y = .42; base.add(A); }
  // neon sign
  { const c = document.createElement('canvas'); c.width = 768; c.height = 300; const g = c.getContext('2d'); g.font = '190px Lilita'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.shadowColor = '#ff4f9a'; g.shadowBlur = 42; g.strokeStyle = '#ff5fa8'; g.lineWidth = 16; for (let i = 0; i < 2; i++) g.strokeText('SHHH', 384, 156); g.shadowBlur = 0; g.strokeStyle = '#ffe3f0'; g.lineWidth = 6; g.strokeText('SHHH', 384, 156); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; W.neon = new THREE.Mesh(new THREE.PlaneGeometry(2.35, .92), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); W.neon.position.set(.42, -5.55, BACK + .28); W.neonGlow = glow('#ff4f9a', 4.6, .42, -5.55, BACK + .4, .34); base.add(W.neon, W.neonGlow); }
  // mushroom lamps
  W.shrooms = new THREE.Group(); [[3.0, -.55, .85, '#ff6f91'], [2.72, -.3, .5, '#ffb04d'], [-3.0, -.4, .62, '#4fc3b0']].forEach(([x, z, s, c]) => { const m = group(cyl(.09, .13, .5, 6, '#fff1dc', 0, .25, 0)); const h = mesh(new THREE.SphereGeometry(.36, 8, 4, 0, 7, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .55, flatShading: true }), 0, .45, 0); h.scale.y = .8; const g = glow(c, 1.7, 0, .55, .2, .38); m.add(h, g); m.position.set(x, ROOM.b + .09, z); m.scale.setScalar(s); W.shrooms.add(m); }); base.add(W.shrooms);
  // periscope (its own thing: runs from the room up through the soil and out of the lawn)
  { const P = W.peri = new THREE.Group(); const M = '#ffb52e', D = '#d98a1c'; const tube = cyl(.09, .09, 1, 8, M, 0, 0, 0); P.add(tube); W.periTube = tube; const eyeb = group(box(.34, .34, .3, D, 0, .75, 0), box(.26, .2, .22, '#3d2a35', -.24, .75, 0)); for (const s of [-1, 1]) eyeb.add(cyl(.035, .035, .34, 5, '#e2574c', 0, .7, s * .28)); eyeb.children[2].rotation.x = eyeb.children[3].rotation.x = Math.PI / 2; P.add(eyeb); eyeb.position.y = 0; P.add(cyl(.12, .12, .08, 8, D, 0, 1.15, 0)); P.position.set(.62, -5.6, -.02); base.add(P);
    W.setPeri = y => { P.position.y = y; const L = -.12 - y - .8; tube.scale.y = L; tube.position.y = .8 + L / 2; };
    const H = W.periTop = new THREE.Group(); H.add(cyl(.13, .13, 1.7, 8, M, 0, -.75, 0)); const hd = new THREE.Group(); hd.add(cyl(.17, .15, .34, 8, M, 0, .12, 0)); const nose = cyl(.16, .16, .36, 10, D, 0, .16, .18); nose.rotation.x = Math.PI / 2; const lens = mesh(new THREE.CircleGeometry(.125, 18), basic('#7fe3f5'), 0, .16, .366), dot = mesh(new THREE.CircleGeometry(.05, 14), basic('#1d0b28'), 0, .16, .37), sh = mesh(new THREE.CircleGeometry(.022, 8), basic('#ffffff'), .04, .2, .374); hd.add(nose, lens, dot, sh); H.add(hd); H.userData.hd = hd; H.userData.dot = dot; H.userData.sh = sh; scene.add(H); }

  // ---------- hand props ----------
  { const s = W.shovel = new THREE.Group(); s.add(cyl(.045, .045, 1.5, 6, '#d79a5a', 0, 0, 0), box(.3, .07, .08, '#e2574c', 0, .76, 0)); const b = mesh(new THREE.CylinderGeometry(.19, .11, .46, 5), mat('#c9d3dc'), 0, -.92, 0); b.scale.z = .28; s.add(b); scene.add(s); }
  { const h = W.hammer = new THREE.Group(); h.add(cyl(.04, .04, .8, 6, '#d79a5a', 0, .2, 0), box(.2, .22, .42, '#9aa4b2', 0, .62, 0)); scene.add(h); }
  { const m = W.mug = new THREE.Group(); m.add(cyl(.17, .15, .3, 9, '#ff6f91', 0, 0, 0), cyl(.145, .145, .02, 9, '#6a3a24', 0, .145, 0)); const hd = mesh(new THREE.TorusGeometry(.09, .03, 5, 8), mat('#ff6f91'), .2, 0, 0); m.add(hd); for (let i = 0; i < 3; i++) { const w = box(.07, .05, .07, '#fff6e8', (i - 1) * .08, .165, (i % 2) * .07 - .03); w.rotation.y = i; m.add(w); } W.steam = []; for (let i = 0; i < 4; i++) { const g = glow('#ffffff', .4, 0, .3, 0, .3); W.steam.push(g); m.add(g); } scene.add(m); }

  // ---------- particles ----------
  const inst = (geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; o.castShadow = true; scene.add(o); return o; };
  const D3 = new THREE.Object3D(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  W.dirt = inst(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), 260);
  { const c = new THREE.Color(); for (let i = 0; i < 260; i++) W.dirt.setColorAt(i, c.set(['#94603f', '#7a4b34', '#6b4040', '#a8734d'][i % 4])); }
  W.setDirt = (list, t) => { let n = 0; for (const c of list) { if (n >= 260) break; const a = t - c.t; if (a < 0 || a > c.life) continue; let x = c.x + c.vx * a, y = c.y + c.vy * a - 7 * a * a, z = c.z + c.vz * a; if (c.floor !== undefined && y < c.floor) y = c.floor; D3.position.set(x, y, z); D3.rotation.set(a * c.spin, a * c.spin * 1.3, 0); D3.scale.setScalar(c.s * Math.min(1, (c.life - a) * 6)); D3.updateMatrix(); W.dirt.setMatrixAt(n++, D3.matrix); } for (let i = n; i < 260; i++) W.dirt.setMatrixAt(i, zero); W.dirt.instanceMatrix.needsUpdate = true; W.dirt.visible = n > 0; };
  W.rain = inst(new THREE.BoxGeometry(.022, .62, .022), new THREE.MeshBasicMaterial({ color: '#a9d8ff', transparent: true, opacity: .55 }), 420); W.rain.castShadow = false;
  W.splash = inst(new THREE.IcosahedronGeometry(.045, 0), new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: .8 }), 200); W.splash.castShadow = false;
  W.setRain = (amt, t) => { W.rain.visible = W.splash.visible = amt > 0; if (amt <= 0) return; for (let i = 0; i < 420; i++) { if (i / 420 > amt) { W.rain.setMatrixAt(i, zero); continue; } const sp = 13 + hash(i) * 4, k = ((t * sp / 9 + hash(i * 3.7)) % 1); D3.position.set(-6 + hash(i * 1.9) * 12 - k * .8, 8.6 - k * 8.6, .3 - hash(i * 5.3) * 8); D3.rotation.set(0, 0, -.09); D3.scale.setScalar(1); D3.updateMatrix(); W.rain.setMatrixAt(i, D3.matrix); }
    for (let i = 0; i < 200; i++) { const per = .38 + hash(i * 2.2) * .3, ph = t / per + hash(i * 7.7), k = ph % 1, cyc = Math.floor(ph), gi = i - i % 3, x = -6 + hash(gi * 1.3 + cyc * 3.1) * 12, z = .1 - hash(gi * 9.1 + cyc) * 6; const a = (i % 3) * 2.1; D3.position.set(x + Math.cos(a) * k * .2, .04 + Math.sin(k * Math.PI) * .2, z + Math.sin(a) * k * .2); D3.rotation.set(0, 0, 0); D3.scale.setScalar(i / 200 < amt ? 1 - k * .6 : 0); D3.updateMatrix(); W.splash.setMatrixAt(i, D3.matrix); }
    W.rain.instanceMatrix.needsUpdate = W.splash.instanceMatrix.needsUpdate = true; };
  W.motes = []; for (let i = 0; i < 26; i++) { const g = glow('#ffd9a0', .11, 0, 0, 0, .55); g.userData.i = i; scene.add(g); W.motes.push(g); }
  return W;
}
