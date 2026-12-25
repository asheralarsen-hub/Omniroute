// The villain: an original horned iron ogre. Black-violet armour, crimson light, a sword as big as a bus.
import { T, part, xf, ico, box, cyl, cone, sph, loft, celMat } from './gfx.js';
const A = 0x3a2a5c, A2 = 0x553d80, A3 = 0x241838, TR = 0xe8a53c, CR = 0xc4233f, BN = 0xf0e2c4, HOT = 0xff4a35, ST = 0x8d93b8, ST2 = 0x5d6288;
export const GREST = { x: 0, y: 0, z: 0, ry: 0, rx: 0, rz: 0, s: 1, hy: 0, tx: 0, ty: 0, tz: 0, hx: 0, hY: 0, hz: 0, sRx: 0, sRz: .25, sRy: 0, eR: .35, sLx: 0, sLz: .25, sLy: 0, eL: .35, wx: 0, wy: 0, wz: 0,
  tR: 0, kR: 0, tL: 0, kL: 0, spr: .16, glow: 1, shock: 0, cape: 0, sword: 1, crack: 0, jaw: 0 };
export function makeSword() {
  // sword: held in the right fist, blade along +z of the fist
  const sword = new T.Group();
  sword.add(part([[cyl(.17, .17, 2.4, 6), 0x5a2030, xf(0, 0, -.35, Math.PI / 2)], [ico(.32, 0), TR, xf(0, 0, -1.65)], [box(1.0, 2.4, .5), TR, xf(0, 0, 1.0)]], { width: .06 }));
  const prof = (z, a, b, w) => [z, [[-w, a], [0, a - .16], [w, a], [w * .5, b], [0, b + .1], [-w * .5, b]]];
  const blade = part([[loft([prof(1.2, -.75, .75, .17), prof(8.0, -1.05, 1.0, .17), prof(9.1, -1.2, .3, .15), prof(10.3, -1.3, -1.1, .05)]), ST, null]], { width: .07 }); sword.add(blade);
  const edge = part([[loft([[1.3, [[-.06, -.9], [.06, -.9], [.06, -.72], [-.06, -.72]]], [8, [[-.06, -1.24], [.06, -1.24], [.06, -1.0], [-.06, -1.0]]], [10.35, [[-.04, -1.5], [.04, -1.5], [.04, -1.22], [-.04, -1.22]]]]), HOT, null, 2.3]], { outline: false }); sword.add(edge);
  const stub = part([[loft([prof(1.2, -.75, .75, .17), prof(2.3, -.8, .5, .17), prof(2.9, -.6, -.1, .12)]), ST, null]], { width: .07 }); sword.add(stub);
  return { sword, blade, edge, stub };
}
export function makeGiant() {
  const root = new T.Group(), pel = new T.Group(), tor = new T.Group(), head = new T.Group(); root.add(pel); pel.position.y = 5; pel.add(tor); tor.position.y = .5;
  pel.add(part([[cyl(1.35, 1.0, 1.1, 6), A3, xf(0, .1, 0, 0, 0, 0, 1, 1, .75)], [box(.9, 1.7, .22), CR, xf(0, -.9, .72, .08)], [box(.95, .22, .3), TR, xf(0, .05, .8)], ...[-1, 1].map(s => [box(.75, 1.2, .2), A2, xf(s * .95, -.45, .45, .1, s * .5, s * .12)])], { width: .07 }));
  tor.add(part([[cyl(2.35, 1.2, 3.3, 6), A, xf(0, 1.75, 0, 0, Math.PI / 6, 0, 1, 1, .72)], [cyl(1.3, 2.3, .8, 6), A3, xf(0, 3.7, 0, 0, Math.PI / 6, 0, 1, 1, .72)],
    [box(1.75, 1.5, .5), A2, xf(-.92, 2.5, 1.18, -.1, -.22, .06)], [box(1.75, 1.5, .5), A2, xf(.92, 2.5, 1.18, -.1, .22, -.06)], ...[0, 1, 2].map(i => [box(1.7 - i * .22, .34, .4), A3, xf(0, 1.45 - i * .46, 1.12 - i * .13)])], { width: .07 }));
  const core = part([[new T.OctahedronGeometry(.62, 0), HOT, xf(0, 2.35, 1.62, 0, 0, 0, .8, 1.2, .5), 2.3]], { width: .06 }); tor.add(core);
  // head: helm, horns, visor, mane
  head.position.set(0, 4.3, .35); head.scale.setScalar(1.32); tor.add(head);
  head.add(part([[ico(1.02, 1), A2, xf(0, .55, 0, 0, 0, 0, .95, 1.05, 1)], [cyl(.95, .55, .9, 6), A3, xf(0, -.1, .35, 0, Math.PI / 6, 0, .95, 1, .8)], [box(.24, 1.5, .3), TR, xf(0, .95, .9, -.35)], [box(1.7, .3, .4), A3, xf(0, .78, .82, .1)],
    ...[-.5, -.25, 0, .25, .5].map(x => [cone(.1, .34, 4), BN, xf(x, -.32, 1.02 - Math.abs(x) * .3, Math.PI)])], { width: .055 }));
  const horn = s => { const l = []; let x = s * .75, y = .95, z = 0, a = s * -1.15; for (let i = 0; i < 5; i++) { const r = .34 - i * .062, h = .82 - i * .06; l.push([cyl(Math.max(.015, r - .062), r, h, 5), i % 2 ? 0xd9c49a : BN, xf(x - Math.sin(a) * h * .42, y + Math.cos(a) * h * .42, z, 0, 0, a)]); x -= Math.sin(a) * h * .84; y += Math.cos(a) * h * .84; a += s * .36; } return l; };
  head.add(part([...horn(1), ...horn(-1)], { width: .055 }));
  const mane = []; for (let i = 0; i < 9; i++) { const a = -1.15 + i * .29; mane.push([cone(.3, 1.9 + (i % 2) * .8, 4), i % 2 ? CR : 0x8f1532, xf(Math.sin(a) * .75, .95 + Math.cos(a) * .55, -.75 - (i % 3) * .1, -1.05, 0, -a * .8)]); } const mn = part(mane, { width: .055 }); head.add(mn);
  const eyes = part([-1, 1].map(s => [loft([[-.12, s < 0 ? [[-.8, .3], [-.1, -.02], [-.14, -.14], [-.7, -.12]] : [[.1, -.02], [.8, .3], [.7, -.12], [.14, -.14]]], [.06, s < 0 ? [[-.76, .26], [-.12, -.03], [-.16, -.12], [-.68, -.1]] : [[.12, -.03], [.76, .26], [.68, -.1], [.16, -.12]]]]), 0xffc23a, xf(0, .5, 1.1), 2.5]), { mat: celMat({ side: T.DoubleSide }), outline: false }); head.add(eyes);
  const sh = part([-1, 1].flatMap(s => [[sph(1, 14, 10), 0xffffff, xf(s * .44, .5, 1.0, 0, 0, 0, .37, .42, .14), 1], [sph(1, 8, 6), 0x1b0b22, xf(s * .4, .47, 1.14, 0, 0, 0, .07, .08, .05), 1]]), { width: .05 }); head.add(sh);
  // arms
  const arm = s => { const S = new T.Group(); S.position.set(s * 2.35, 3.35, 0); tor.add(S); const E = new T.Group(); E.position.y = -2.35; const F = new T.Group(); F.position.y = -2.5;
    S.add(part([[ico(1.25, 1), A2, xf(s * .22, .2, 0, 0, 0, 0, 1.1, .95, 1.1)], [cone(.32, 1.4, 5), BN, xf(s * .75, 1.35, 0, 0, 0, -s * .4)], [cone(.27, 1.1, 5), BN, xf(s * 1.45, .75, .1, 0, 0, -s * 1.05)], [cone(.24, .9, 5), BN, xf(-s * .1, 1.45, .15)], [cyl(.55, .5, 2.2, 6), A3, xf(0, -1.3, 0)]], { width: .065 }));
    S.add(E); E.add(part([[ico(.58, 0), TR, null], [cyl(.55, .98, 2.2, 6), A, xf(0, -1.15, 0)], [cyl(1.04, 1.04, .26, 6), TR, xf(0, -2.1, 0)], [cone(.22, .9, 4), BN, xf(s * .85, -1.2, -.2, 0, 0, -s * 1.3)]], { width: .065 })); E.add(F);
    F.add(part([[box(1.35, 1.25, 1.35), A2, xf(0, -.45, 0)], ...[-.48, -.16, .16, .48].map(x => [box(.29, .55, .5), A3, xf(x, -.72, .66)]), [box(.42, .5, .9), A3, xf(-s * .72, -.3, .4)]], { width: .06 })); return { S, E, F, s }; };
  const aR = arm(-1), aL = arm(1);
  const { sword, blade, edge, stub } = makeSword(); sword.position.set(0, -.55, .1); aR.F.add(sword);
  // legs
  const leg = s => { const H = new T.Group(); H.position.set(s * .85, -.3, 0); pel.add(H); const K = new T.Group(); K.position.y = -2.2; const F = new T.Group(); F.position.y = -2.1;
    H.add(part([[cyl(.8, .55, 2.2, 6), A, xf(0, -1.0, 0)], [box(1, 1.1, .3), A2, xf(0, -.9, .6, -.05)]], { width: .065 })); H.add(K);
    K.add(part([[ico(.62, 0), TR, xf(0, 0, .2)], [cyl(.55, .85, 2.0, 6), A3, xf(0, -1.05, 0)], [box(.9, 1.5, .35), A2, xf(0, -1.0, .6, .06)]], { width: .065 })); K.add(F);
    F.add(part([[box(1.4, .55, 2.3), A2, xf(0, -.13, .4)], ...[-.42, 0, .42].map(x => [cone(.2, .7, 4), BN, xf(x, -.2, 1.75, Math.PI / 2)])], { width: .065 })); return { H, K, F, s }; };
  const lR = leg(-1), lL = leg(1);
  // cape: a grid deformed on the CPU
  const NX = 9, NY = 8, cg = new T.PlaneGeometry(1, 1, NX, NY).toNonIndexed(), base = cg.attributes.position.clone(), n = base.count;
  cg.setAttribute('sn', new T.Float32BufferAttribute(new Float32Array(n * 3).fill(.577), 3)); const cc = new Float32Array(n * 4), c1 = new T.Color(0x9c1b38); for (let i = 0; i < n; i++) cc.set([c1.r, c1.g, c1.b, .1], i * 4); cg.setAttribute('col', new T.Float32BufferAttribute(cc, 4));
  const cape = new T.Mesh(cg, celMat({ side: T.DoubleSide })); cape.frustumCulled = false; tor.add(cape);
  const set = (p, t = 0) => {
    root.position.set(p.x, p.y, p.z); root.rotation.set(p.rx, p.ry, p.rz, 'YXZ'); root.scale.setScalar(p.s); pel.position.y = 5 + p.hy;
    tor.rotation.set(p.tx, p.ty, p.tz); head.rotation.set(p.hx, p.hY, p.hz);
    for (const [a, x, y, z, e] of [[aR, p.sRx, p.sRy, p.sRz, p.eR], [aL, p.sLx, p.sLy, p.sLz, p.eL]]) { a.S.rotation.set(-x, a.s * y, a.s * z, 'YXZ'); a.E.rotation.x = -e; }
    aR.F.rotation.set(p.wx, p.wy, p.wz);
    for (const [l, th, k] of [[lR, p.tR, p.kR], [lL, p.tL, p.kL]]) { l.H.rotation.set(-th, 0, l.s * p.spr); l.K.rotation.x = k; l.F.rotation.set(th - k, 0, -l.s * p.spr); }
    sword.visible = p.sword > 0; blade.visible = edge.visible = p.sword >= 1; stub.visible = p.sword < 1;
    eyes.visible = p.shock < .5 && p.glow > 0; sh.visible = p.shock >= .5; core.scale.setScalar(.9 + .12 * Math.sin(t * 9));
    const q = cg.attributes.position; for (let i = 0; i < n; i++) { const u = base.getX(i), v = .5 - base.getY(i), f = p.cape; const w = Math.sin(v * 5 - t * 6 + u * 4) * .35 * v + Math.sin(v * 9 - t * 9 + u * 9) * .12 * v;
      const rag = v > .95 ? (Math.abs(Math.sin(u * 23)) * .9) : 0; q.setXYZ(i, u * (3.6 + v * 2.6) + w * .4, 3.7 - (v * 7.2 - rag) * Math.cos(f * 1.2 * v), -1.15 - v * .7 - (v * 7.2 - rag) * Math.sin(f * 1.2 * v) + w - Math.abs(u) * -1.1 * (1 - v)); } q.needsUpdate = true;
    root.updateMatrixWorld(true);
  };
  const at = n => { const v = new T.Vector3(); if (n === 'tip') return sword.localToWorld(v.set(0, -1.2, 9.8)); if (n === 'mid') return sword.localToWorld(v.set(0, -1.1, 6)); if (n === 'chest') return tor.localToWorld(v.set(0, 2.3, 1.3)); if (n === 'eyes') return head.localToWorld(v.set(0, .5, 1)); ({ head, fR: aR.F, fL: aL.F, tor })[n].getWorldPosition(v); return v; };
  return { root, set, at, sword };
}
