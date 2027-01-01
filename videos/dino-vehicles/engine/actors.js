// The star, his wardrobe, and the duck. Proportions measured off the reference photo (1 unit = 100 photo px), then scaled to the world.
import * as THREE from 'three';
import { mat as MAT, basic as BASIC, mesh, box as BOX, cyl as CYL, ico as ICO, group, clamp, lerp } from './util.js';
export const K = .285;                       // photo units -> world units (about 2.3 tall)
const GREEN = '#46bd5f', FOOT = '#2f7d41', BELLY = '#b7dc96', JAW = '#bfe59b', BROW = '#d86c2c';

// mono: draw the whole character in one flat colour (used for the living shadow)
export function makeDino({ mono = null } = {}) {
  const mat = (c, o) => MAT(mono || c, o), basic = (c, o) => BASIC(mono && c !== '#fffdf0' ? mono : c, o), fix = m => typeof m === 'string' ? mat(m) : m;
  const box = (w, h, d, m, x, y, z) => BOX(w, h, d, fix(m), x, y, z), cyl = (a, b, h, s, m, x, y, z) => CYL(a, b, h, s, fix(m), x, y, z), ico = (r, d, m, j, s) => ICO(r, d, fix(m), j, s);
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner); inner.scale.setScalar(K);
  const g = mat(GREEN);

  // legs + feet
  const leg = s => {
    const piv = new THREE.Group(); piv.position.set(s * .95, 1.45, .1);
    const shin = cyl(.32, .32, 1.3, 6, g, 0, -.55, 0);
    const foot = box(1.3, .4, 1.85, g, 0, -1.15, .42), sole = box(1.3, .12, 1.85, FOOT, 0, -1.4, .42);
    piv.add(shin, foot, sole); return piv;
  };
  const legL = leg(-1), legR = leg(1); inner.add(legL, legR);

  // everything above the hips
  const torso = new THREE.Group(); torso.position.y = 1.2; inner.add(torso);
  const body = ico(1, 1, g, .035, 3); body.scale.set(2.6, 2.58, 2.3); body.position.y = 2.45; body.rotation.y = .5; torso.add(body);
  const belly = mesh(new THREE.SphereGeometry(1, 14, 10), mat(BELLY), 0, 2.0, 1.5); belly.scale.set(1.38, 1.56, 1.06); belly.rotation.x = .1; torso.add(belly);

  // stub arms: point forward, pivot on the body's side
  const arm = s => { const piv = new THREE.Group(); piv.position.set(s * 2.2, 2.85, .85); const a = cyl(.25, .25, 1.5, 6, g, 0, 0, .5); a.rotation.x = Math.PI / 2; piv.add(a); return piv; };
  const armL = arm(-1), armR = arm(1); torso.add(armL, armR);

  // head
  const head = new THREE.Group(); head.position.set(0, 4.3, .2); torso.add(head);
  const skull = ico(1.52, 1, g, .03, 8); skull.scale.set(1, .97, 1); skull.position.y = 1.18; skull.rotation.set(.1, .35, 0); head.add(skull);
  const snout = ico(1, 1, g, .04, 5); snout.scale.set(1.5, .86, 1.36); snout.position.set(0, .36, 1.62); snout.rotation.y = .2; head.add(snout);
  for (const s of [-1, 1]) { const n = ico(.17, 1, mat('#389f4e')); n.position.set(s * .38, 1.1, 2.24); head.add(n); }
  const jaw = new THREE.Group(); jaw.position.set(0, .12, .6); head.add(jaw);
  const chin = ico(1, 1, mat(JAW), .03, 9); chin.scale.set(1.2, .56, 1.25); chin.position.set(0, -.66, 1.08); chin.rotation.y = .3; jaw.add(chin);
  const mouthIn = ico(1, 1, basic('#26303f')); mouthIn.scale.set(.98, .3, 1.0); mouthIn.position.set(0, -.02, 1.55); mouthIn.castShadow = false; head.add(mouthIn);
  // the inside of a roaring mouth; only films that pose with `maw` show it
  const maw = ico(1, 2, basic('#5c0f2a')), tongue = ico(1, 1, basic('#f0647c')); maw.position.set(0, -.3, .98); tongue.scale.set(.6, .2, .8); tongue.position.set(0, -.16, 1.2); maw.castShadow = tongue.castShadow = maw.visible = tongue.visible = false; head.add(maw); jaw.add(tongue);
  const fang = s => { const f = mesh(new THREE.ConeGeometry(.17, .52, 4), basic('#fffdf0'), s * .92, -.3, 2.14); f.rotation.x = Math.PI; f.rotation.y = .5; f.castShadow = false; return f; };
  head.add(fang(-1), fang(1));

  // eyes: flat unlit white + big plum pupils, brick eyebrows
  const eye = s => {
    const e = new THREE.Group(); e.position.set(s * 1.04, 1.36, 1.06); e.rotation.y = s * .3;
    const w = mesh(new THREE.SphereGeometry(.56, 20, 14), basic('#fffdf0')); w.scale.set(.95, 1.04, .8); w.castShadow = w.receiveShadow = false;
    const p = mesh(new THREE.CircleGeometry(.285, 26), basic('#1d0b28')); p.castShadow = p.receiveShadow = false; p.position.z = .5;
    e.add(w, p); e.userData = { w, p, s }; return e;
  };
  const eyeL = eye(-1), eyeR = eye(1); head.add(eyeL, eyeR);
  const brow = s => { const b = group(box(.92, .27, .5, BROW, 0, 0, 0)); b.position.set(s * 1.02, 1.8, 1.42); return b; };
  const browL = brow(-1), browR = brow(1); head.add(browL, browR);

  // things to wear: pose({ wear: ['cowboy', 'bandana'] })
  const W = {}, H = (n, parent, ...kids) => { const g = group(...kids); parent.add(g); W[n] = g; return g; };
  { const dome = (r, c, sy = 1, seg = 10) => { const d = mesh(new THREE.SphereGeometry(r, seg, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat(c)); d.scale.y = sy; return d; };
    const at = (g, y, rx = -.12) => { g.position.set(0, y, .02); g.rotation.x = rx; return g; };
    at(H('hardhat', head, dome(1.3, '#ffc62e', .84), cyl(1.52, 1.58, .14, 12, '#f0ae1c', 0, .02, .14)), 2.02);
    at(H('beanie', head, dome(1.36, '#23283f', 1.0), cyl(1.42, 1.44, .42, 12, '#343b5c', 0, .1, 0)), 1.98); { const p = ico(.3, 1, '#343b5c'); p.position.y = 1.46; W.beanie.add(p); }
    { const m = H('mask', head, box(3.05, .74, .5, '#23283f', 0, 1.36, .92)); m.children[0].castShadow = false; }
    { const c = at(H('nightcap', head, cyl(1.4, 1.44, .4, 12, '#fff1dc', 0, .06, 0), dome(1.32, '#5a86d8', .9)), 2.0); const t1 = mesh(new THREE.ConeGeometry(.95, 2.0, 8), mat('#5a86d8'), .75, 1.2, -.2); t1.rotation.z = -1.15; const b = ico(.34, 1, '#fff1dc'); b.position.set(1.78, 1.12, -.2); c.add(t1, b); }
    { const c = at(H('cowboy', head, cyl(.95, 1.12, 1.15, 9, '#9a5f34', 0, .55, 0), cyl(1.13, 1.15, .24, 9, '#5e3520', 0, .14, 0), cyl(2.15, 2.15, .12, 14, '#a86a3c', 0, 0, .06)), 2.16, -.1); c.children[2].scale.z = .82; const dent = box(.5, .2, 1.5, '#7e4c29', 0, 1.1, 0); c.add(dent); }
    { const c = at(H('straw', head, cyl(1.0, 1.18, .8, 9, '#e8c878', 0, .4, 0), cyl(2.1, 2.2, .1, 11, '#d9b35c', 0, 0, .05), cyl(1.18, 1.2, .2, 9, '#c4543c', 0, .16, 0)), 2.1, -.08); c.rotation.z = .08; }
    at(H('party', head, mesh(new THREE.ConeGeometry(.7, 1.7, 8), mat('#ff6f91'), 0, .8, 0), ico(.24, 1, '#ffd04a')), 2.35, -.06); W.party.children[1].position.y = 1.7;
    at(H('cap', head, dome(1.36, '#e2574c', .8), box(1.7, .12, 1.3, '#c4433a', 0, .06, 1.6)), 1.96, -.06);
    { const c = at(H('captain', head, cyl(1.62, 1.3, .5, 14, '#f7f9ff', 0, .5, 0), cyl(1.32, 1.34, .34, 14, '#1d2a48', 0, .1, 0), box(1.7, .1, .9, '#0f1830', 0, .02, 1.42), box(.5, .42, .12, '#ffd04a', 0, .3, 1.36)), 2.02, -.1); c.children[2].rotation.x = .18; }
    { const c = at(H('racer', head, dome(1.42, '#ff4a2e', .98, 12), cyl(1.43, 1.46, .22, 12, '#ffffff', 0, .06, 0), mesh(new THREE.TorusGeometry(1.4, .1, 4, 14, Math.PI), mat('#ffffff')), box(2.7, .16, 1.1, '#1d2a48', 0, .12, 1.15)), 1.94, -.08); c.children[2].rotation.y = Math.PI / 2; c.children[2].scale.z = 2.6; }
    { const c = at(H('beret', head, mesh(new THREE.SphereGeometry(1.5, 12, 6), mat('#8a2f3a'), .28, .3, 0), cyl(1.32, 1.36, .24, 12, '#5e1f28', 0, .02, 0), box(.36, .42, .12, '#ffd04a', -.62, .26, 1.3)), 2.0, -.06); c.children[0].scale.y = .34; c.children[0].rotation.z = -.14; }
    // flying, space and polar gear
    { const f = at(H('flight', head, dome(1.62, '#f4f6fa', 1.02, 11), box(.34, .1, 2.3, '#e2574c', 0, 1.6, .1), cyl(.42, .42, .3, 8, '#8c95a6', -1.6, .02, .1), cyl(.42, .42, .3, 8, '#8c95a6', 1.6, .02, .1)), 1.62, -.34); f.children[2].rotation.z = f.children[3].rotation.z = Math.PI / 2; const v = mesh(new THREE.SphereGeometry(1.7, 10, 3, -.1, Math.PI + .2, .62, .52), MAT('#e8963a', { side: THREE.DoubleSide })); f.add(v);
      const c = H('collar', torso, cyl(1.5, 1.72, .42, 12, '#f4f6fa', 0, 4.36, .22), cyl(1.76, 1.8, .14, 12, '#e2574c', 0, 4.12, .22)); c.children.forEach(q => { q.receiveShadow = true; }); }
    { const s = H('space', torso), glass = MAT('#cfeaff', { transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }), b = mesh(new THREE.IcosahedronGeometry(3.05, 2), glass, 0, 5.62, 1.0); b.castShadow = b.receiveShadow = false; b.renderOrder = 20; b.scale.set(.86, .86, 1.0); const g1 = box(.22, 1.25, .05, basic('#ffffff', { transparent: true, opacity: .7 }), -1.75, 6.6, 2.72), g2 = box(.2, .4, .05, basic('#ffffff', { transparent: true, opacity: .7 }), -2.05, 5.62, 2.72); for (const q of [g1, g2]) { q.rotation.set(-.35, -.62, .42, 'YXZ'); q.castShadow = q.receiveShadow = false; q.renderOrder = 21; }
      const ring = new THREE.Group(); ring.add(cyl(1.86, 2.04, .4, 12, '#f4f6fa', 0, .14, 0), cyl(2.1, 2.14, .16, 12, '#ff8a3c', 0, -.13, 0)); ring.position.set(0, 3.5, .82); ring.rotation.x = .16; ring.scale.set(1.24, 1, 1.24); s.add(b, g1, g2, ring, box(2.6, 2.7, 1.1, '#f4f6fa', 0, 2.8, -2.35), box(.5, 1.9, .3, '#ff8a3c', -.7, 2.8, -2.95), box(.5, 1.9, .3, '#ff8a3c', .7, 2.8, -2.95)); }
    { const u = at(H('ushanka', head, cyl(1.34, 1.5, .95, 9, '#7a5236', 0, .5, 0), cyl(1.62, 1.66, .62, 9, '#a87b52', 0, .2, 0), box(1.9, .82, .4, '#a87b52', 0, .52, 1.42), box(.42, 1.75, 1.05, '#a87b52', -1.62, -.62, -.1), box(.42, 1.75, 1.05, '#a87b52', 1.62, -.62, -.1), box(.42, .42, .12, '#e2574c', 0, .55, 1.66)), 2.0, -.14); u.children[3].rotation.z = -.16; u.children[4].rotation.z = .16; }
    { H('scarf', torso, cyl(1.9, 2.05, .5, 11, '#ff8a3c', 0, 4.02, .3), cyl(1.92, 2.0, .2, 11, '#ffd04a', 0, 3.98, .3), box(.7, 1.5, .3, '#ff8a3c', .9, 3.1, 2.2)); }
    { const t = H('tie', torso, box(.5, .36, .2, '#e2574c', 0, 3.42, 2.42), box(.62, 1.7, .14, '#e2574c', 0, 2.4, 2.62)); t.children[1].rotation.x = -.05; t.children.forEach(q => { q.castShadow = false; }); if (mono) t.children.forEach(q => { q.material = MAT('#e2574c'); }); }
    { const b = H('bandana', torso, mesh(new THREE.ConeGeometry(1.5, 1.5, 4), mat('#d8443c'), 0, 3.2, 1.75)); b.children[0].rotation.set(Math.PI + .28, Math.PI / 4, 0, 'XYZ'); b.children[0].scale.z = .34; b.children[0].castShadow = false; }
    { const b = H('belt', torso, cyl(2.52, 2.4, .42, 12, '#6b3f26', 0, 1.7, .05), box(.8, .62, .3, '#ffd04a', 0, 1.7, 2.5)); }
    { const s = H('robe', torso); for (let i = 0; i < 3; i++) { const b = mesh(new THREE.SphereGeometry(1, 11, 1, 0, 7, Math.PI * (.42 + i * .13), Math.PI * .13), mat(i % 2 ? '#fff1dc' : '#5a86d8', { side: THREE.DoubleSide })); b.receiveShadow = false; s.add(b); } s.scale.set(2.8, 2.78, 2.7); s.position.set(0, 2.42, .14); }
  }

  // sunglasses for the cool part
  const shades = new THREE.Group(); { const D = mono ? MAT('#ffd04a') : mat('#231a33'), L = mono ? BASIC('#6fd8f0') : basic('#0f0a1c'), S = mono ? BASIC('#e8fbff') : basic('#8f7ae0'); for (const s of [-1, 1]) { const f = box(1.22, .8, .16, D, s * .82, 0, 0), l = box(1.04, .62, .04, L, s * .82, -.01, .09), g1 = box(.16, .5, .02, S, s * .82 - .2, 0, .12); g1.rotation.z = -.5; const t = box(.12, .14, 1.5, D, s * 1.5, .2, -.7); for (const o of [f, l, g1, t]) { o.castShadow = false; shades.add(o); } } shades.add(box(.6, .16, .16, D, 0, .2, 0)); shades.position.set(0, 1.4, 1.86); head.add(shades); }

  // blanket wrap: chunky striped shell around the body
  const bl = new THREE.Group();
  const bands = [['#2f8f96', .40, .50], ['#f7dfb0', .50, .56], ['#2f8f96', .56, .66], ['#f7dfb0', .66, .72], ['#2f8f96', .72, .86]];
  for (const [c, a0, a1] of bands) { const b = mesh(new THREE.SphereGeometry(1, 11, 1, 0, Math.PI * 2, Math.PI * a0, Math.PI * (a1 - a0)), mat(c, { side: THREE.DoubleSide })); b.receiveShadow = false; bl.add(b); }
  bl.scale.set(2.86, 2.82, 2.78); bl.position.set(0, 2.42, .16); torso.add(bl);

  root.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial) o.receiveShadow = false; });
  const api = {
    root, inner, torso, head, armL, armR, jaw, wearables: W, blanket: bl,
    // a full pose every frame; anything left out goes back to its default
    pose(o = {}) {
      const p = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sq: 0, headYaw: 0, headPitch: 0, headRoll: 0, headUp: 0, jaw: 0, brow: 0, tilt: 0, look: [0, 0], blink: 0, wide: 0, armL: [0, 0], armR: [0, 0], legL: 0, legR: 0, legsUp: 0, wear: null, shades: 0, blanket: false, visible: true, scale: 1, lean: 0, twist: 0, ...o };
      torso.rotation.set(p.lean, p.twist, 0); root.visible = p.visible; root.scale.setScalar(p.scale); root.position.set(p.x, p.y, p.z); root.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ');
      inner.scale.set(K * (1 + p.sq * .5), K * (1 - p.sq), K * (1 + p.sq * .5));
      head.rotation.set(p.headPitch, p.headYaw, p.headRoll, 'YXZ'); head.position.y = 4.3 + p.headUp;
      jaw.rotation.x = .04 + p.jaw * .5; maw.visible = tongue.visible = !!p.maw && p.jaw > .25; maw.scale.set(1.0, .15 + .62 * Math.min(1.3, p.jaw), 1.0);
      for (const [e, b] of [[eyeL, browL], [eyeR, browR]]) {
        const s = e.userData.s, lx = p.look[0], ly = p.look[1];
        e.scale.set(1 + p.wide * .14, Math.max(.07, (1 + p.wide * .2) * (1 - p.blink)), 1 + p.wide * .05);
        const px = clamp(lx * .24 - s * .02, -.27, .27), py = clamp(ly * .24, -.27, .27);
        e.userData.p.position.set(px, py, .462 * Math.sqrt(Math.max(.2, 1 - (px * px + py * py) * 1.9)) + .012);
        e.userData.p.rotation.set(-py * .9, px * 1.1, 0); e.userData.p.scale.setScalar(1 - p.wide * .16);
        b.position.y = 1.8 + p.brow * .42 - p.blink * .16; b.rotation.set(-.12, s * .28, -s * (.24 + p.tilt * .4));
      }
      armL.visible = armR.visible = p.arms !== false; armL.rotation.set(-p.armL[0], -.22 + p.armL[1], 0, 'YXZ'); armR.rotation.set(-p.armR[0], .22 - p.armR[1], 0, 'YXZ');
      legL.rotation.x = -p.legL - p.legsUp; legR.rotation.x = -p.legR - p.legsUp;
      for (const n in W) W[n].visible = !!p.wear && p.wear.includes(n); W.collar.visible = W.flight.visible;
      bl.visible = p.blanket; shades.visible = p.shades > 0; shades.position.y = 1.4 + (1 - p.shades) * 7;
    },
  };
  api.pose(); return api;
}

