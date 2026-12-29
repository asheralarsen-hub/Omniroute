// Renderer, lights, camera, captions, radar scope, x-ray scan and heat vision. The films are episodes/<name>/film.js.
// Every frame is a pure function of t, so any frame can be rendered on its own.
import * as THREE from 'three';
import * as U from './util.js';
import { makeGator, makeDuck, K } from './actors.js';
import { noScan } from './xray.js';
const { clamp, lerp, prog, backOut, bump, hash, keys } = U;
export const W0 = 1080, H0 = 1920, FPS = 30;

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
    ...U, THREE, scene, cam, K, END, line, C,
    w: (id, i = 0) => { const q = line[id]?.words[i]; if (!q) throw new Error(`no word ${id}[${i}]`); return q.s; }, at: id => line[id].start, till: id => line[id].end,
    ev: (t, sfx, gain = 1, o = {}) => EV.push({ t: +Math.max(0, t).toFixed(3), sfx, gain, ...o }), mus: (t, layers, fade = .08) => MUS.push([+t.toFixed(3), layers, fade]),
    set: (name, ...kids) => { const g = U.group(...kids); g.visible = false; scene.add(g); SETS[name] = g; return g; },
    add: (...o) => { o.forEach(q => { scene.add(q); hideLater(q); }); return o[0]; },
    gator: () => { const g = makeGator(); scene.add(g.root); hideLater(g.root); return g; }, duck: () => { const d = makeDuck(); scene.add(d.root); hideLater(d.root); return d; },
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

  // ---------- drawing on top ----------
  const INK = '#120a1e', HI = { G: '#ffd62e', D: '#7fe3f5' };
  const text = (s, x, y, size, fill = '#ffffff', k = 1, { stroke = .24, ink = INK, rot = 0, align = 'center', alpha = 1, g = ctx } = {}) => { if (k <= 0) return; g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot); g.scale(k, k); g.font = `${size}px Lilita`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * stroke; g.strokeStyle = ink; g.strokeText(s, 0, size * .05); g.fillStyle = ink; g.fillText(s, 0, size * .11); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
  const tagBox = (s, x, y, size, k = 1, col = '#e8283c', fg = '#fff', rot = -.02) => { if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(rot); ctx.font = `${size}px Lilita`; const wd = ctx.measureText(s).width + size * .9, h = size * 1.42; ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-wd / 2 - 7, -h / 2 - 7, wd + 14, h + 20, 20); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-wd / 2, -h / 2, wd, h, 14); ctx.fill(); ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, size * .06); ctx.restore(); };
  // a line from a label to the thing it names
  const pointer = (from, to, k = 1, col = '#ffd62e', w = 7) => { if (k <= 0) return; const x = lerp(from[0], to[0], k), y = lerp(from[1], to[1], k); ctx.save(); ctx.lineCap = 'round'; for (const [c, q] of [[INK, w + 9], [col, w]]) { ctx.strokeStyle = c; ctx.lineWidth = q; ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(x, y); ctx.stroke(); } if (k >= 1) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); } ctx.restore(); };
  // radar scope. o = { size: blob size 0..1, col, at: [angle, distance], lock }
  const scope = (g, x, y, r, t, o = {}) => {
    g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#04140c'; g.fill(); g.save(); g.clip(); const col = o.tint || '#38ff8a';
    const a = t * 3.4 % 6.283; for (let i = 0; i < 26; i++) { g.fillStyle = col; g.globalAlpha = .34 * (1 - i / 26); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, a - (i + 1) * .045, a - i * .045); g.fill(); }
    g.globalAlpha = .45; g.strokeStyle = col; g.lineWidth = Math.max(1.5, r * .014); for (const q of [.33, .66, .97]) { g.beginPath(); g.arc(0, 0, r * q, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke(); g.globalAlpha = .9; g.lineWidth *= 1.8; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke();
    const [ba, bd] = o.at || [-.8, .5], bxp = Math.cos(ba) * bd * r, byp = Math.sin(ba) * bd * r, br = r * (o.size ?? .2), since = ((a - ba) % 6.283 + 6.283) % 6.283, fl = .62 + .38 * Math.exp(-since * .9);
    const gr = g.createRadialGradient(bxp, byp, 0, bxp, byp, br * 2.1); gr.addColorStop(0, '#fff'); gr.addColorStop(.28, o.col || '#ff3b30'); gr.addColorStop(1, 'rgba(255,40,30,0)'); g.globalAlpha = fl; g.fillStyle = gr; g.beginPath(); g.arc(bxp, byp, br * 2.1, 0, 7); g.fill();
    if (o.lock) { g.globalAlpha = 1; g.strokeStyle = '#ff3b30'; g.lineWidth = r * .035; const q = br * 1.5 + r * .09 + Math.sin(t * 18) * r * .02; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(bxp + i * q, byp + j * q * .5); g.lineTo(bxp + i * q, byp + j * q); g.lineTo(bxp + i * q * .5, byp + j * q); g.stroke(); } }
    g.restore(); g.globalAlpha = 1; g.lineWidth = r * .09; g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, r * 1.03, 0, 7); g.stroke(); g.lineWidth = r * .045; g.strokeStyle = o.lock ? '#ff3b30' : '#d9ffe8'; g.beginPath(); g.arc(0, 0, r * 1.02, 0, 7); g.stroke(); g.restore();
  };
  const D2 = { ctx, text, tag: tagBox, pointer, scope, INK };

  const def = (await import(`../episodes/${ep}/film.js`)).default(S, D2), SHOTS = def.shots; sun.shadow.camera.updateProjectionMatrix();
  const BASE = { hemi: ['#ffffff', '#27405a', 1.5], sun: ['#fff6e0', 2.3, 5, 12, 9], spot: null, pt: [], bg: '#5cc7ae', fov: 26, vig: .22, blur: 1, shake: 0, capY: 1390, fade: 0, set: [], look: [0, 0, 0], shadow: 9, bloom: .16, ...(def.base || {}) };
  let shW = 9;

  function render3D(t) {
    actors.forEach(o => { o.visible = false; }); for (const n in SETS) SETS[n].visible = false; noScan(false);
    const c = { ...BASE, cam: [0, 1, 0, 6, 0, .08, 0] }; let s = SHOTS[0]; for (const q of SHOTS) if (t >= q[0]) s = q;
    const place = () => { const [x, y, z, h, yaw = 0, pitch = .08, roll = 0] = c.cam, dist = h / 2 / Math.tan(c.fov * Math.PI / 360), n1 = U.noise(t * 1.1, 3) * h * .004, n2 = U.noise(t * 1.3, 8) * h * .004, sh = c.shake * U.noise(t * 31, 1), sv = c.shake * U.noise(t * 29, 5); if (cam.fov !== c.fov) cam.fov = c.fov; cam.near = Math.max(.1, dist * .05); cam.far = dist + 400; cam.updateProjectionMatrix(); cam.position.set(x + dist * Math.sin(yaw) * Math.cos(pitch) + sh + n1, y + dist * Math.sin(pitch) + sv + n2, z + dist * Math.cos(yaw) * Math.cos(pitch)); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(x + sh, y + sv, z); cam.updateMatrixWorld(true); };
    c.place = place; s[1](t, c, s[0]); place();
    [].concat(c.set).forEach(n => { SETS[n].visible = true; });
    hemi.color.set(c.hemi[0]); hemi.groundColor.set(c.hemi[1]); hemi.intensity = c.hemi[2];
    sun.color.set(c.sun[0]); sun.intensity = c.sun[1]; const lk = c.look, f = c.shadow / 9; sun.position.set(lk[0] + c.sun[2] * f, lk[1] + c.sun[3] * f, lk[2] + c.sun[4] * f); sun.target.position.set(...lk);
    if (shW !== c.shadow) { shW = c.shadow; Object.assign(sun.shadow.camera, { left: -shW, right: shW, top: shW, bottom: -shW, near: .5, far: 60 * f }); sun.shadow.camera.updateProjectionMatrix(); }
    if (c.spot) { const p = c.spot; spot.color.set(p.col); spot.intensity = p.i; spot.position.set(...p.at); spot.target.position.set(...p.to); spot.angle = p.a ?? .6; spot.penumbra = p.pen ?? .6; spot.distance = p.dist ?? 30; } else spot.intensity = 0;
    pts.forEach((p, i) => { const q = c.pt[i]; if (q) { p.color.set(q[0]); p.intensity = q[1]; p.position.set(q[2], q[3], q[4]); p.distance = q[5] ?? 8; } else p.intensity = 0; });
    scene.background = typeof c.bg === 'string' ? C(c.bg) : c.bg; scene.fog = c.fog ? new THREE.Fog(c.fog[0], c.fog[1], c.fog[2]) : null;
    gl.render(scene, cam); c.start = s[0]; return c;
  }

  // heat vision: brightness -> colour, on a half-size copy so it looks like a real thermal camera
  const RAMP = [[0, 8, 6, 48], [.16, 26, 20, 130], [.34, 40, 60, 215], [.5, 130, 30, 190], [.66, 232, 52, 90], [.8, 255, 140, 30], [.92, 255, 226, 70], [1, 255, 255, 235]], LUT = new Uint8Array(768);
  for (let i = 0; i < 256; i++) { const v = i / 255; let k = 1; while (k < RAMP.length - 1 && RAMP[k][0] < v) k++; const a = RAMP[k - 1], b = RAMP[k], q = clamp((v - a[0]) / (b[0] - a[0])); for (let j = 0; j < 3; j++) LUT[i * 3 + j] = lerp(a[j + 1], b[j + 1], q); }
  const heat = t => { hx.drawImage(gl.domElement, 0, 0, 540, 960); const im = hx.getImageData(0, 0, 540, 960), d = im.data; for (let i = 0; i < d.length; i += 4) { const g = clamp(Math.round(d[i] * .4 + d[i + 1] * .45 + d[i + 2] * .15 + (hash((i % 9973) + t * 60 | 0) - .5) * 9), 0, 255) * 3; d[i] = LUT[g]; d[i + 1] = LUT[g + 1]; d[i + 2] = LUT[g + 2]; } hx.putImageData(im, 0, 0); };

  // captions: a few words at a time, the spoken word lit up
  const chunks = []; for (const l of TL.lines) { const toks = l.text.split(' '); let b = []; const push = () => { if (b.length) { b.who = l.who; chunks.push(b); b = []; } };
    l.words.forEach((x, i) => { b.push({ s: x.s, e: x.e, w: toks[i] ?? x.w }); const len = b.reduce((n, q) => n + q.w.length + 1, 0), nx = toks[i + 1], last = nx && /[.!?,]$/.test(nx); if (!nx || /[.!?]$/.test(toks[i]) || (/,$/.test(toks[i]) && b.length > 1) || (b.length >= 3 && !(last && len + nx.length <= 16)) || len + nx.length > (last ? 16 : 15)) push(); }); push(); }
  chunks.forEach((c, i) => { c.s = c[0].s - .04; c.e = Math.min(chunks[i + 1] ? chunks[i + 1][0].s - .04 : END, c[c.length - 1].e + .4); });

  function overlay(t, c) {
    ctx.save(); ctx.scale(scale, scale);
    if (c.vig) { const v = ctx.createRadialGradient(540, 900, 620, 540, 940, 1220); v.addColorStop(0, 'rgba(10,6,24,0)'); v.addColorStop(1, `rgba(10,6,24,${c.vig})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W0, H0); }
    if (c.red) { const v = ctx.createRadialGradient(540, 900, 420, 540, 940, 1150); v.addColorStop(0, 'rgba(255,20,30,0)'); v.addColorStop(1, `rgba(255,20,30,${clamp(c.red)})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W0, H0); }
    if (c.lines) { ctx.fillStyle = 'rgba(120,200,255,.05)'; for (let y = (t * 90) % 8; y < H0; y += 8) ctx.fillRect(0, y, W0, 3); }
    if (c.fade) { ctx.fillStyle = `rgba(8,4,14,${clamp(c.fade)})`; ctx.fillRect(0, 0, W0, H0); }
    if (c.draw) c.draw(t); if (def.hud) def.hud(t, c);
    if (c.flash) { ctx.fillStyle = c.flash[0]; ctx.globalAlpha = clamp(c.flash[1]); ctx.fillRect(0, 0, W0, H0); ctx.globalAlpha = 1; }
    const q = c.capY === null ? null : chunks.find(q => t >= q.s && t < q.e);
    if (q) { const size = 104, hi = HI[q.who]; ctx.font = `${size}px Lilita`; const sp = 26, cl = q.map(z => z.w.replace(/[.,]+$/, '').toUpperCase()), ws = cl.map(z => ctx.measureText(z).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (q.length - 1), fit = Math.min(1, 900 / tot); let x = -tot / 2; ctx.save(); ctx.translate(540, c.capY); const k = lerp(.72, 1, backOut(prog(t, q.s, q.s + .13))) * fit; ctx.scale(k, k); q.forEach((z, i) => { const nx = q[i + 1], act = t >= z.s - .03 && (!nx || t < nx.s - .03); text(cl[i], x + ws[i] / 2, act ? -6 : 0, size, act ? hi : '#ffffff', act ? 1.09 : 1); x += ws[i] + sp; }); ctx.restore(); }
    ctx.restore();
  }
  function renderAt(t) {
    t = clamp(t, 0, END - 1e-4); ctx.globalAlpha = 1; const c = render3D(t); let nxt = END; for (const q of SHOTS) if (q[0] > t) { nxt = q[0]; break; }
    if (c.heat) { heat(t); ctx.imageSmoothingEnabled = true; ctx.drawImage(ht, 0, 0, W0 * scale, H0 * scale); } else ctx.drawImage(gl.domElement, 0, 0);
    for (let i = 1; i < c.blur; i++) { render3D(Math.min(nxt - 1e-4, t + i / c.blur * .7 / FPS)); ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(gl.domElement, 0, 0); }
    ctx.globalAlpha = 1; if (c.bloom) { bx.globalCompositeOperation = 'copy'; bx.filter = 'none'; bx.drawImage(out, 0, 0, 270, 480); bx2.globalCompositeOperation = 'copy'; bx2.filter = `blur(${c.bloomR || 7}px) contrast(1.25) brightness(.9)`; bx2.drawImage(bl, 0, 0); ctx.globalCompositeOperation = c.bloom > .4 ? 'lighter' : 'screen'; ctx.globalAlpha = c.bloom; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bl2, 0, 0, W0 * scale, H0 * scale); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    overlay(t, c); return out;
  }
  return { renderAt, out, gl, total: END, frames: Math.round(END * FPS), cues: { events: EV, music: MUS } };
}
