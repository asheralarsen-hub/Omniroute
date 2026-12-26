// Characters: Dino (from the reference photo), Santa, Grimace. All parts are low-poly, cel-shaded and pose-driven.
import { THREE, V3, C, toon, mk, geo, weld, inkMat, fxmat, clamp, lerp, mix, Spring, G, n1, smooth } from './core.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const hull = pts => new ConvexGeometry(pts.map(p => V3(...p)));
export const cbox = (x, y, z, c = .08) => { const P = []; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { P.push([i * (x / 2 - c), j * (y / 2 - c), k * z / 2], [i * (x / 2 - c), j * y / 2, k * (z / 2 - c)], [i * x / 2, j * (y / 2 - c), k * (z / 2 - c)]); } return hull(P); };
const xf = (g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { g = g.index ? g.toNonIndexed() : g.clone(); for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g.applyMatrix4(new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V3(...s))); };
export const merge = a => weld(mergeGeometries(a));
/** Knuckles face +z, back of the hand +y. About one unit wide. */
export const fistGeo = (() => {
  const a = [xf(cbox(.98, .86, .74, .16), [0, 0, -.06])];
  for (let i = 0; i < 4; i++) { const x = -.36 + i * .24, h = [.0, .04, .03, -.02][i]; a.push(xf(cbox(.235, .46, .40, .07), [x, .13 + h, .36]), xf(cbox(.225, .40, .34, .07), [x, -.24 + h, .30])); }
  a.push(xf(cbox(.52, .26, .30, .08), [.12, -.30, .50], [0, .25, .18])); return merge(a);
})();
export const mittGeo = merge([xf(cbox(.92, .82, .95, .24), [0, 0, .08]), xf(cbox(.34, .38, .62, .13), [.50, -.06, .16], [0, .35, 0])]);

/** Dynamic low-poly tube along a quadratic curve: rubber limbs. */
export class Limb {
  constructor(mat, to, sides = 6, seg = 8, ink = 3.4) {
    this.s = sides; this.n = seg; const N = (seg + 1) * sides + 2, g = this.g = new THREE.BufferGeometry(), id = [];
    this.P = new Float32Array(N * 3); this.A = new Float32Array(N * 3);
    for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; id.push(a, b, a + sides, b, b + sides, a + sides); }
    for (let j = 0; j < sides; j++) { id.push(N - 2, (j + 1) % sides, j); const o = seg * sides; id.push(N - 1, o + j, o + (j + 1) % sides); }
    g.setIndex(id); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('aN', new THREE.BufferAttribute(this.A, 3)); g.setAttribute('normal', g.attributes.aN); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * 2), 2));
    this.m = mk(g, mat, { to, ink, cull: false }); this.dir = V3(0, 0, 1); this.end = V3();
  }
  /** a,b ends; c control point; r(t) radius */
  set(a, c, b, r, wob = 0) {
    const { s, n, P, A } = this, p = V3(), T = V3(), U = V3(), S = V3(), N = V3(); let k = 0; const up = V3(0, 1, .01);
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t; p.set(0, 0, 0).addScaledVector(a, u * u).addScaledVector(c, 2 * u * t).addScaledVector(b, t * t);
      T.set(0, 0, 0).addScaledVector(a, -2 * u).addScaledVector(c, 2 * (u - t)).addScaledVector(b, 2 * t); if (T.lengthSq() < 1e-8) T.copy(b).sub(a); if (T.lengthSq() < 1e-8) T.set(0, 0, 1); T.normalize();
      S.crossVectors(Math.abs(T.y) > .95 ? V3(1, 0, 0) : up, T).normalize(); U.crossVectors(T, S);
      if (wob) { const w = Math.sin(t * 9 - G.uTime.value * 40) * wob * Math.sin(t * Math.PI); p.addScaledVector(S, w).addScaledVector(U, w * .6); }
      const R = r(t); for (let j = 0; j < s; j++) { const q = (j + .5) / s * Math.PI * 2; N.set(0, 0, 0).addScaledVector(S, Math.cos(q)).addScaledVector(U, Math.sin(q)); P[k] = p.x + N.x * R; P[k + 1] = p.y + N.y * R; P[k + 2] = p.z + N.z * R; A[k] = N.x; A[k + 1] = N.y; A[k + 2] = N.z; k += 3; }
    }
    P[k] = a.x; P[k + 1] = a.y; P[k + 2] = a.z; T.copy(c).sub(a).normalize(); A[k] = -T.x; A[k + 1] = -T.y; A[k + 2] = -T.z; k += 3; T.copy(b).sub(c); if (T.lengthSq() < 1e-6) T.copy(b).sub(a); T.normalize(); this.dir.copy(T); this.end.copy(b); P[k] = b.x; P[k + 1] = b.y; P[k + 2] = b.z; A[k] = T.x; A[k + 1] = T.y; A[k + 2] = T.z;
    this.g.attributes.position.needsUpdate = this.g.attributes.aN.needsUpdate = true;
  }
}
const aim = (o, dir, roll = 0, up = V3(0, 1, 0)) => { const m = new THREE.Matrix4().lookAt(dir, V3(), Math.abs(dir.y) > .98 ? V3(0, 0, -1) : up); o.quaternion.setFromRotationMatrix(m); o.rotateZ(roll); };
const white = 0xfffdf2, ink = 0x1c0b22;

