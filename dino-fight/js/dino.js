// The hero: rebuilt from the user's picture (proportions measured in body radii: body 1.0, head .58, snout .54 wide …)
import { T, part, xf, ico, box, cyl, cone, sph, celMat } from './gfx.js';
const G = 0x46c25f, GH = 0x4ecb66, GD = 0x2a8a45, GS = 0x2e7d45, BEL = 0xb4d59a, JAW = 0xbfe79c, WHT = 0xfffdf0, PUP = 0x1b0b22, ORG = 0xe96c2c, MAW = 0x6a1230, TNG = 0xe8607a;
export const REST = {
  x: 0, y: 0, z: 0, ry: 0, rx: 0, rz: 0, s: 1, sq: 1, bx: 0, by: 0, bz: 0, hx: 0, hy: 0, hz: 0, hup: 0, jaw: 0, bL: -1, bR: -1, bup: 0, pup: 1, lx: 0, ly: 0, blink: 0,
  aLy: .25, aLz: .1, aRy: .25, aRz: .1, aS: 1, lL: 0, lR: 0, fL: 0, fR: 0, uL: 0, uR: 0, tail: 0, tw: 0, pow: 0, teeth: 0, glow: 0,
};
export const WORRY = { bL: -1, bR: -1, pup: 1, teeth: 0 }, ANGRY = { bL: 1, bR: 1, pup: .72, teeth: 1 };

