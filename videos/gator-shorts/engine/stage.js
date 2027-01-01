// Shared stage: renderer, lights, camera, captions, timing. An episode is one scene.js that builds sets and returns shots.
// Everything drawn is a pure function of t, so any frame can be rendered on its own.
import * as THREE from 'three';
import * as U from './util.js';
import * as P from './props.js'; import { makeGator, makeDuck, K } from './actors.js';
const { clamp, lerp, prog, easeIn, easeOut, easeIO, backOut, pop, wob, bump, hash, noise, keys } = U;
export const W0 = 1080, H0 = 1920, FPS = 30;

export async function createFilm({ ep, scale = 1 }) {
  await new FontFace('Lilita', 'url(./vendor/lilita-one-latin-400-normal.woff2)').load().then(f => document.fonts.add(f));
  const dir = `./episodes/${ep}`, J = async f => (await fetch(`${dir}/build/${f}`)).json(), TL = await J('timeline.json'), MOUTH = await J('mouth.json');
  const line = Object.fromEntries(TL.lines.map(l => [l.id, l])), END = TL.total;
  const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.setSize(W0 * scale, H0 * scale);
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NoToneMapping;
  const out = document.createElement('canvas'); out.width = W0 * scale; out.height = H0 * scale; const ctx = out.getContext('2d');
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, W0 / H0, .3, 260), C = c => new THREE.Color(c);

  // lights: hemisphere, sun (shadow), spot (shadow), three points
  const hemi = new THREE.HemisphereLight('#fff', '#27405a', 1.5), sun = new THREE.DirectionalLight('#fff6e0', 2.2), spot = new THREE.SpotLight('#ffbe72', 0, 30, .6, .6, 1), pts = [0, 1, 2].map(() => new THREE.PointLight('#fff', 0, 8, 1.4));
  scene.add(hemi, sun, sun.target, spot, spot.target, ...pts);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.intensity = .7; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.intensity = .75; spot.shadow.bias = -.0015; spot.shadow.normalBias = .03; spot.shadow.camera.near = .3;

  const EV = [], MUS = [], SETS = {}, actors = [];
  const S = {
    ...U, ...P, THREE, scene, K, END, line, C,
    w: (id, i = 0) => { const q = line[id]?.words[i]; if (!q) throw new Error(`no word ${id}[${i}]`); return q.s; }, at: id => line[id].start, till: id => line[id].end,
    ev: (t, sfx, gain = 1, o = {}) => EV.push({ t: +t.toFixed(3), sfx, gain, ...o }), mus: (t, layers, fade = .08) => MUS.push([+t.toFixed(3), layers, fade]),
    set: (name, ...kids) => { const g = U.group(...kids); g.visible = false; scene.add(g); SETS[name] = g; return g; },
    add: (...o) => { o.forEach(q => { scene.add(q); q.visible = false; actors.push({ hide: () => { q.visible = false; } }); }); return o[0]; },
    gator: o => { const g = makeGator(o); scene.add(g.root); actors.push({ hide: () => { g.root.visible = false; } }); return g; },
    duck: () => { const d = makeDuck(); scene.add(d.root); actors.push({ hide: () => { d.root.visible = false; } }); return d; },
    jaw: (t, who = 'G') => { const m = MOUTH[who]; if (!m) return 0; const f = clamp(t * FPS, 0, m.length - 1), i = Math.floor(f); return lerp(m[i], m[Math.min(i + 1, m.length - 1)], f - i); },
    blink: (t, s = 0) => { const k = Math.floor((t + s * 1.7) / 2.3), t0 = k * 2.3 + .7 + hash(k * 3.3 + s) * 1.2 - s * 1.7; return bump(t, t0, t0 + .16); },
    // a walk cycle at phase p: spread into pose()
    walk: (p, k = 1) => ({ legL: Math.sin(p) * .7 * k, legR: -Math.sin(p) * .7 * k, roll: Math.sin(p) * .07 * k, bob: Math.abs(Math.cos(p)) * .07 * k, armL: [.2 - Math.sin(p) * .6 * k, 0], armR: [.2 + Math.sin(p) * .6 * k, 0] }),
    // talking, breathing, blinking pose for a gator
    act: (g, t, o = {}, who = 'G') => { const j = who ? S.jaw(t, who) : 0; g.pose({ ...o, y: (o.y || 0) + (o.bob || 0), jaw: clamp(j * .95 + (o.jaw || 0)), blink: Math.max(o.blink || 0, (o.wide || 0) > .5 || o.stare ? 0 : S.blink(t, who === 'G' ? 0 : 1)), sq: (o.sq || 0) + Math.sin(t * 3.1) * .008 - j * .008, headPitch: (o.headPitch || 0) - j * .05 }); g.root.updateMatrixWorld(true); },
    // some stories take a character's shadow away
    casts: (g, on) => g.root.traverse(o => { if (o.isMesh) { if (o.userData.cs === undefined) o.userData.cs = o.castShadow; o.castShadow = on && o.userData.cs; } }),
    // put a prop in front of a gator's torso (coordinates in the character's own units)
    hold: (obj, g, x, y, z, rx = 0, ry = 0, rz = 0) => { obj.visible = true; obj.userData.held = true; g.torso.updateWorldMatrix(true, false); obj.position.copy(g.torso.localToWorld(new THREE.Vector3(x, y, z))); g.torso.getWorldQuaternion(obj.quaternion); obj.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz))); return obj; },
    camKeys: (t, ks, ease) => keys(t, ks, ease),
    // particle pool: burst({n, at:[x,y,z], v:[side, up], g, size, life, colors, floor})
    pool: (n, geo, colors, o = {}) => { const m = new THREE.InstancedMesh(geo || new THREE.IcosahedronGeometry(1, 0), o.basic ? new THREE.MeshBasicMaterial(o.basic) : new THREE.MeshLambertMaterial({ flatShading: true }), n); m.frustumCulled = false; m.castShadow = !o.basic; const c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(colors[i % colors.length])); scene.add(m); const D = new THREE.Object3D(), Z = new THREE.Matrix4().makeScale(0, 0, 0); actors.push({ hide: () => { m.visible = false; } });
      return { m, set: f => { m.visible = true; let i = 0; f((x, y, z, s, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { if (i >= n) return; D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(s * sx, s * sy, s * sz); D.updateMatrix(); m.setMatrixAt(i++, D.matrix); }); for (; i < n; i++) m.setMatrixAt(i, Z); m.instanceMatrix.needsUpdate = true; },
        burst: (t, list) => { m.visible = true; let i = 0; for (const b of list) { const a = t - b.t; if (a < 0 || a > b.life * 1.3) { continue; } for (let k = 0; k < b.n && i < n; k++) { const h = q => hash(k * 7.13 + q * 31.7 + b.t * 3.3), an = h(1) * 6.283, sp = b.v[0] * (.4 + h(2) * .8), life = b.life * (.6 + h(5) * .6); if (a > life) continue; let y = b.at[1] + b.v[1] * (.5 + h(3) * .7) * a - (b.g ?? 7) * a * a; if (b.floor !== undefined && y < b.floor) y = b.floor; D.position.set(b.at[0] + Math.cos(an) * sp * a, y, b.at[2] + Math.sin(an) * sp * a * (b.flat ?? .5)); D.rotation.set(a * 6 * h(6), a * 7 * h(7), 0); D.scale.setScalar(b.size * (.5 + h(4)) * Math.min(1, (life - a) * 6)); D.updateMatrix(); m.setMatrixAt(i++, D.matrix); } } for (; i < n; i++) m.setMatrixAt(i, Z); m.instanceMatrix.needsUpdate = true; } }; },
  };
  const def = (await import(`../${dir.slice(2)}/scene.js`)).default(S), SHOTS = def.shots;
  if (def.shadow) Object.assign(sun.shadow.camera, def.shadow); else Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 }); sun.shadow.camera.updateProjectionMatrix();
  const BASE = { hemi: ['#ffffff', '#27405a', 1.5], sun: ['#fff6e0', 2.3, 5, 12, 9], spot: null, pt: [], bg: '#5cc7ae', fov: 26, vig: .2, blur: 1, shake: 0, capY: 1480, fade: 0, set: [], look: [0, 0, 0], ...(def.base || {}) };

  function render3D(t) {
    actors.forEach(a => a.hide()); for (const n in SETS) SETS[n].visible = false;
    const c = { ...BASE, cam: [0, 1, 0, 6, 0, .08, 0] }; let s = SHOTS[0]; for (const q of SHOTS) if (t >= q[0]) s = q; s[1](t, c, s[0]);
    [].concat(c.set).forEach(n => { SETS[n].visible = true; });
    const [x, y, z, h, yaw = 0, pitch = .08, roll = 0] = c.cam, dist = h / 2 / Math.tan(c.fov * Math.PI / 360), sh = c.shake;
    if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
    cam.position.set(x + dist * Math.sin(yaw) * Math.cos(pitch) + sh * .4, y + dist * Math.sin(pitch) + sh, z + dist * Math.cos(yaw) * Math.cos(pitch)); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(x + sh * .4, y + sh, z);
    hemi.color.set(c.hemi[0]); hemi.groundColor.set(c.hemi[1]); hemi.intensity = c.hemi[2];
    sun.color.set(c.sun[0]); sun.intensity = c.sun[1]; const lk = c.look; sun.position.set(lk[0] + c.sun[2], lk[1] + c.sun[3], lk[2] + c.sun[4]); sun.target.position.set(...lk);
    if (c.spot) { const p = c.spot; spot.color.set(p.col); spot.intensity = p.i; spot.position.set(...p.at); spot.target.position.set(...p.to); spot.angle = p.a ?? .6; spot.penumbra = p.pen ?? .6; spot.distance = p.dist ?? 30; } else spot.intensity = 0;
    pts.forEach((p, i) => { const q = c.pt[i]; if (q) { p.color.set(q[0]); p.intensity = q[1]; p.position.set(q[2], q[3], q[4]); p.distance = q[5] ?? 8; } else p.intensity = 0; });
    scene.background = typeof c.bg === 'string' ? C(c.bg) : c.bg; scene.fog = c.fog ? new THREE.Fog(c.fog[0], c.fog[1], c.fog[2]) : null;
    gl.render(scene, cam); c.start = s[0]; return c;
  }

  // captions, two to five words at a time, coloured by speaker
  const chunks = []; for (const l of TL.lines) { const toks = l.text.split(' '); let b = []; const push = () => { if (b.length) { b.who = l.who; chunks.push(b); b = []; } };
    l.words.forEach((x, i) => { b.push({ s: x.s, e: x.e, w: toks[i] ?? x.w }); const len = b.reduce((n, q) => n + q.w.length + 1, 0), nx = toks[i + 1], last = nx && /[.!?,]$/.test(nx); if (!nx || /[.!?]$/.test(toks[i]) || (/,$/.test(toks[i]) && b.length > 1) || (b.length >= 4 && !(last && len + nx.length <= 19)) || len + nx.length > (last ? 19 : 17)) push(); }); push(); }
  chunks.forEach((c, i) => { c.s = c[0].s - .04; c.e = Math.min(chunks[i + 1] ? chunks[i + 1][0].s - .04 : END, c[c.length - 1].e + .5); });
  const INK = '#2b1730', HI = { G: '#ffd04a', D: '#7fe3f5', SHADOW: '#c9a6ff', ...(def.voiceColors || {}) };
  const text = (s, x, y, size, fill = '#fffaf0', k = 1, { stroke = .24, ink = INK, rot = 0, align = 'center' } = {}) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); ctx.font = `${size}px Lilita`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = size * stroke; ctx.strokeStyle = ink; ctx.strokeText(s, 0, size * .05); ctx.fillStyle = ink; ctx.fillText(s, 0, size * .11); ctx.fillStyle = fill; ctx.fillText(s, 0, 0); ctx.restore(); };
  const chip = (s, x, y, size, k = 1, col = '#ff8a3c') => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-.025); ctx.font = `${size}px Lilita`; const wd = ctx.measureText(s).width + size * 1.1, h = size * 1.5; ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-wd / 2 - 8, -h / 2 - 8, wd + 16, h + 22, 24); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-wd / 2, -h / 2, wd, h, 18); ctx.fill(); ctx.fillStyle = '#fffaf0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, size * .06); ctx.restore(); };
  function overlay(t, c) {
    ctx.save(); ctx.scale(scale, scale);
    if (c.vig) { const v = ctx.createRadialGradient(540, 900, 620, 540, 940, 1220); v.addColorStop(0, 'rgba(20,8,30,0)'); v.addColorStop(1, `rgba(20,8,30,${c.vig})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W0, H0); }
    if (c.flash) { ctx.fillStyle = c.flash[0]; ctx.globalAlpha = clamp(c.flash[1]); ctx.fillRect(0, 0, W0, H0); ctx.globalAlpha = 1; }
    if (c.fade) { ctx.fillStyle = `rgba(8,4,14,${clamp(c.fade)})`; ctx.fillRect(0, 0, W0, H0); }
    if (c.draw) c.draw({ ctx, text, chip, t });
    const q = c.capY === null ? null : chunks.find(q => t >= q.s && t < q.e);
    if (q) { const size = 98, hi = HI[q.who] || '#ff9ecb'; ctx.font = `${size}px Lilita`; const sp = 26, cl = q.map(z => z.w.replace(/[.,]$/, '').toUpperCase()), ws = cl.map(z => ctx.measureText(z).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (q.length - 1), fit = Math.min(1, 930 / tot); let x = -tot / 2; ctx.save(); ctx.translate(540, c.capY); const k = lerp(.8, 1, backOut(prog(t, q.s, q.s + .14))) * fit; ctx.scale(k, k); q.forEach((z, i) => { const nx = q[i + 1], act = t >= z.s - .03 && (!nx || t < nx.s - .03); text(cl[i], x + ws[i] / 2, act ? -5 : 0, size, act ? hi : '#fffaf0', act ? 1.07 : 1); x += ws[i] + sp; }); ctx.restore(); }
    ctx.restore();
  }
  function renderAt(t) {
    t = clamp(t, 0, END - 1e-4); ctx.globalAlpha = 1; const c = render3D(t); ctx.drawImage(gl.domElement, 0, 0); let nxt = END; for (const q of SHOTS) if (q[0] > t) { nxt = q[0]; break; }
    for (let i = 1; i < c.blur; i++) { render3D(Math.min(nxt - 1e-4, t + i / c.blur * .7 / FPS)); ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(gl.domElement, 0, 0); }
    ctx.globalAlpha = 1; overlay(t, c); return out;
  }
  return { renderAt, out, gl, total: END, frames: Math.round(END * FPS), cues: { events: EV, music: MUS } };
}