export function makeDuck() {
  const mat = MAT, basic = BASIC, box = BOX, cyl = CYL, ico = ICO;
  const root = new THREE.Group(), W = mat('#fff6e0'), O = mat('#ff9d2e');
  const body = ico(.42, 1, W, .04, 4); body.scale.set(.86, .78, 1.15); body.position.y = .48;
  const tail = mesh(new THREE.ConeGeometry(.17, .36, 5), W, 0, .66, -.48); tail.rotation.x = -.9;
  const wing = s => { const w = ico(.27, 1, mat('#f1e2c0')); w.scale.set(.3, .62, 1); w.position.set(s * .36, .52, -.04); return w; };
  const eyes = [], head = new THREE.Group(); head.position.set(0, .86, .3);
  const h = ico(.25, 1, W, .03, 6); h.position.y = .1; head.add(h);
  const beakU = box(.22, .07, .26, O, 0, .07, .3), beakL = box(.2, .05, .22, '#e8841c', 0, .01, .28); head.add(beakU, beakL);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(.05, 10, 8), basic('#1d0b28'), s * .155, .17, .165); e.castShadow = false; head.add(e); eyes.push(e); }
  const sh = group(box(.2, .13, .05, mat('#231a33'), -.11, 0, 0), box(.2, .13, .05, mat('#231a33'), .11, 0, 0), box(.46, .035, .05, mat('#231a33'), 0, .05, -.01), box(.03, .03, .3, mat('#231a33'), -.23, .05, -.14), box(.03, .03, .3, mat('#231a33'), .23, .05, -.14)); sh.position.set(0, .185, .25); head.add(sh);
  const foot = s => { const f = group(cyl(.035, .035, .2, 5, O, 0, .12, 0), box(.17, .04, .24, O, 0, .02, .05)); f.position.x = s * .15; return f; };
  const fL = foot(-1), fR = foot(1), wL = wing(-1), wR = wing(1);
  const X = {}, dome = (r, c, sy) => { const d = mesh(new THREE.SphereGeometry(r, 9, 4, 0, 7, 0, Math.PI / 2), mat(c)); d.scale.y = sy; return d; };
  X.shades = sh;
  X.guard = group(cyl(.27, .22, .12, 9, '#2f4a8a', 0, .33, 0), cyl(.225, .225, .06, 9, '#1d2f5c', 0, .26, 0), box(.3, .03, .16, '#1d2f5c', 0, .25, .2), box(.09, .09, .03, '#ffd04a', 0, .33, .245));
  X.cowboy = group(cyl(.16, .19, .2, 9, '#3a2a3f', 0, .38, 0), cyl(.38, .38, .025, 12, '#4a3650', 0, .285, 0)); X.cowboy.children[1].scale.z = .85;
  X.fedora = group(cyl(.17, .2, .17, 9, '#4b5160', 0, .37, 0), cyl(.33, .33, .03, 12, '#3b404d', 0, .285, 0), cyl(.203, .205, .05, 9, '#e2574c', 0, .315, 0));
  X.party = group(mesh(new THREE.ConeGeometry(.15, .36, 8), mat('#4fc3b0'), 0, .48, 0), ico(.055, 1, mat('#ffd04a'))); X.party.children[1].position.y = .67;
  X.phones = group(mesh(new THREE.TorusGeometry(.27, .03, 5, 12, Math.PI), mat('#3d2a55'), 0, .12, 0), cyl(.1, .1, .08, 9, '#ff6f91', -.27, .1, 0), cyl(.1, .1, .08, 9, '#ff6f91', .27, .1, 0)); X.phones.children[1].rotation.z = X.phones.children[2].rotation.z = Math.PI / 2;
  X.nightcap = group(cyl(.24, .24, .07, 9, '#fff1dc', 0, .26, 0), dome(.22, '#5a86d8', 1.1), ico(.06, 1, mat('#fff1dc'))); X.nightcap.children[1].position.y = .27; X.nightcap.children[2].position.set(.12, .5, 0);
  X.helmet = group(dome(.29, '#e2574c', 1), box(.1, .1, .5, '#fff6e0', 0, .33, 0)); X.helmet.children[0].position.y = .1;
  for (const n in X) if (n !== 'shades') head.add(X[n]);
  root.add(body, tail, wL, wR, head, fL, fR);
  X.captain = group(cyl(.29, .22, .1, 10, '#f7f9ff', 0, .36, 0), cyl(.23, .23, .07, 10, '#1d2a48', 0, .28, 0), box(.28, .02, .16, '#0f1830', 0, .26, .2)); X.mask = group(box(.44, .2, .08, '#ff8a3c', 0, .18, .2), box(.36, .13, .03, '#9fe8ff', 0, .18, .25), cyl(.03, .03, .5, 6, '#ff8a3c', .3, .3, .05)); X.goggles = group(cyl(.09, .09, .06, 10, '#8a94a3', -.12, .18, .22), cyl(.09, .09, .06, 10, '#8a94a3', .12, .18, .22)); X.goggles.children.forEach(q => { q.rotation.x = Math.PI / 2; }); for (const n of ['captain', 'mask', 'goggles']) head.add(X[n]);
  // heavy eyelids for when it is pleased with itself
  const lids = [-1, 1].map(s => { const l = box(.13, .055, .1, '#f1e2c0', s * .15, .205, .17); l.rotation.set(.1, s * .5, -s * .22); l.castShadow = false; head.add(l); return l; });
  X.flight = group(dome(.33, '#f4f6fa', 1.02), box(.07, .03, .42, '#e2574c', 0, .335, .02), mesh(new THREE.SphereGeometry(.345, 9, 3, -.1, Math.PI + .2, .62, .5), MAT('#e8963a', { side: THREE.DoubleSide }))); X.flight.position.set(0, .13, -.01); X.flight.rotation.x = -.3; head.add(X.flight);
  { const b = mesh(new THREE.IcosahedronGeometry(.56, 1), MAT('#cfeaff', { transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }), 0, .13, .12), g1 = box(.045, .24, .01, basic('#ffffff', { transparent: true, opacity: .7 }), -.33, .32, .44); b.castShadow = b.receiveShadow = g1.castShadow = g1.receiveShadow = false; b.renderOrder = 20; g1.renderOrder = 21; g1.rotation.set(-.3, -.6, .4, 'YXZ'); X.space = group(b, g1, cyl(.3, .33, .09, 10, '#f4f6fa', 0, -.26, .05), cyl(.335, .34, .035, 10, '#ff8a3c', 0, -.31, .05)); head.add(X.space); }
  // the worst penguin costume in the world: an egg with a belly, a hood with a spare beak
  { const B = '#2a2d3e', e = ico(.5, 1, B, .02, 3), v = ico(.4, 1, '#ffffff', .02, 5), tl = mesh(new THREE.ConeGeometry(.16, .3, 4), mat(B), 0, .16, -.42); e.scale.set(.96, 1.14, .92); e.position.set(0, .62, 0); v.scale.set(.86, 1.12, .62); v.position.set(0, .56, .27); tl.rotation.x = -2.2; X.penguin = group(e, v, tl); root.add(X.penguin);
    const h = ico(.36, 1, B, .02, 8), f = [-1, 1].map(s => { const q = ico(.17, 1, '#ffffff', .02, 2); q.scale.z = .5; q.position.set(s * .11, .15, .2); return q; }), pu = [-1, 1].map(s => { const q = mesh(new THREE.SphereGeometry(.05, 10, 8), basic('#1d0b28'), s * .115, .19, .29); q.castShadow = false; return q; }), bk = mesh(new THREE.ConeGeometry(.065, .22, 5), O, 0, .4, .32), ey = [-1, 1].map(s => { const q = mesh(new THREE.IcosahedronGeometry(.035, 1), basic('#ffffff'), s * .12, .44, .23); q.castShadow = false; return q; }); h.scale.set(.98, 1.0, .9); h.position.set(0, .15, -.06); bk.rotation.x = 1.75; X.hood = group(h, ...f, ...pu, bk, ...ey); head.add(X.hood); }
  const flips = [wL, wR].map((w, i) => { const q = ico(.3, 1, '#2a2d3e'); q.scale.set(1.15, 1.35, .8); w.add(q); return q; });
  return { root, head, beakU, beakL, pose(o = {}) {
    const p = { x: 0, y: 0, z: 0, yaw: 0, roll: 0, pitch: 0, walk: 0, headYaw: 0, headPitch: 0, headRoll: 0, quack: 0, flap: 0, scale: 1, wear: null, sleep: 0, visible: true, ...o };
    const smug = p.smug || 0; lids.forEach(l => { l.visible = smug > .15 && !(p.wear && p.wear.includes('shades')); l.position.y = .235 - smug * .04; }); flips.forEach(q => { q.visible = !!p.wear && p.wear.includes('penguin'); }); beakU.visible = beakL.visible = p.beak !== false; for (const n in X) X[n].visible = !!p.wear && p.wear.includes(n); eyes.concat(X.hood.children.slice(3, 5)).forEach(e => { e.scale.y = p.sleep ? .15 : 1; }); root.scale.setScalar(p.scale); root.visible = p.visible; root.position.set(p.x, p.y + Math.abs(Math.sin(p.walk)) * .05, p.z); root.rotation.set(p.pitch, p.yaw, p.roll + Math.sin(p.walk) * .13, 'YXZ');
    head.rotation.set(p.headPitch, p.headYaw, p.headRoll, 'YXZ'); beakL.rotation.x = p.quack * .5; beakL.position.y = .01 - p.quack * .05; beakU.rotation.x = -p.quack * .22;
    fL.position.set(-.15, Math.max(0, Math.sin(p.walk)) * .08, Math.cos(p.walk) * .1); fR.position.set(.15, Math.max(0, -Math.sin(p.walk)) * .08, -Math.cos(p.walk) * .1);
    if (!p.walk) { fL.position.z = fR.position.z = 0; }
    wL.rotation.z = -p.flap; wR.rotation.z = p.flap; fL.visible = fR.visible = p.legs !== false; head.position.y = .86 + (p.neck || 0) * .16;
    // wing: [left, right] lifts each one from the shoulder instead
    [wL, wR].forEach((w, i) => { const s = i ? 1 : -1, a = p.wing ? p.wing[i] : 0, r = .15, big = p.wear && p.wear.includes('penguin') ? .1 : 0; if (p.wing) w.rotation.z = s * a; w.position.set(s * (.36 + big + r * Math.sin(a)), .52 + big + r * (1 - Math.cos(a)), -.04); });
  } };
}