/** Shared face rig: eyes with lids, pupils and drawn-on modes (hurt, happy, glow, slit). */
class Eye {
  constructor(to, p, r, lidMat, side, glow = 0xffe36b) {
    const g = this.g = new THREE.Group(); g.position.set(...p); to.add(g); this.r = r; this.side = side;
    this.ball = mk(geo.sph(r, 14, 10), toon(white, { flat: false, shade: 0xdfe6ff, em: .10 }), { to: g, s: [1, 1.04, .72] });
    this.pupil = mk(geo.sph(r * .54, 12, 8), toon(ink, { flat: false, em: .1 }), { to: g, s: [1, 1.05, .35], p: [0, 0, r * .62], ink: 0 });
    this.shine = mk(geo.sph(r * .15, 8, 6), fxmat('c=vec4(1.25,1.25,1.25,1.);', { opaque: 1 }), { to: g, p: [-r * .16, r * .2, r * .84], ink: 0, cast: false, s: [1, 1, .4] });
    this.lid = mk(new THREE.SphereGeometry(r * 1.09, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), lidMat, { to: g, s: [1, 1, .84], ink: 2.4 });
    const dark = fxmat(`c=vec4(${C(ink).toArray().join()},1.);`, { opaque: 1 });
    const bar = (a, b, w) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const m = mk(geo.box(d + w, w, w), dark, { ink: 0, cast: false }); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, r * .78); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); return m; };
    this.hurt = new THREE.Group(); const s = side, k = r * .62; this.hurt.add(bar([-k * s, k * .8], [k * .7 * s, 0], r * .2), bar([-k * s, -k * .8], [k * .7 * s, 0], r * .2)); g.add(this.hurt);
    this.happy = new THREE.Group(); this.happy.add(bar([-k, -k * .3], [0, k * .5], r * .2), bar([k, -k * .3], [0, k * .5], r * .2)); g.add(this.happy);
    this.gm = fxmat('float e=smoothstep(.0,1.,vO.y*0.+1.);c=vec4(gc*gi,1.);', { opaque: 1, ufrag: 'uniform vec3 gc;uniform float gi;', uniforms: { gc: { value: C(glow) }, gi: { value: 1.9 } } });
    this.glow = mk(geo.sph(r * .98, 14, 10), this.gm, { to: g, s: [1, 1, .76], ink: 3 }); this.set('normal');
  }
  set(m) { this.mode = m; const n = m === 'normal' || m === 'white'; this.ball.visible = m !== 'glow'; this.pupil.visible = m === 'normal'; this.shine.visible = m === 'normal'; this.hurt.visible = m === 'hurt'; this.happy.visible = m === 'happy'; this.glow.visible = m === 'glow'; }
  pose(px, py, ps, lid, tilt) {
    const r = this.r; this.pupil.position.set(px * r * .42, py * r * .42, r * .62 - (px * px + py * py) * r * .1); this.pupil.scale.set(ps, 1.05 * ps, .35); this.shine.position.set(px * r * .42 - r * .16, py * r * .42 + r * .2, r * .84); this.shine.scale.set(ps, ps, .4);
    this.lid.visible = lid > .03; this.lid.rotation.set(lerp(-.95, .62, lid), 0, 0); this.lid.rotation.order = 'ZXY'; this.lid.rotation.z = tilt * -this.side;
  }
}
const quat = new THREE.Quaternion(), eul = new THREE.Euler();
/** place a root; p.piv = height of the point it tumbles around */
const place = (R, p) => { R.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ'); R.scale.setScalar(p.sc); R.position.set(p.x, p.y, p.z); if (p.piv) { const h = p.piv * p.sc; R.position.y += h; R.position.sub(V3(0, h, 0).applyEuler(R.rotation)); } };

// ======================================================= DINO
export const D0 = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sc: 1, piv: 0, sq: 0, hx: 0, hy: 0, hz: 0, bp: 0, by: 0, br: 0, hp: 0, hyw: 0, hr: 0, jaw: 0, ba: -.22, bh: 0, px: 0, py: 0, ps: 1, lid: 0, lx: .74, ly: 1.12, lz: .16, lf: 0, lt: 1, lb: 0, rx: -.74, ry: 1.04, rz: .16, rf: 0, rt: 1, rb: 0, flx: .27, fly: 0, flz: .04, flp: 0, frx: -.27, fry: 0, frz: .04, frp: 0 };
export class Dino {
  constructor(scene) {
    const R = this.root = new THREE.Group(); scene.add(R); const B = this.body = new THREE.Group(); R.add(B);
    const M = this.mats = {}; const t = (n, c, o = {}) => M[n] = toon(c, { shade: 0xc3f0dc, ...o });
    t('g', 0x45b95e); t('g2', 0x4cc968); t('belly', 0xb9dd9c, { shade: 0xf0ecd8 }); t('jaw', 0xb4e294, { shade: 0xf0ecd8 }); t('brow', 0xdf6d2c, { shade: 0xffd0c0 }); t('foot', 0x3fb457); t('sole', 0x2f8044); t('dark', 0x4a1030); t('tongue', 0xe8607a); t('tooth', 0xfffbe8, { shade: 0xffffff });
    mk(geo.ico(1), M.g, { to: B, p: [0, 1.0, 0], s: [.60, .665, .57], r: [0, .3, 0], ink: 4 });
    mk(geo.sph(1, 12, 9), M.belly, { to: B, p: [0, .93, .30], s: [.345, .40, .335], r: [-.06, 0, 0], ink: 0 });
    const hd = this.head = new THREE.Group(); hd.position.set(0, 1.53, .07); B.add(hd);
    mk(geo.ico(2), M.g, { to: hd, p: [0, .22, -.02], s: [.325, .32, .30], ink: 4 });
    mk(geo.ico(1), M.g2, { to: hd, p: [0, .02, .28], s: [.365, .20, .30], r: [.05, .32, 0], ink: 3.6 });
    for (const s of [-1, 1]) { mk(geo.ico(0), M.g, { to: hd, p: [s * .095, .125, .475], s: .036, ink: 0 }); mk(geo.cone(.038, .13, 4), M.tooth, { to: hd, p: [s * .20, -.115, .44], r: [Math.PI, 0, s * .06], ink: 2.2 }); }
    this.mouth = mk(geo.ico(1), M.dark, { to: hd, p: [0, -.08, .22], s: [.27, .10, .24], ink: 0 });
    const jw = this.jaw = new THREE.Group(); jw.position.set(0, -.06, .02); hd.add(jw);
    mk(geo.ico(1), M.jaw, { to: jw, p: [0, -.165, .235], s: [.30, .145, .26], r: [0, .2, 0], ink: 3.4 });
    this.tongue = mk(geo.ico(1), M.tongue, { to: jw, p: [0, -.035, .25], s: [.15, .045, .17], ink: 0 });
    this.eyes = [1, -1].map(s => new Eye(hd, [s * .235, .245, .165], .152, M.g, s));
    this.eyes.forEach((e, i) => e.g.rotation.y = [.20, -.20][i]);
    this.brows = [1, -1].map(s => { const g = new THREE.Group(); g.position.set(s * .232, .435, .225); hd.add(g); mk(cbox(.25, .095, .10, .012), M.brow, { to: g, ink: 3 }); return g; });
    this.arm = [new Limb(M.g2, B, 6, 14), new Limb(M.g2, B, 6, 14)];
    this.fist = [1, -1].map(s => { const f = mk(fistGeo, M.g2, { to: B, ink: 4 }); f.visible = false; return f; });
    this.mitts = [1, -1].map(s => { const f = new THREE.Group(); const m = toon(0xe23b3b, { shade: 0xffc0d0 }), w = toon(0xfff6ee); mk(mittGeo, m, { to: f, s: [s * .24, .24, .24], p: [0, 0, .10] }); mk(geo.tor(.12, .05, 5, 8), w, { to: f, p: [0, 0, -.03] }); f.visible = false; B.add(f); return f; });
    this.leg = [0, 1].map(() => new Limb(M.g, R, 6, 2));
    this.foot = [0, 1].map(() => { const g = new THREE.Group(); R.add(g); mk(cbox(.36, .115, .46, .012), M.foot, { to: g, p: [0, .10, .06], ink: 3.6 }); mk(cbox(.365, .045, .465, .008), M.sole, { to: g, p: [0, .0225, .06], ink: 3.4 }); return g; });
    this.p = { ...D0 }; this.flash = 0; this.eyeMode = 'normal'; this.dead = 0;
  }
  setEyes(m) { this.eyeMode = m; this.eyes.forEach(e => e.set(m)); }
  tint(k, c = 0xffffff) { for (const n in this.mats) { this.mats[n].uniforms.uFlash.value = k; this.mats[n].uniforms.uFlashC.value.set(c); } }
  set(o) { Object.assign(this.p, o); return this; }
  apply() {
    const p = this.p, B = this.body, R = this.root; place(R, p);
    const k = 1 + p.sq; B.position.set(p.hx, p.hy, p.hz); B.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); B.rotation.set(p.bp, p.by, p.br, 'YXZ');
    this.head.rotation.set(p.hp, p.hyw, p.hr, 'YXZ'); this.jaw.rotation.x = p.jaw * .75; this.jaw.position.y = -.06 - p.jaw * .06; this.mouth.scale.set(.27, .07 + p.jaw * .13, .24); this.mouth.position.y = -.07 - p.jaw * .09; this.tongue.visible = p.jaw > .12;
    this.eyes.forEach((e, i) => e.pose(p.px, p.py, p.ps, p.lid, p.ba * .8));
    this.brows.forEach((b, i) => { const s = i ? -1 : 1; b.rotation.z = p.ba * s; b.position.y = .435 + p.bh * .055 - Math.max(0, p.ba) * .07; });
    B.updateMatrix(); const sh = V3(), hn = V3(), mid = V3();
    [['l', 1], ['r', -1]].forEach(([n, s], i) => {
      sh.set(s * .50, 1.10, .08); hn.set(p[n + 'x'], p[n + 'y'], p[n + 'z']); const f = p[n + 'f'], d = hn.distanceTo(sh); mid.copy(sh).lerp(hn, .5); mid.y += p[n + 'b'] * d; mid.x += s * Math.abs(p[n + 'b']) * d * .4;
      const thick = p[n + 't'], gr = Math.max(0, f - .32); this.arm[i].set(sh, mid, hn, t => (.072 + .008 * t) * thick * (1 + gr * .55 * t) + gr * .10 * t * t, d > 1.2 ? .02 * Math.min(4, d) : 0);
      const F = this.fist[i]; F.visible = f > .02; if (F.visible) { F.position.copy(hn).addScaledVector(this.arm[i].dir, f * .30); F.scale.set(f * s, f, f); aim(F, this.arm[i].dir, p[n + 'o'] || 0); }
      const M = this.mitts[i]; if (M.visible) { M.position.copy(hn); aim(M, this.arm[i].dir); }
    });
    [['fl', 1], ['fr', -1]].forEach(([n, s], i) => {
      const F = this.foot[i]; F.position.set(p[n + 'x'], p[n + 'y'], p[n + 'z']); F.rotation.set(p[n + 'p'], s * .08, 0); sh.set(s * .22, .50, 0).applyMatrix4(B.matrix); hn.set(0, .14, 0).applyEuler(F.rotation).add(F.position); mid.copy(sh).lerp(hn, .5); this.leg[i].set(sh, mid, hn, () => .085);
    });
  }
  /** world position of a hand / head */
  hand(i) { this.root.updateMatrixWorld(); const n = i ? 'r' : 'l', p = this.p; return V3(p[n + 'x'], p[n + 'y'], p[n + 'z']).applyMatrix4(this.body.matrixWorld); }
  /** put a hand at a world point */
  reach(i, w) { const p = this.p; place(this.root, p); const k = 1 + p.sq; this.body.position.set(p.hx, p.hy, p.hz); this.body.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); this.body.rotation.set(p.bp, p.by, p.br, 'YXZ'); this.root.updateMatrixWorld(true); const v = this.body.worldToLocal(w.clone()); const n = i ? 'r' : 'l'; p[n + 'x'] = v.x; p[n + 'y'] = v.y; p[n + 'z'] = v.z; }
}

