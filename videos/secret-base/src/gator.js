// The star. Proportions measured off the reference photo (1 unit = 100 photo px), then scaled to the world.
import * as THREE from 'three';
import { mat, basic, mesh, box, cyl, ico, group, clamp, lerp } from './util.js';
export const K = .285;                       // photo units -> world units (about 2.3 tall)
const GREEN = '#46bd5f', FOOT = '#2f7d41', BELLY = '#b7dc96', JAW = '#bfe59b', BROW = '#d86c2c';

export function makeGator() {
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

  // hard hat
  const hat = new THREE.Group(); hat.position.set(0, 2.02, .02); hat.rotation.x = -.12;
  const dome = mesh(new THREE.SphereGeometry(1.3, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ffc62e')); dome.scale.y = .84;
  const brim = cyl(1.52, 1.58, .14, 12, '#f0ae1c', 0, .02, .14), ridge = box(.36, .16, 2.3, '#ffd75e', 0, 1.04, 0); ridge.scale.z = .75;
  hat.add(dome, brim, ridge); head.add(hat);

  // sunglasses for the cool part
  const shades = new THREE.Group(); { const D = mat('#231a33'), L = basic('#0f0a1c'), S = basic('#8f7ae0'); for (const s of [-1, 1]) { const f = box(1.22, .8, .16, D, s * .82, 0, 0), l = box(1.04, .62, .04, L, s * .82, -.01, .09), g1 = box(.16, .5, .02, S, s * .82 - .2, 0, .12); g1.rotation.z = -.5; const t = box(.12, .14, 1.5, D, s * 1.5, .2, -.7); for (const o of [f, l, g1, t]) { o.castShadow = false; shades.add(o); } } shades.add(box(.6, .16, .16, D, 0, .2, 0)); shades.position.set(0, 1.4, 1.86); head.add(shades); }

  // blanket wrap: chunky striped shell around the body
  const bl = new THREE.Group();
  const bands = [['#2f8f96', .40, .50], ['#f7dfb0', .50, .56], ['#2f8f96', .56, .66], ['#f7dfb0', .66, .72], ['#2f8f96', .72, .86]];
  for (const [c, a0, a1] of bands) { const b = mesh(new THREE.SphereGeometry(1, 11, 1, 0, Math.PI * 2, Math.PI * a0, Math.PI * (a1 - a0)), mat(c, { side: THREE.DoubleSide })); b.receiveShadow = false; bl.add(b); }
  bl.scale.set(2.86, 2.82, 2.78); bl.position.set(0, 2.42, .16); torso.add(bl);

  root.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial) o.receiveShadow = false; });
  const api = {
    root, inner, torso, head, armL, armR, hat, blanket: bl,
    // a full pose every frame; anything left out goes back to its default
    pose(o = {}) {
      const p = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sq: 0, headYaw: 0, headPitch: 0, headRoll: 0, headUp: 0, jaw: 0, brow: 0, tilt: 0, look: [0, 0], blink: 0, wide: 0, armL: [0, 0], armR: [0, 0], legL: 0, legR: 0, legsUp: 0, hat: 0, shades: 0, blanket: false, visible: true, ...o };
      root.visible = p.visible; root.position.set(p.x, p.y, p.z); root.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ');
      inner.scale.set(K * (1 + p.sq * .5), K * (1 - p.sq), K * (1 + p.sq * .5));
      head.rotation.set(p.headPitch, p.headYaw, p.headRoll, 'YXZ'); head.position.y = 4.3 + p.headUp;
      jaw.rotation.x = .04 + p.jaw * .5;
      for (const [e, b] of [[eyeL, browL], [eyeR, browR]]) {
        const s = e.userData.s, lx = p.look[0], ly = p.look[1];
        e.scale.set(1 + p.wide * .14, Math.max(.07, (1 + p.wide * .2) * (1 - p.blink)), 1 + p.wide * .05);
        const px = clamp(lx * .24 - s * .02, -.27, .27), py = clamp(ly * .24, -.27, .27);
        e.userData.p.position.set(px, py, .462 * Math.sqrt(Math.max(.2, 1 - (px * px + py * py) * 1.9)) + .012);
        e.userData.p.rotation.set(-py * .9, px * 1.1, 0); e.userData.p.scale.setScalar(1 - p.wide * .16);
        b.position.y = 1.8 + p.brow * .42 - p.blink * .16; b.rotation.set(-.12, s * .28, -s * (.24 + p.tilt * .4));
      }
      armL.rotation.set(-p.armL[0], -.22 + p.armL[1], 0, 'YXZ'); armR.rotation.set(-p.armR[0], .22 - p.armR[1], 0, 'YXZ');
      legL.rotation.x = -p.legL - p.legsUp; legR.rotation.x = -p.legR - p.legsUp;
      hat.visible = p.hat > 0; hat.position.y = 2.02 + (p.hat > 0 ? (1 - p.hat) * 14 : 0);
      bl.visible = p.blanket; shades.visible = p.shades > 0; shades.position.y = 1.4 + (1 - p.shades) * 7;
    },
  };
  api.pose(); return api;
}

