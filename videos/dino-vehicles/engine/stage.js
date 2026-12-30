// Renderer, lights, camera, captions, radar scope, x-ray scan and heat vision. The films are episodes/<name>/film.js.
// Every frame is a pure function of t, so any frame can be rendered on its own.
import * as THREE from 'three';
import * as U from './util.js';
import { makeDino, makeDuck, K } from './actors.js';
import { noScan } from './xray.js';
import { makeOverlay, W0, H0 } from './overlay.js';
const { clamp, lerp, prog, backOut, bump, hash, keys } = U;
export const FPS = 30;

export async function createFilm({ ep, scale = 1 }) {
  await new FontFace('Lilita', 'url(./vendor/lilita-one-latin-400-normal.woff2)').load().then(f => document.fonts.add(f));
  const J = async f => (await fetch(`./episodes/${ep}/build/${f}`)).json(), TL = await J('timeline.json'), MOUTH = await J('mouth.json');
  const line = Object.fromEntries(TL.lines.map(l => [l.id, l])), END = TL.total;
  const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.setSize(W0 * scale, H0 * scale); gl.localClippingEnabled = true;
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NoToneMapping;
  const cv = (w, h, o) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', o)]; };
  const [out, ctx] = cv(W0 * scale, H0 * scale), [bl, bx] = cv(270, 480), [bl2, bx2] = cv(270, 480), [ht, hx] = cv(540, 960, { willReadFrequently: true });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, W0 / H0, .3, 400), C = c => new THREE.Color(c);

  const hemi = new THREE.HemisphereLight('#fff', '#27405a', 1.5), sun = new THREE.DirectionalLight('#fff6e0', 2.2), spot = new THREE.SpotLight('#ffbe72', 0, 30, .6, .6, 1), pts = [0, 1, 2].map(() => new THREE.PointLight('#fff', 0, 8, 1.4));
  scene.add(hemi, sun, sun.target, spot, spot.target, ...pts);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.intensity = .7; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 });
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.intensity = .75; spot.shadow.bias = -.0015; spot.shadow.normalBias = .03; spot.shadow.camera.near = .3;

  const EV = [], MUS = [], SETS = {}, actors = [], hideLater = o => { actors.push(o); o.visible = false; return o; };
  const S = {
    ...U, THREE, scene, cam, K, END, line, C, scale,
    w: (id, i = 0) => { const q = line[id]?.words[i]; if (!q) throw new Error(`no word ${id}[${i}]`); return q.s; }, at: id => line[id].start, till: id => line[id].end,
    ev: (t, sfx, gain = 1, o = {}) => EV.push({ t: +Math.max(0, t).toFixed(3), sfx, gain, ...o }), mus: (t, layers, fade = .08) => MUS.push([+t.toFixed(3), layers, fade]),
    set: (name, ...kids) => { const g = U.group(...kids); g.visible = false; scene.add(g); SETS[name] = g; return g; },
    add: (...o) => { o.forEach(q => { scene.add(q); hideLater(q); }); return o[0]; },
    dino: () => { const g = makeDino(); scene.add(g.root); hideLater(g.root); return g; }, duck: () => { const d = makeDuck(); scene.add(d.root); hideLater(d.root); return d; },
    jaw: (t, who = 'G') => { const m = MOUTH[who]; if (!m) return 0; const f = clamp(t * FPS, 0, m.length - 1), i = Math.floor(f); return lerp(m[i], m[Math.min(i + 1, m.length - 1)], f - i); },
    blink: (t, s = 0) => { const k = Math.floor((t + s * 1.7) / 2.3), t0 = k * 2.3 + .7 + hash(k * 3.3 + s) * 1.2 - s * 1.7; return bump(t, t0, t0 + .16); },
    act: (g, t, o = {}) => { const j = o.mute ? 0 : S.jaw(t); g.pose({ ...o, y: (o.y || 0) + (o.bob || 0), jaw: clamp(j * .95 + (o.jaw || 0)), blink: Math.max(o.blink || 0, (o.wide || 0) > .5 || o.stare ? 0 : S.blink(t)), sq: (o.sq || 0) + Math.sin(t * 3.1) * .008 - j * .008, headPitch: (o.headPitch || 0) - j * .05 }); g.root.updateMatrixWorld(true); },
    put: (o, x, y, z, rx = 0, ry = 0, rz = 0, s) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (s !== undefined || !o.isSprite) o.scale.setScalar(s ?? 1); return o; },
    pool: (n, geo, colors, o = {}) => { const m = new THREE.InstancedMesh(geo || new THREE.IcosahedronGeometry(1, 0), o.mat || (o.basic ? new THREE.MeshBasicMaterial(o.basic) : new THREE.MeshLambertMaterial({ flatShading: true })), n); m.frustumCulled = false; m.castShadow = !o.basic && !o.mat; const c = new THREE.Color(); if (!o.mat) for (let i = 0; i < n; i++) m.setColorAt(i, c.set(colors[i % colors.length])); scene.add(m); hideLater(m); const D = new THREE.Object3D(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
      return { m, set: f => { m.visible = true; let i = 0; f((x, y, z, s, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { if (i >= n) return; D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(s * sx, s * sy, s * sz); D.updateMatrix(); m.setMatrixAt(i++, D.matrix); }); for (; i < n; i++) m.setMatrixAt(i, Z); m.instanceMatrix.needsUpdate = true; },
        burst: (t, list) => { m.visible = true; let i = 0; for (const b of list) { const a = t - b.t; if (a < 0 || a > b.life * 1.3) continue; for (let k = 0; k < b.n && i < n; k++) { const h = q => hash(k * 7.13 + q * 31.7 + b.t * 3.3), an = h(1) * 6.283, sp = b.v[0] * (.4 + h(2) * .8), life = b.life * (.6 + h(5) * .6); if (a > life) continue; let y = b.at[1] + b.v[1] * (.5 + h(3) * .7) * a - (b.g ?? 7) * a * a; if (b.floor !== undefined && y < b.floor) y = b.floor; D.position.set(b.at[0] + Math.cos(an) * sp * a + (b.drift || 0) * a, y, b.at[2] + Math.sin(an) * sp * a * (b.flat ?? .5)); D.rotation.set(a * 6 * h(6), a * 7 * h(7), 0); D.scale.setScalar(b.size * (.5 + h(4)) * Math.min(1, (life - a) * 6)); D.updateMatrix(); m.setMatrixAt(i++, D.matrix); } } for (; i < n; i++) m.setMatrixAt(i, Z); m.instanceMatrix.needsUpdate = true; } }; },
    // where a world point lands on the 1080 x 1920 frame
    proj: v => { const p = (v.isVector3 ? v.clone() : new THREE.Vector3(...v)).project(cam); return [(p.x + 1) / 2 * W0, (1 - p.y) / 2 * H0]; },
  };

  const D2 = makeOverlay({ ctx, TL, END, scale });

  const def = (await import(`../episodes/${ep}/film.js`)).default(S, D2), SHOTS = def.shots; sun.shadow.camera.updateProjectionMatrix();
  const BASE = { hemi: ['#ffffff', '#27405a', 1.5], sun: ['#fff6e0', 2.3, 5, 12, 9], spot: null, pt: [], bg: '#5cc7ae', fov: 26, vig: .22, blur: 1, shake: 0, capY: 1390, fade: 0, set: [], look: [0, 0, 0], shadow: 9, bloom: .16, ...(def.base || {}) };
  let shW = 9;

  function render3D(t) {
    actors.forEach(o => { o.visible = false; }); for (const n in SETS) SETS[n].visible = false; noScan(false);
    const c = { ...BASE, cam: [0, 1, 0, 6, 0, .08, 0] }; let s = SHOTS[0]; for (const q of SHOTS) if (t >= q[0]) s = q;
    const place = () => { const [x, y, z, h, yaw = 0, pitch = .08, roll = 0] = c.cam, dist = h / 2 / Math.tan(c.fov * Math.PI / 360), n1 = U.noise(t * 1.1, 3) * h * .004, n2 = U.noise(t * 1.3, 8) * h * .004, sh = c.shake * U.noise(t * 31, 1), sv = c.shake * U.noise(t * 29, 5); if (cam.fov !== c.fov) cam.fov = c.fov; cam.near = Math.max(.1, dist * .05); cam.far = dist + (c.far || 400); cam.updateProjectionMatrix(); cam.position.set(x + dist * Math.sin(yaw) * Math.cos(pitch) + sh + n1, y + dist * Math.sin(pitch) + sv + n2, z + dist * Math.cos(yaw) * Math.cos(pitch)); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(x + sh, y + sv, z); cam.updateMatrixWorld(true); };
    c.place = place; s[1](t, c, s[0]); place();
    [].concat(c.set).forEach(n => { SETS[n].visible = true; });
    hemi.color.set(c.hemi[0]); hemi.groundColor.set(c.hemi[1]); hemi.intensity = c.hemi[2];
    sun.color.set(c.sun[0]); sun.intensity = c.sun[1]; const lk = c.look, f = c.shadow / 9; sun.position.set(lk[0] + c.sun[2] * f, lk[1] + c.sun[3] * f, lk[2] + c.sun[4] * f); sun.target.position.set(...lk);
    if (shW !== c.shadow) { shW = c.shadow; Object.assign(sun.shadow.camera, { left: -shW, right: shW, top: shW, bottom: -shW, near: .5, far: 60 * f }); sun.shadow.normalBias = .03 * Math.max(1, shW / 20); sun.shadow.camera.updateProjectionMatrix(); }
    if (c.spot) { const p = c.spot; spot.color.set(p.col); spot.intensity = p.i; spot.position.set(...p.at); spot.target.position.set(...p.to); spot.angle = p.a ?? .6; spot.penumbra = p.pen ?? .6; spot.distance = p.dist ?? 30; } else spot.intensity = 0;
    pts.forEach((p, i) => { const q = c.pt[i]; if (q) { p.color.set(q[0]); p.intensity = q[1]; p.position.set(q[2], q[3], q[4]); p.distance = q[5] ?? 8; } else p.intensity = 0; });
    scene.background = typeof c.bg === 'string' ? C(c.bg) : c.bg; scene.fog = c.fog ? new THREE.Fog(c.fog[0], c.fog[1], c.fog[2]) : null;
    gl.render(scene, cam); c.start = s[0]; return c;
  }

  // heat vision: brightness -> colour, on a half-size copy so it looks like a real thermal camera
  const RAMP = [[0, 8, 6, 48], [.16, 26, 20, 130], [.34, 40, 60, 215], [.5, 130, 30, 190], [.66, 232, 52, 90], [.8, 255, 140, 30], [.92, 255, 226, 70], [1, 255, 255, 235]], LUT = new Uint8Array(768);
  for (let i = 0; i < 256; i++) { const v = i / 255; let k = 1; while (k < RAMP.length - 1 && RAMP[k][0] < v) k++; const a = RAMP[k - 1], b = RAMP[k], q = clamp((v - a[0]) / (b[0] - a[0])); for (let j = 0; j < 3; j++) LUT[i * 3 + j] = lerp(a[j + 1], b[j + 1], q); }
  const heat = t => { hx.drawImage(gl.domElement, 0, 0, 540, 960); const im = hx.getImageData(0, 0, 540, 960), d = im.data; for (let i = 0; i < d.length; i += 4) { const g = clamp(Math.round(d[i] * .4 + d[i + 1] * .45 + d[i + 2] * .15 + (hash((i % 9973) + t * 60 | 0) - .5) * 9), 0, 255) * 3; d[i] = LUT[g]; d[i + 1] = LUT[g + 1]; d[i + 2] = LUT[g + 2]; } hx.putImageData(im, 0, 0); };

  function renderAt(t) {
    t = clamp(t, 0, END - 1e-4); ctx.globalAlpha = 1; const c = render3D(t); let nxt = END; for (const q of SHOTS) if (q[0] > t) { nxt = q[0]; break; }
    ctx.filter = c.gray ? 'grayscale(1) contrast(1.3)' : 'none'; if (c.heat) { heat(t); ctx.imageSmoothingEnabled = true; ctx.drawImage(ht, 0, 0, W0 * scale, H0 * scale); } else ctx.drawImage(gl.domElement, 0, 0);
    for (let i = 1; i < c.blur; i++) { render3D(Math.min(nxt - 1e-4, t + i / c.blur * .7 / FPS)); ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(gl.domElement, 0, 0); }
    ctx.globalAlpha = 1; ctx.filter = 'none'; if (c.bloom) { bx.globalCompositeOperation = 'copy'; bx.filter = 'none'; bx.drawImage(out, 0, 0, 270, 480); bx2.globalCompositeOperation = 'copy'; bx2.filter = `blur(${c.bloomR || 7}px) contrast(1.25) brightness(.9)`; bx2.drawImage(bl, 0, 0); ctx.globalCompositeOperation = c.bloom > .4 ? 'lighter' : 'screen'; ctx.globalAlpha = c.bloom; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bl2, 0, 0, W0 * scale, H0 * scale); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    D2.overlay(t, c, def); return out;
  }
  return { renderAt, out, gl, total: END, frames: Math.round(END * FPS), cues: { events: EV, music: MUS } };
}