// ======================================================= SANTA
export const S0 = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sc: 1, piv: 0, sq: 0, hx: 0, hy: 0, hz: 0, bp: 0, by: 0, br: 0, hp: 0, hyw: 0, hr: 0, jaw: 0, ba: 0, bh: 0, px: 0, py: 0, ps: 1, lid: 0, lx: 1.25, ly: 1.15, lz: .35, lf: .46, lt: 1, le: .5, rx: -1.25, ry: 1.15, rz: .35, rf: .46, rt: 1, re: .5, flx: .40, fly: 0, flz: 0, flp: 0, frx: -.40, fry: 0, frz: 0, frp: 0, cor: 0 };
export class Santa {
  constructor(scene) {
    const R = this.root = new THREE.Group(); scene.add(R); const B = this.body = new THREE.Group(); R.add(B); const cor = this.cor = { value: 0 };
    const M = this.mats = {}; const t = (n, c, o = {}) => M[n] = toon(c, { cor, seed: Object.keys(M).length * 3.7, ...o });
    t('red', 0xd8282f, { shade: 0xffb4d0, corC: 0x5f2199 }); t('red2', 0xc21f2a, { shade: 0xffb4d0, corC: 0x541c8a, flat: false }); t('fur', 0xf6f0e6, { shade: 0xf4f0ff, corC: 0xe3c4ff }); t('skin', 0xf2b48c, { shade: 0xffd6d6, corC: 0x6d4aae }); t('nose', 0xe5705c, { shade: 0xffd6d6, corC: 0xd84bd0 }); t('black', 0x2b2433, { shade: 0xffffff, corC: 0x1b1030 }); t('gold', 0xf5c542, { shade: 0xffe0c0, corC: 0xffd23f }); t('beard', 0xf8f4ec, { shade: 0xeeeaff, corC: 0xecd8ff }); t('brow', 0xf8f4ec, { shade: 0xeeeaff, corC: 0x2a0f4c }); t('boot', 0x2a2230, { corC: 0x1d1236 }); t('mitt', 0x2f7d4c, { shade: 0xd0f0e8, corC: 0xc22fb4 }); t('mouth', 0x3a0f1c, { cor: null }); t('teeth', 0xfffbe8, { cor: null });
    mk(geo.ico(2), M.red, { to: B, p: [0, 1.62, 0], s: [.93, .90, .80], ink: 4.4 });
    mk(geo.cyl(.86, 1.02, .55, 14), M.red, { to: B, p: [0, 1.06, 0], s: [1, 1, .87], ink: 4 });
    mk(geo.tor(1.0, .135, 6, 14), M.fur, { to: B, p: [0, .82, 0], r: [Math.PI / 2, 0, 0], s: [1, .88, 1], ink: 3.6 });
    mk(geo.ico(2), M.fur, { to: B, p: [0, 1.60, .055], s: [.15, .885, .80], ink: 2.6 });
    mk(geo.cyl(.955, .985, .24, 14), M.black, { to: B, p: [0, 1.30, 0], s: [1, 1, .885], ink: 3.6 });
    const bk = new THREE.Group(); bk.position.set(0, 1.30, .885); B.add(bk); mk(cbox(.46, .38, .09, .03), M.gold, { to: bk, ink: 3 }); mk(cbox(.28, .21, .10, .02), M.black, { to: bk, p: [0, 0, .012], ink: 0 });
    mk(geo.tor(.46, .16, 6, 12), M.fur, { to: B, p: [0, 2.28, .03], r: [Math.PI / 2 + .1, 0, 0], ink: 3.4 });
    const hd = this.head = new THREE.Group(); hd.position.set(0, 2.34, .10); B.add(hd);
    mk(geo.ico(2), M.skin, { to: hd, p: [0, .30, 0], s: [.42, .44, .40], ink: 4 }); mk(geo.ico(1), M.nose, { to: hd, p: [0, .27, .43], s: [.105, .09, .10], ink: 2.8 });
    for (const s of [-1, 1]) { mk(geo.ico(1), M.skin, { to: hd, p: [s * .42, .27, .0], s: [.07, .11, .08], ink: 2.6 }); mk(geo.ico(1), M.nose, { to: hd, p: [s * .24, .19, .33], s: [.09, .07, .05], ink: 0 }); }
    this.eyes = [1, -1].map(s => new Eye(hd, [s * .165, .385, .325], .098, M.skin, s, 0xff4dff));
    this.brows = [1, -1].map(s => { const g = new THREE.Group(); g.position.set(s * .175, .53, .37); hd.add(g); mk(hull([[-.15 * s, -.045, .03], [-.15 * s, .06, .03], [.17 * s, .10, -.02], [.24 * s, .02, -.05], [.12 * s, -.05, 0], [-.15 * s, -.03, -.06], [-.15 * s, .05, -.06], [.2 * s, .08, -.1]]), M.brow, { to: g, ink: 3 }); return g; });
    // beard: angular clumps
    const bd = this.beard = new THREE.Group(); bd.position.set(0, .16, .12); hd.add(bd); const cl = [];
    const clump = (x, y, z, w, l, rz, rx = 0) => cl.push(xf(new THREE.OctahedronGeometry(1, 1), [x + Math.sin(rz) * l * .5, y - Math.cos(rz) * l * .55, z], [rx, 0, rz], [w, l * .72, w * .75]));
    clump(0, .06, .36, .17, 1.02, 0, -.30); clump(.17, .07, .32, .15, .90, .22, -.28); clump(-.17, .07, .32, .15, .90, -.22, -.28); clump(.31, .12, .20, .14, .78, .46, -.22); clump(-.31, .12, .20, .14, .78, -.46, -.22); clump(.38, .24, .02, .12, .62, .66, -.1); clump(-.38, .24, .02, .12, .62, -.66, -.1); clump(.09, .10, .26, .2, .72, .1, -.2); clump(-.09, .10, .26, .2, .72, -.1, -.2);
    mk(merge(cl), M.beard, { to: bd, ink: 4 });
    this.mo = new THREE.Group(); this.mo.position.set(0, .07, .36); hd.add(this.mo); mk(geo.ico(1), M.mouth, { to: this.mo, s: [.17, .10, .10], ink: 2.6 }); this.tt = mk(cbox(.22, .05, .05, .01), M.teeth, { to: this.mo, p: [0, .05, .075], ink: 0 });
    for (const s of [-1, 1]) mk(xf(new THREE.OctahedronGeometry(1, 1), [s * .15, 0, 0], [0, 0, s * -.32], [.20, .075, .085]), M.beard, { to: hd, p: [0, .17, .40], ink: 3 });
    mk(geo.tor(.40, .105, 6, 12), M.fur, { to: hd, p: [0, .56, -.02], r: [Math.PI / 2 - .14, 0, 0], ink: 3.6 });
    this.hat = new Limb(M.red, hd, 8, 7, 4); this.pom = mk(geo.ico(1), M.fur, { to: hd, s: .13, ink: 3.4 }); this.hx = new Spring(60, 6); this.hz = new Spring(60, 6); this.bs = new Spring(80, 8);
    this.arm = [new Limb(M.red2, B, 8, 8, 4), new Limb(M.red2, B, 8, 8, 4)];
    this.cuff = [0, 1].map(() => mk(geo.tor(.17, .085, 6, 10), M.fur, { to: B, ink: 3.2 })); this.fist = [0, 1].map(() => mk(fistGeo, M.mitt, { to: B, ink: 4 }));
    this.leg = [0, 1].map(() => new Limb(M.red2, R, 8, 4, 4));
    this.foot = [0, 1].map(() => { const g = new THREE.Group(); R.add(g); mk(hull([[-.2, 0, -.26], [.2, 0, -.26], [-.21, 0, .42], [.21, 0, .42], [-.2, .2, .46], [.2, .2, .46], [-.18, .34, .12], [.18, .34, .12], [-.2, .58, -.22], [.2, .58, -.22], [-.19, .58, .1], [.19, .58, .1]]), M.boot, { to: g, ink: 4 }); mk(geo.tor(.20, .085, 6, 10), M.fur, { to: g, p: [0, .60, -.05], r: [Math.PI / 2, 0, 0], ink: 3 }); return g; });
    this.p = { ...S0 }; this.last = V3(); this.vel = V3(); this.first = true; this.eyeMode = 'normal'; this.hold = new THREE.Group(); B.add(this.hold);
  }
  setEyes(m) { this.eyeMode = m; this.eyes.forEach(e => e.set(m)); }
  tint(k, c = 0xffffff) { for (const n in this.mats) { this.mats[n].uniforms.uFlash.value = k; this.mats[n].uniforms.uFlashC.value.set(c); } }
  set(o) { Object.assign(this.p, o); return this; }
  apply(dt = 1 / 24) {
    const p = this.p, B = this.body, R = this.root; this.cor.value = p.cor; place(R, p);
    const k = 1 + p.sq; B.position.set(p.hx, p.hy, p.hz); B.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); B.rotation.set(p.bp, p.by, p.br, 'YXZ'); this.head.rotation.set(p.hp, p.hyw, p.hr, 'YXZ');
    this.mo.scale.set(1 + p.jaw * .5, .25 + p.jaw * 1.5, 1); this.mo.position.y = .085 - p.jaw * .07; this.eyes.forEach(e => e.pose(p.px, p.py, p.ps, p.lid, p.ba * .8)); this.brows.forEach((b, i) => { b.rotation.z = p.ba * (i ? -1 : 1); b.position.y = .53 + p.bh * .06 - Math.max(0, p.ba) * .07; });
    // springy hat and beard react to world motion
    R.updateMatrixWorld(true); const w = V3(0, .6, 0).applyMatrix4(this.head.matrixWorld); if (this.first) { this.last.copy(w); this.first = false; } const v = w.clone().sub(this.last).divideScalar(Math.max(dt, 1e-3) * p.sc); this.last.copy(w); quat.setFromRotationMatrix(this.head.matrixWorld).invert(); v.applyQuaternion(quat);
    const fx = this.hx.step(clamp(-v.x * .05, -.8, .8) + n1(G.uTime.value * .7, 3) * .05, dt), fz = this.hz.step(clamp(-v.z * .06, -.9, .6), dt), fb = this.bs.step(clamp(v.z * .05 + Math.max(0, -v.y) * .04 - v.y * .02, -.9, .5), dt); this.beard.rotation.set(-fb * 1.1 + p.jaw * .10 * -1, 0, fx * .5);
    const a = V3(0, .56, -.03), b = V3(.52 + fx * .8, 1.02 - Math.abs(fx) * .1, -.34 + fz * .8), c = V3(.0 + fx * .2, 1.36, -.06 + fz * .3); this.hat.set(a, c, b, t => lerp(.39, .05, Math.pow(t, .85))); this.pom.position.copy(b);
    const sh = V3(), hn = V3(), mid = V3(), po = V3();
    [['l', 1], ['r', -1]].forEach(([n, s], i) => {
      sh.set(s * .70, 1.98, .02); hn.set(p[n + 'x'], p[n + 'y'], p[n + 'z']); const f = p[n + 'f'], d = hn.distanceTo(sh), sl = Math.max(0, 1.55 - d); mid.copy(sh).lerp(hn, .5); po.set(s * .8, -.7, -.5).normalize(); mid.addScaledVector(po, sl * .75 + p[n + 'e'] * .25);
      const T = p[n + 't'], gr = Math.max(0, f - .5); this.arm[i].set(sh, mid, hn, t => lerp(.30, .20, t) * T + gr * .22 * t * t, d > 3 ? .03 * Math.min(5, d) : 0); const L = this.arm[i].dir;
      this.cuff[i].position.copy(hn); aim(this.cuff[i], L); this.cuff[i].scale.setScalar(Math.max(1, T * .9) + gr * 1.5); const F = this.fist[i]; F.position.copy(hn).addScaledVector(L, f * .48); F.scale.set(f * s, f, f); aim(F, L, p[n + 'o'] || 0);
    });
    B.updateMatrix();[['fl', 1], ['fr', -1]].forEach(([n, s], i) => { const F = this.foot[i]; F.position.set(p[n + 'x'], p[n + 'y'], p[n + 'z']); F.rotation.set(p[n + 'p'], s * .22, 0, 'YXZ'); sh.set(s * .40, 1.0, 0).applyMatrix4(B.matrix); hn.set(0, .55, -.05).applyEuler(F.rotation).add(F.position); mid.copy(sh).lerp(hn, .5); mid.z += Math.max(0, .55 - sh.distanceTo(hn)) * .8; this.leg[i].set(sh, mid, hn, t => lerp(.30, .23, t)); });
  }
  hand(i) { this.root.updateMatrixWorld(true); const n = i ? 'r' : 'l', p = this.p; return V3(p[n + 'x'], p[n + 'y'], p[n + 'z']).applyMatrix4(this.body.matrixWorld); }
}
Santa.prototype.reach = Dino.prototype.reach;