export function makeDuck() {
  const root = new THREE.Group(), W = mat('#fff6e0'), O = mat('#ff9d2e');
  const body = ico(.42, 1, W, .04, 4); body.scale.set(.86, .78, 1.15); body.position.y = .48;
  const tail = mesh(new THREE.ConeGeometry(.17, .36, 5), W, 0, .66, -.48); tail.rotation.x = -.9;
  const wing = s => { const w = ico(.27, 1, mat('#f1e2c0')); w.scale.set(.3, .62, 1); w.position.set(s * .36, .52, -.04); return w; };
  const head = new THREE.Group(); head.position.set(0, .86, .3);
  const h = ico(.25, 1, W, .03, 6); h.position.y = .1; head.add(h);
  const beakU = box(.22, .07, .26, O, 0, .07, .3), beakL = box(.2, .05, .22, '#e8841c', 0, .01, .28); head.add(beakU, beakL);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(.05, 10, 8), basic('#1d0b28'), s * .155, .17, .165); e.castShadow = false; head.add(e); }
  const sh = group(box(.2, .13, .05, mat('#231a33'), -.11, 0, 0), box(.2, .13, .05, mat('#231a33'), .11, 0, 0), box(.46, .035, .05, mat('#231a33'), 0, .05, -.01), box(.03, .03, .3, mat('#231a33'), -.23, .05, -.14), box(.03, .03, .3, mat('#231a33'), .23, .05, -.14)); sh.position.set(0, .185, .25); head.add(sh);
  const foot = s => { const f = group(cyl(.035, .035, .2, 5, O, 0, .12, 0), box(.17, .04, .24, O, 0, .02, .05)); f.position.x = s * .15; return f; };
  const fL = foot(-1), fR = foot(1), wL = wing(-1), wR = wing(1);
  root.add(body, tail, wL, wR, head, fL, fR);
  return { root, head, pose(o = {}) {
    const p = { x: 0, y: 0, z: 0, yaw: 0, roll: 0, pitch: 0, walk: 0, headYaw: 0, headPitch: 0, headRoll: 0, quack: 0, flap: 0, visible: true, ...o };
    sh.visible = !!p.shades; root.visible = p.visible; root.position.set(p.x, p.y + Math.abs(Math.sin(p.walk)) * .05, p.z); root.rotation.set(p.pitch, p.yaw, p.roll + Math.sin(p.walk) * .13, 'YXZ');
    head.rotation.set(p.headPitch, p.headYaw, p.headRoll, 'YXZ'); beakL.rotation.x = p.quack * .5; beakL.position.y = .01 - p.quack * .05; beakU.rotation.x = -p.quack * .22;
    fL.position.set(-.15, Math.max(0, Math.sin(p.walk)) * .08, Math.cos(p.walk) * .1); fR.position.set(.15, Math.max(0, -Math.sin(p.walk)) * .08, -Math.cos(p.walk) * .1);
    if (!p.walk) { fL.position.z = fR.position.z = 0; }
    wL.rotation.z = -p.flap; wR.rotation.z = p.flap;
  } };
}