export function makeDino(o = {}) {
  const root = new T.Group(), sq = new T.Group(), hip = new T.Group(), body = new T.Group(), head = new T.Group(); root.add(sq); sq.add(hip); hip.add(body); body.add(head);
  const P = o.ghost ? l => part(l, { mat: o.ghost, outline: false }) : (l, q) => part(l, q);
  hip.position.y = 1.0;
  // body: 80-face icosphere, slightly pear-shaped, with the quad-faceted belly set into the front
  body.add(P([[ico(1, 1), G, xf(0, .5, 0, .1, .35, 0, 1.0, 1.04, .95)], [sph(1, 12, 10), BEL, xf(0, .26, .54, -.05, 0, 0, .57, .64, .5)]]));
  // head
  head.position.set(0, 1.36, .12); const HY = .42;
  head.add(P([[ico(.6, 2), GH, xf(0, HY, .05, .2, .1, 0, 1, 1, .98)]]));
  const snout = P([[ico(1, 2), GH, xf(0, HY - .33, .62, .1, 0, 0, .555, .315, .5)], [ico(.062, 1), GD, xf(-.155, HY - .13, .95)], [ico(.062, 1), GD, xf(.155, HY - .13, .95)],
    [cone(.052, .2, 5), WHT, xf(-.315, HY - .6, .9, Math.PI, 0, .06), .55], [cone(.052, .2, 5), WHT, xf(.315, HY - .6, .9, Math.PI, 0, -.06), .55], [ico(1, 1), MAW, xf(0, HY - .5, .56, 0, 0, 0, .43, .12, .4), .4]]);
  head.add(snout);
  const teethU = P([-.42, -.21, -.1, .1, .21, .42].map((x, i) => [cone(.042, .15, 4), WHT, xf(x, HY - .6, Math.abs(x) > .3 ? .62 : 1.0 - Math.abs(x) * .4, Math.PI, 0, 0), .55]), { width: .016 }); head.add(teethU);
  const jaw = new T.Group(); jaw.position.set(0, HY - .6, .16); head.add(jaw);
  jaw.add(P([[ico(1, 2), JAW, xf(0, -.13, .38, .06, 0, 0, .46, .215, .43)], [ico(1, 1), MAW, xf(0, 0, .37, 0, 0, 0, .385, .13, .36), .4], [ico(1, 1), TNG, xf(0, .06, .42, 0, 0, 0, .2, .09, .28), .3]]));
  const teethL = P([-.34, -.24, -.12, 0, .12, .24, .34].map(x => [cone(.04, .15, 4), WHT, xf(x, .07, .38 + .36 * Math.sqrt(1 - x * x / .15), 0, 0, 0), .55]), { width: .016 }); jaw.add(teethL);
  const throat = P([[ico(1, 1), MAW, xf(0, 0, 0, 0, 0, 0, .36, .3, .34), .35]], { outline: false }); throat.position.set(0, HY - .62, .38); head.add(throat);
  // eyes, pupils, brows
  const side = s => {
    const e = new T.Group(); e.position.set(s * .45, HY + .06, .4); e.rotation.y = s * .3; head.add(e);
    const ball = P([[sph(1, 20, 14), WHT, xf(0, 0, 0, 0, 0, 0, .222, .232, .17), .9]]); e.add(ball);
    const pp = new T.Group(); e.add(pp); const pu = P([[sph(1, 18, 12), PUP, xf(0, 0, 0, 0, 0, 0, .118, .128, .05), .9]], { outline: false }); pp.add(pu);
    const gl = P([[sph(1, 12, 8), 0xffffff, xf(0, 0, 0, 0, 0, 0, .034, .04, .02), 1]], { outline: false }); gl.position.set(-.035, .045, .045); pp.add(gl);
    const hot = P([[sph(1, 14, 10), 0xffc83a, xf(0, 0, 0, 0, 0, 0, .1, .11, .052), 2.6]], { outline: false }); pp.add(hot);
    const b = new T.Group(); e.add(b); const br = P([[box(.38, .115, .17), ORG, null, .15]]); b.add(br); const bh = P([[box(.385, .12, .175), 0xff7a20, null, 2.4]], { outline: false }); b.add(bh);
    return { e, ball, pp, pu, gl, hot, b, br, bh, s };
  };
  const eR = side(-1), eL = side(1);        // −x is the viewer's left
  // power crest: a mohawk of glowing shards from forehead to tail
  const crest = new T.Group(); head.add(crest); const shards = [];
  [[.66, .3, .55], [.68, .02, 1.0], [.56, -.3, 1.2], [.26, -.56, 1.0], [-.1, -.66, .75]].forEach(([y, z, h], i) => { for (const sx of i === 1 || i === 2 ? [-.2, 0, .2] : [0]) {   // side spikes only on top: further back they read as a second face

    const m = P([[cone(.17, h * (sx ? .72 : 1), 4), i % 2 ? 0xd9ff4a : 0xf2ff9a, xf(0, h * .34, 0), 1.75]], { width: .03 }); m.position.set(sx, HY + y - .12 - Math.abs(sx) * .3, z); m.rotation.set(sx ? -.1 - i * .12 : -.35 - i * .38, 0, -sx * (i === 2 ? 3.4 : 1.8)); crest.add(m); shards.push(m); } });
  // arms: tiny stubs, on purpose
  const arm = s => { const g = new T.Group(); g.position.set(s * .86, .68, .28); const i = new T.Group(); g.add(i); i.add(P([[cyl(.105, .11, .46, 6), G, xf(s * .15, 0, 0, 0, 0, Math.PI / 2)]])); body.add(g); return { g, i, s }; };
  const aR = arm(-1), aL = arm(1);
  const leg = s => { const g = new T.Group(); g.position.set(s * .4, 1.0, .02); sq.add(g); const c = P([[cyl(.145, .13, .72, 7), G, xf(0, -.42, 0)]]); g.add(c); const f = new T.Group(); f.position.set(0, -.76, 0); g.add(f);
    f.add(P([[box(.56, .2, .84), G, xf(0, -.1, .16)], [box(.565, .045, .845), GS, xf(0, -.215, .16)]])); return { g, f, s, x: s * .4 }; };
  const lR = leg(-1), lL = leg(1);
  const tail = new T.Group(); tail.position.set(0, .22, -.78); body.add(tail); const segs = []; let par = tail;
  [[.36, .5], [.26, .46], [.17, .44], [.1, .4]].forEach(([r, l], i) => { const g = new T.Group(); if (i) g.position.z = -[.5, .46, .44][i - 1] * .86; par.add(g);
    g.add(P([[cyl(r * .68, r, l, 6), G, xf(0, 0, -l / 2, -Math.PI / 2, 0, 0)], [cone(.09, .22, 4), GD, xf(0, r * .95, -l * .45, -.3)]])); segs.push(g); par = g; });

  const set = (p, tw = 0) => {
    root.position.set(p.x, p.y, p.z); root.rotation.set(p.rx, p.ry, p.rz, 'YXZ'); root.scale.setScalar(p.s);
    const k = 1 / Math.sqrt(p.sq); sq.scale.set(k, p.sq, k);
    body.rotation.set(p.bx, p.by, p.bz); head.rotation.set(p.hx, p.hy, p.hz); head.position.y = 1.36 + p.hup;
    jaw.rotation.x = p.jaw * .5; jaw.position.set(0, HY - .6 - p.jaw * .27, .16 + p.jaw * .14); snout.rotation.x = -p.jaw * .1; snout.position.y = p.jaw * .03; teethU.rotation.x = -p.jaw * .1; teethU.position.y = p.jaw * .03; head.position.z = .12 + p.jaw * .12;
    throat.scale.set(1.24, .25 + p.jaw * .95, 1.0); throat.visible = p.jaw > .1; throat.position.set(0, HY - .54 - p.jaw * .17, .3 + p.jaw * .06);
    const ts = Math.max(.001, p.teeth); teethU.visible = teethL.visible = p.teeth > .02; teethU.scale.set(1, 1, 1); teethL.scale.setScalar(ts);
    for (const [e, br] of [[eR, p.bR], [eL, p.bL]]) {
      const w = br;                                      // −1 worried (inner end up) … +1 angry (inner end down)
      e.b.rotation.z = -e.s * (w < 0 ? -w * -.26 : w * .5) * 1; e.b.rotation.z = e.s * (w < 0 ? w * .26 : w * .5);
      e.b.position.set(-e.s * Math.max(0, w) * .02, .225 - Math.max(0, w) * .105 + p.bup, .1 + Math.max(0, w) * .055);
      e.pp.position.set(p.lx * .08 - e.s * .015, p.ly * .08 - Math.max(0, w) * .03, .145 - (Math.abs(p.lx) + Math.abs(p.ly)) * .02);
      e.pp.rotation.y = p.lx * .3; const ps = p.pup; e.pp.scale.set(ps, ps, 1); const bl = 1 - .92 * p.blink; e.ball.scale.y = bl; e.pp.scale.y *= bl;
      e.hot.visible = p.glow > .05; e.hot.scale.setScalar(Math.max(.01, p.glow)); e.gl.visible = p.glow < .5; e.bh.visible = p.pow > .3;
    }
    crest.visible = p.pow > .02; shards.forEach((m, i) => { const f = .82 + .3 * Math.abs(Math.sin(i * 2.3 + tw * 2.1)); m.scale.set(p.pow, p.pow * f, p.pow); });
    aR.g.rotation.set(0, p.aRy, -p.aRz); aL.g.rotation.set(0, -p.aLy, p.aLz); aR.i.scale.set(p.aS, 1, 1); aL.i.scale.set(p.aS, 1, 1);
    for (const [l, r, f, u] of [[lL, p.lL, p.fL, p.uL], [lR, p.lR, p.fR, p.uR]]) { l.g.rotation.x = -r; l.f.rotation.x = r + f; l.g.position.set(l.x, 1.0 + u, .02); }
    segs.forEach((g, i) => { g.rotation.y = p.tail * .35 + Math.sin(p.tw - i * .9) * .22; g.rotation.x = .1 + i * .06; });
    root.updateMatrixWorld(true);
  };
  const at = (n = 'head') => { const v = new T.Vector3(); ({ head, body, jaw, eyeL: eL.b, eyeR: eR.b, armL: aL.i, armR: aR.i, tail })[n].getWorldPosition(v); return v; };
  return { root, set, at, head, crest };
}