// ======================================================= GRIMACE
export const G0 = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sc: 1, piv: 0, sq: 0, bp: 0, by: 0, br: 0, jaw: 0, ba: 0, px: 0, py: 0, ps: 1, lid: .42, lx: 1.45, ly: .95, lz: .3, rx: -1.45, ry: .95, rz: .3, lf: 1, rf: 1, dent: 0 };
export class Grimace {
  constructor(scene, o = {}) {
    const R = this.root = new THREE.Group(); scene.add(R); const B = this.body = new THREE.Group(); R.add(B); const M = this.mats = {}, titan = o.titan; const vert = `float dd=length((position-vec3(uDn.xyz))*vec3(1.,1.,.8));float dk=uDn.w*exp(-dd*dd*2.6);p.z-=dk*1.25;p.xy+=normalize(position.xy-uDn.xy+1e-4)*uDn.w*exp(-(dd-.9)*(dd-.9)*7.)*.20;`; this.dn = { value: new THREE.Vector4(0, 1.35, .7, 0) };
    const t = (n, c, q = {}) => M[n] = toon(c, { flat: false, vert, uvert: 'uniform vec4 uDn;', uniforms: { uDn: this.dn }, ...q });
    t('p', titan ? 0x5b2f9c : 0x7d50bd, { shade: 0xffd0ff, em: titan ? .06 : 0 }); t('l', titan ? 0x6b3aae : 0x8f62cc, { shade: 0xffd0ff }); t('m', 0x2a0a30); t('tooth', 0xfffbe8); t('br', 0x36184f);
    const pr = [[0, 0], [.72, .02], [1.04, .22], [1.12, .55], [1.05, .95], [.90, 1.35], [.70, 1.72], [.55, 2.05], [.40, 2.32], [.20, 2.48], [0, 2.53]].map(q => new THREE.Vector2(...q)); const g = new THREE.LatheGeometry(pr, titan ? 26 : 16); mk(g, M.p, { to: B, s: [1, 1, .86], ink: 5 });
    this.arm = [new Limb(M.p, B, 8, 8, 5), new Limb(M.p, B, 8, 8, 5)]; this.hnd = [0, 1].map(() => mk(geo.ico(1), M.p, { to: B, s: .26, ink: 5 })); for (const s of [-1, 1]) mk(geo.ico(1), M.l, { to: R, p: [s * .5, .12, .45], s: [.42, .2, .52], ink: 4.5 });
    const f = this.face = new THREE.Group(); f.position.set(0, 1.92, .46); B.add(f); this.eyes = [1, -1].map(s => new Eye(f, [s * .17, .12, .02], .15, M.p, s, 0xffe14d)); this.brows = [1, -1].map(s => { const b = new THREE.Group(); b.position.set(s * .18, .33, .06); f.add(b); mk(cbox(.24, .06, .07, .015), M.br, { to: b, ink: 0 }); return b; });
    // grin: crescent
    const grin = (h, d) => { const sp = new THREE.Shape(); sp.moveTo(-.36, .05); sp.quadraticCurveTo(0, -.12, .36, .05); sp.quadraticCurveTo(0, -.12 - h, -.36, .05); return new THREE.ExtrudeGeometry(sp, { depth: d, bevelEnabled: false, curveSegments: 10 }); };
    this.grin = mk(grin(.42, .12), M.m, { to: f, p: [0, -.16, .10], ink: 3 }); this.teeth = mk(grin(.13, .125), M.tooth, { to: f, p: [0, -.165, .10], ink: 0 }); this.p = { ...G0 };
  }
  setEyes(m) { this.eyes.forEach(e => e.set(m)); }
  tint(k, c = 0xffffff) { for (const n in this.mats) { this.mats[n].uniforms.uFlash.value = k; this.mats[n].uniforms.uFlashC.value.set(c); } }
  set(o) { Object.assign(this.p, o); return this; }
  apply() {
    const p = this.p, B = this.body, R = this.root; this.dn.value.w = p.dent; place(R, p); const k = 1 + p.sq; B.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); B.rotation.set(p.bp, p.by, p.br, 'YXZ');
    this.eyes.forEach(e => e.pose(p.px, p.py, p.ps, p.lid, p.ba * .8)); this.brows.forEach((b, i) => b.rotation.z = p.ba * (i ? -1 : 1)); this.grin.scale.y = 1 + p.jaw * 1.4; this.face.position.z = .46 - p.dent * .75; this.face.scale.set(1 + p.dent * .25, 1 - p.dent * .25, 1);
    [['l', 1], ['r', -1]].forEach(([n, s], i) => { const a = V3(s * .72, 1.35, .05), b = V3(p[n + 'x'], p[n + 'y'], p[n + 'z']), m = a.clone().lerp(b, .5); m.y += .18; m.x += s * .12; this.arm[i].set(a, m, b, t => lerp(.26, .22, t)); this.hnd[i].position.copy(b); this.hnd[i].scale.setScalar(.27 * p[n + 'f']); });
  }
}
