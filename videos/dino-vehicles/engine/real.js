// The realistic look. Same interface as stage.js, but every frame is a small photograph: photographed light, physically based
// materials, and N sub-frames, each with its own moment in the shutter, spot on the lens, point on the sun and piece of sky.
// Averaged together they give motion blur, focus blur, soft shadows, contact shadows and smooth edges.
import * as THREE from 'three';
import * as U from './util.js';
import * as P from './pbr.js';
import { makeOverlay, W0, H0 } from './overlay.js';
import { loadSky, makeSky, makeDome, SKIES } from './sky.js';
import { noScan } from './xray.js';
import { makeDino, makeRealDuck } from './realactors.js';
const { clamp, lerp, bump, hash } = U;
export const FPS = 30;

// the second shadow lamp gives no light: it only asks "can this point see that piece of sky?"
THREE.ShaderChunk.aomap_fragment += `
#if defined( STANDARD ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
  if ( receiveShadow ) { DirectionalLightShadow ds = directionalLightShadows[ 1 ]; float sv = dot( geometryNormal, directionalLights[ 1 ].direction ) < .02 ? .62 : getShadow( directionalShadowMap[ 1 ], ds.shadowMapSize, 1., ds.shadowBias, ds.shadowRadius, vDirectionalShadowCoord[ 1 ] ); reflectedLight.indirectDiffuse *= mix( 1. - ds.shadowIntensity, 1., sv ); reflectedLight.indirectSpecular *= mix( 1. - ds.shadowIntensity * .8, 1., sv ); }
#endif
`;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const disc = (a, b) => { const r = Math.sqrt(a), t = b * 6.2832; return [r * Math.cos(t), r * Math.sin(t)]; };

export async function createFilm({ ep, scale = 1, mod }) {
  await new FontFace('Lilita', 'url(./vendor/lilita-one-latin-400-normal.woff2)').load().then(f => document.fonts.add(f));
  const J = async f => (await fetch(`./episodes/${ep}/build/${f}`)).json(), TL = await J('timeline.json'), MOUTH = await J('mouth.json');
  const line = Object.fromEntries(TL.lines.map(l => [l.id, l])), END = TL.total, W = Math.round(W0 * scale), H = Math.round(H0 * scale);
  const gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); gl.setPixelRatio(1); gl.setSize(W, H); gl.localClippingEnabled = true; gl.autoClear = false;
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NoToneMapping;
  const assets = mod.assets || {}; await Promise.all([...(assets.images || []).map(([n, c]) => P.loadTex(n, c)), ...(assets.surfaces || []).map(P.loadSurface), ...(assets.skies || []).map(n => loadSky(n, gl))]);
  const cv = (w, h, o) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', o)]; }, [out, ctx] = cv(W, H);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, W0 / H0, .3, 4000), dome = makeDome(); scene.add(dome);
  const sun = new THREE.DirectionalLight('#fff', 3), skyL = new THREE.DirectionalLight('#fff', 1e-5), spot = new THREE.SpotLight('#fff', 0, 60, .6, .7, 1.6), pts = [0, 1, 2].map(() => new THREE.PointLight('#fff', 0, 30, 1.8));
  scene.add(sun, sun.target, skyL, skyL.target, spot, spot.target, ...pts);
  for (const [l, n, r] of [[sun, 2048, 2.6], [skyL, 512, 3]]) { l.castShadow = true; l.shadow.mapSize.set(n, n); l.shadow.radius = r; l.shadow.bias = -.0005; l.shadow.normalBias = .02; l.shadow.autoUpdate = false; } spot.castShadow = false;

  const EV = [], MUS = [], SETS = {}, actors = [], hideLater = o => { actors.push(o); o.visible = false; return o; };
  const S = { ...U, ...P, THREE, scene, cam, gl, END, line, C: c => new THREE.Color(c), real: true, W0, H0,
    w: (id, i = 0) => { const q = line[id]?.words[i]; if (!q) throw new Error(`no word ${id}[${i}]`); return q.s; }, at: id => line[id].start, till: id => line[id].end,
    ev: (t, sfx, gain = 1, o = {}) => EV.push({ t: +Math.max(0, t).toFixed(3), sfx, gain, ...o }), mus: (t, layers, fade = .08) => MUS.push([+t.toFixed(3), layers, fade]),
    set: (name, ...kids) => { const g = U.group(...kids); g.visible = false; scene.add(g); SETS[name] = g; return g; }, add: (...o) => { o.forEach(q => { scene.add(q); hideLater(q); }); return o[0]; },
    dino: o => { const g = makeDino(o); scene.add(g.root); hideLater(g.root); return g; }, duck: o => { const d = makeRealDuck(o); scene.add(d.root); hideLater(d.root); return d; },
    jaw: (t, who = 'G') => { const m = MOUTH[who]; if (!m) return 0; const f = clamp(t * FPS, 0, m.length - 1), i = Math.floor(f); const q = k => m[Math.max(0, Math.min(k, m.length - 1))], s = k => (q(k - 1) + q(k) * 2 + q(k + 1)) / 4; return lerp(s(i), s(i + 1), f - i); },
    blink: (t, s = 0) => { const k = Math.floor((t + s * 1.7) / 2.3), t0 = k * 2.3 + .7 + hash(k * 3.3 + s) * 1.2 - s * 1.7; return bump(t, t0, t0 + .18); },
    act: (g, t, o = {}) => { const j = o.mute ? 0 : S.jaw(t); g.pose({ ...o, y: (o.y || 0) + (o.bob || 0), jaw: clamp(j * .95 + (o.jaw || 0)), talk: j, blink: Math.max(o.blink || 0, (o.wide || 0) > .5 || o.stare ? 0 : S.blink(t)), breath: Math.sin(t * 2.6), headPitch: (o.headPitch || 0) - j * .06, headYaw: (o.headYaw || 0) + U.noise(t * .9, 21) * .03, headRoll: (o.headRoll || 0) + U.noise(t * .7, 22) * .025 }); g.root.updateMatrixWorld(true); },
    quack: (d, t, o = {}) => { d.pose({ ...o, quack: clamp((o.quack || 0) + (o.mute ? 0 : S.jaw(t, 'D'))), blink: S.blink(t, 5), headYaw: (o.headYaw || 0) + U.noise(t * 1.3, 31) * .05 }); d.root.updateMatrixWorld(true); },
    put: (o, x, y, z, rx = 0, ry = 0, rz = 0, s) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (s !== undefined || !o.isSprite) o.scale.setScalar(s ?? 1); return o; },
    // many copies of one thing. colours are optional tints
    pool: (n, geo, m, colors) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = !m.transparent && !m.isMeshBasicMaterial; if (colors) { const c = new THREE.Color(); for (let i = 0; i < n; i++) o.setColorAt(i, c.set(colors[i % colors.length])); } scene.add(o); hideLater(o); const D = new THREE.Object3D(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
      return { m: o, set: f => { o.visible = true; let i = 0; f((x, y, z, s = 1, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { if (i >= n) return; D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(s * sx, s * sy, s * sz); D.updateMatrix(); o.setMatrixAt(i++, D.matrix); }); o.count = Math.max(1, i); if (!i) o.setMatrixAt(0, Z); o.instanceMatrix.needsUpdate = true; } }; },
    proj: v => { const p = (v.isVector3 ? v.clone() : new THREE.Vector3(...v)).project(cam); return [(p.x + 1) / 2 * W0, (1 - p.y) / 2 * H0]; },
    makeSky: (n, f) => makeSky(n, gl, f), SKIES,
    // a disc of scanned ground whose edge melts into the backdrop
    ground: (o, R = 16, soft = .55, hgt = null, seg = 96, rings = 48) => { const P0 = [], N = [], I = [], C = []; for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) { const r = R * Math.pow(j / rings, 1.5), a = i / seg * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, k = clamp((1 - r / R) / soft); P0.push(x, hgt ? hgt(x, z) : 0, z); N.push(0, 1, 0); C.push(1, 1, 1, k * k * (3 - 2 * k)); if (j < rings && i < seg) { const q = j * (seg + 1) + i; I.push(q, q + 1, q + seg + 1, q + 1, q + seg + 2, q + seg + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); if (hgt) g.computeVertexNormals(); const base = P.pbr({ flat: true, ...o, world: true, vc: true }), m = base.clone(); m.onBeforeCompile = base.onBeforeCompile; m.customProgramCacheKey = base.customProgramCacheKey; m.transparent = true; const q = new THREE.Mesh(g, m); q.receiveShadow = true; q.renderOrder = -900; return q; },
    // invisible floor that only shows shadows, for ground that is part of the photo
    catcher: (R = 14, k = .72, ao = .5) => { const m = new THREE.ShadowMaterial({ opacity: 1, depthWrite: false }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('void main() {', 'float sh(int i, sampler2DShadow m, vec4 c) { return 1.; }\nvoid main() {').replace(/gl_FragColor = vec4\([^;]*;/, `DirectionalLightShadow s0 = directionalLightShadows[0], s1 = directionalLightShadows[1]; float a = getShadow(directionalShadowMap[0], s0.shadowMapSize, 1., s0.shadowBias, s0.shadowRadius, vDirectionalShadowCoord[0]), b = getShadow(directionalShadowMap[1], s1.shadowMapSize, 1., s1.shadowBias, s1.shadowRadius, vDirectionalShadowCoord[1]); gl_FragColor = vec4(vec3(0.), 1. - (1. - ${k.toFixed(3)} * (1. - a)) * (1. - ${ao.toFixed(3)} * (1. - b)));`).replace('float sh(int i, sampler2DShadow m, vec4 c) { return 1.; }\n', ''); }; const q = new THREE.Mesh(new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2), m); q.receiveShadow = true; q.renderOrder = -890; q.position.y = .002; return q; },
  };
  const D2 = makeOverlay({ ctx, TL, END, scale });
  makeSky('dark', gl, (x, y, z) => { const k = .035 + .05 * Math.max(0, y); return [k * .8, k, k * 1.3]; });

  const def = mod.default(S, D2), SHOTS = def.shots;
  const BASE = { sky: assets.skies?.[0] || 'dark', mode: 0, rot: 0, skyI: 1, env: null, envI: 1, sunK: 1, sun: null, spot: null, pt: [], fov: 26, vig: .3, shake: 0, capY: 1390, fade: 0, set: [], look: [0, 0, 0], shadow: 6, bloom: .12, exp: 1, ap: 0, n: 5, sh: .42, ao: .72, gr: null, bg: ['#000', '#000', '#000'], tint: '#fff', sat: 1.06, con: 1.05, grain: .022, ...(def.base || {}) };

  // ---------- targets and full-screen passes ----------
  const RS = def.rs ?? .667, RW = Math.round(W * RS), RH = Math.round(H * RS), rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
  const sub = rt(RW, RH, { depthBuffer: true, samples: def.msaa ?? 0 }), acc = rt(W, H), b1 = rt(W >> 2, H >> 2), b2 = rt(W >> 2, H >> 2), b3 = rt(W >> 4, H >> 4), b4 = rt(W >> 4, H >> 4);
  const fsS = new THREE.Scene(), fsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsQ = new THREE.Mesh(dome.geometry); fsQ.frustumCulled = false; fsS.add(fsQ);
  const pass = (frag, un, o = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: un, vertexShader: 'varying vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'precision highp float; varying vec2 u; ' + frag, ...o }), run = (m, target) => { fsQ.material = m; gl.setRenderTarget(target); gl.render(fsS, fsC); };
  const mAdd = pass('uniform sampler2D s; uniform vec2 o; uniform float k; void main() { gl_FragColor = vec4(min(texture2D(s, u + o).rgb, vec3(60.)) * k, k); }', { s: { value: sub.texture }, o: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const mPick = pass('uniform sampler2D s; uniform vec2 px; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 || i == 2 ? -1. : 1., i < 2 ? -1. : 1.); vec3 q = texture2D(s, u + o * px).rgb; float m = max(q.r, max(q.g, q.b)); c += min(q * smoothstep(.75, 2.2, m), vec3(14.)); } gl_FragColor = vec4(c * .25, 1.); }', { s: { value: acc.texture }, px: { value: new THREE.Vector2(1 / W, 1 / H) } });
  const mBlur = pass('uniform sampler2D s; uniform vec2 d; void main() { vec3 c = texture2D(s, u).rgb * .16; float w = .16; for (int i = 1; i <= 7; i++) { float g = .15 * exp(-float(i * i) / 18.); c += (texture2D(s, u + d * float(i)).rgb + texture2D(s, u - d * float(i)).rgb) * g; w += 2. * g; } gl_FragColor = vec4(c / w, 1.); }', { s: { value: null }, d: { value: new THREE.Vector2() } });
  const mOut = pass(`uniform sampler2D s, g1, g2; uniform vec2 px; uniform float ex, bl, vg, sat, con, gn, tm, sharp; uniform vec3 lift;
    vec3 rrt(vec3 v) { vec3 a = v * (v + .0245786) - .000090537, b = v * (.983729 * v + .4329510) + .238081; return a / b; }
    vec3 aces(vec3 c) { const mat3 I = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777), O = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602); return clamp(O * rrt(I * c), 0., 1.); }
    float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() { vec3 c = texture2D(s, u).rgb, n = (texture2D(s, u + vec2(px.x, 0.)).rgb + texture2D(s, u - vec2(px.x, 0.)).rgb + texture2D(s, u + vec2(0., px.y)).rgb + texture2D(s, u - vec2(0., px.y)).rgb) * .25; vec3 lo = min(c, n), hi = max(c, n); c = clamp(c + (c - n) * sharp, lo * .6, hi * 1.35);
      c += (texture2D(g1, u).rgb * .55 + texture2D(g2, u).rgb * .9) * bl; c *= ex; vec2 q = (u - .5) * vec2(.92, 1.); c *= 1. - vg * smoothstep(.12, .62, dot(q, q) * 1.9); c = aces(c * 1.12 + lift);
      float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat); c = mix(c, c * c * (3. - 2. * c), clamp((con - 1.) * 3., 0., 1.)); c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (h(gl_FragCoord.xy + tm) + h(gl_FragCoord.xy * 1.3 + tm + 71.) - 1.) * gn * (.35 + .65 * (1. - l)); gl_FragColor = vec4(c, 1.); }`, { s: { value: acc.texture }, g1: { value: b1.texture }, g2: { value: b3.texture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, ex: { value: 1 }, bl: { value: .1 }, vg: { value: .3 }, sat: { value: 1 }, con: { value: 1 }, gn: { value: .03 }, tm: { value: 0 }, sharp: { value: .55 }, lift: { value: new THREE.Color(0, 0, 0) } });

  const place = (c, t) => { const [x, y, z, h, yaw = 0, pitch = .08, roll = 0] = c.cam, dist = h / 2 / Math.tan(c.fov * Math.PI / 360), hand = c.hand ?? 1, n1 = U.noise(t * 1.1, 3) * h * .005 * hand, n2 = U.noise(t * 1.3, 8) * h * .005 * hand, sh = c.shake * U.noise(t * 31, 1), sv = c.shake * U.noise(t * 29, 5); cam.fov = c.fov; cam.near = Math.max(.02, dist * .04); cam.far = dist + (c.far || 900); cam.position.set(x + dist * Math.sin(yaw) * Math.cos(pitch) + sh + n1, y + dist * Math.sin(pitch) + sv + n2, z + dist * Math.cos(yaw) * Math.cos(pitch)); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(x + sh, y + sv, z); cam.updateMatrixWorld(true); return dist; };
  const dbg = {}, shotAt = t => { let s = SHOTS[0]; for (const q of SHOTS) if (t >= q[0]) s = q; return s; };
  const pose = (t, s) => { actors.forEach(o => { o.visible = false; }); for (const n in SETS) SETS[n].visible = false; noScan(false); const c = { ...BASE, cam: [0, 1, 0, 6, 0, .08, 0] }; cam.clearViewOffset(); c.place = () => { place(c, t); cam.updateProjectionMatrix(); }; s[1](t, c, s[0]); c.dist = place(c, t); cam.updateProjectionMatrix(); [].concat(c.set).forEach(n => { if (!SETS[n]) throw new Error('no set ' + n); SETS[n].visible = true; }); return c; };
  const v3 = (...a) => new THREE.Vector3(...a), Y = v3(0, 1, 0), F = v3();
  function light(c, k, N) {
    // az: turn the whole photo so its sun stands at this angle (0 = behind the camera at yaw 0)
    if (c.az !== undefined && SKIES[c.sky]) { const q = SKIES[c.sky].sun.dir; c.rot = Math.atan2(q[2], q[0]) - Math.atan2(Math.cos(c.az), Math.sin(c.az)); }
    const sk = SKIES[c.sky] || SKIES.dark, en = SKIES[c.env || c.sky] || sk; scene.environment = en.env; scene.environmentIntensity = c.envI * (c.env ? 1 : c.skyI); scene.environmentRotation.set(0, c.rot, 0);
    const f = c.shadow, lk = c.look; let d, col, pw; if (c.sun) { d = v3(c.sun[2], c.sun[3], c.sun[4]).normalize(); col = c.sun[0]; pw = c.sun[1]; } else { d = v3(...sk.sun.dir).applyAxisAngle(Y, c.rot); col = null; pw = sk.sun.power * c.skyI * c.sunK; }
    col ? sun.color.set(col) : sun.color.setRGB(...sk.sun.color); sun.intensity = pw; sun.position.set(...lk).addScaledVector(d, f * 4); sun.target.position.set(...lk);
    // stratified directions over the upper sky
    const el = Math.acos(Math.sqrt(1 - .82 * (k + .5) / N)), az = k * 2.39996 + .7, q = v3(Math.sin(el) * Math.cos(az), Math.cos(el), Math.sin(el) * Math.sin(az)); skyL.position.set(...lk).addScaledVector(q, f * 4); skyL.target.position.set(...lk); skyL.shadow.intensity = c.ao;
    for (const l of [sun, skyL]) { const s = l.shadow.camera; if (s.right !== f) { Object.assign(s, { left: -f, right: f, top: f, bottom: -f, near: .1, far: f * 8 }); s.updateProjectionMatrix(); l.shadow.normalBias = f * (l === sun ? .0035 : .008); } l.updateMatrixWorld(); l.target.updateMatrixWorld(); }
    if (c.spot) { const p = c.spot; spot.color.set(p.col || '#fff'); spot.intensity = p.i; spot.position.set(...p.at); spot.target.position.set(...p.to); spot.angle = p.a ?? .6; spot.penumbra = p.pen ?? .8; spot.distance = p.dist ?? 60; spot.target.updateMatrixWorld(); } spot.visible = !!c.spot;
    pts.forEach((p, i) => { const q = c.pt[i]; if (q) { p.color.set(q[0]); p.intensity = q[1]; p.position.set(q[2], q[3], q[4]); p.distance = q[5] ?? 20; } p.visible = !!q; }); scene.fog = c.fog ? new THREE.FogExp2(c.fog[0], c.fog[1]) : null;
    const u = dome.material.uniforms; u.mode.value = c.mode; u.map.value = sk.map; u.rot.value = c.rot / 6.2831853; u.gain.value = c.skyI * (c.bgI ?? 1); u.gr.value.set(...(c.gr || [0, 1])); u.A.value.set(c.bg[0]); u.B.value.set(c.bg[1]); u.G.value.set(c.bg[2]); u.sunD.value.copy(d); u.off.value.set(...(c.off || [0, 0])); u.tint.value.set(c.tint);
    return sk;
  }
  function renderFrame(t) {
    const s = shotAt(t); let nxt = END; for (const q of SHOTS) if (q[0] > t) { nxt = q[0]; break; } let c0 = null, N = 1; gl.setRenderTarget(acc); gl.setClearColor(0, 0); gl.clear();
    for (let k = 0; k < N; k++) {
      const c = pose(clamp(t + (k ? k / N * c0.sh / FPS : 0), s[0], nxt - 1e-4), s); if (!k) { c0 = c; N = dbg.n || c.n; } if (dbg.hide) actors.forEach(o => { o.visible = false; }); if (dbg.sky) for (const n in SETS) SETS[n].visible = false; const sk = light(c, k, N); sun.shadow.needsUpdate = !k; skyL.shadow.needsUpdate = true;
      // jitter: inside the pixel, and across the lens around the point in focus
      const jx = halton(k + 1, 2) - .5, jy = halton(k + 1, 3) - .5, ap = c.ap * c.cam[3] * .01, fd = c.focus ? (typeof c.focus === 'number' ? c.focus : F.set(...c.focus).sub(cam.position).dot(cam.getWorldDirection(v3()))) : c.dist, [lx, ly] = disc((k + .5) / N, k * .381966), pxs = RH / (2 * fd * Math.tan(c.fov * Math.PI / 360)); if (ap) { const e = cam.matrixWorld.elements; cam.position.x += (e[0] * lx + e[4] * ly) * ap; cam.position.y += (e[1] * lx + e[5] * ly) * ap; cam.position.z += (e[2] * lx + e[6] * ly) * ap; cam.updateMatrixWorld(true); }
      cam.setViewOffset(RW, RH, jx - lx * ap * pxs, jy + ly * ap * pxs, RW, RH); cam.updateProjectionMatrix();
      const u = dome.material.uniforms; u.eye.value.copy(cam.position); u.iv.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert(); const tpp = (sk.w || 1024) / 6.2832 * (c.fov * Math.PI / 180) / RH; u.lod.value = Math.max(0, Math.log2(tpp * Math.max(1, ap * pxs * .9 + (c.bgBlur || 0) * RH / 1920)));
      gl.setRenderTarget(sub); gl.setClearColor(0, 1); gl.clear(); if (!dbg.empty) gl.render(scene, cam); mAdd.uniforms.o.value.set(-jx / RW, jy / RH); mAdd.uniforms.k.value = 1 / N; run(mAdd, acc);
    }
    const c = pose(t, s); run(mPick, b1); for (let i = 0; i < 2; i++) { mBlur.uniforms.s.value = b1.texture; mBlur.uniforms.d.value.set(1.2 / b1.width, 0); run(mBlur, b2); mBlur.uniforms.s.value = b2.texture; mBlur.uniforms.d.value.set(0, 1.2 / b1.height); run(mBlur, b1); } mBlur.uniforms.s.value = b1.texture; mBlur.uniforms.d.value.set(1.4 / b3.width, 0); run(mBlur, b4); mBlur.uniforms.s.value = b4.texture; mBlur.uniforms.d.value.set(0, 1.4 / b3.height); run(mBlur, b3); mBlur.uniforms.s.value = b3.texture; mBlur.uniforms.d.value.set(2.6 / b3.width, 0); run(mBlur, b4); mBlur.uniforms.s.value = b4.texture; mBlur.uniforms.d.value.set(0, 2.6 / b3.height); run(mBlur, b3);
    const o = mOut.uniforms; o.ex.value = c.exp; o.bl.value = c.bloom; o.vg.value = c.vig; o.sat.value = c.sat; o.con.value = c.con; o.gn.value = c.grain; o.tm.value = Math.round(t * FPS) % 97 * 13.7; o.lift.value.set(c.lift || '#000'); run(mOut, null); c.start = s[0]; return { ...c, vig: 0 };
  }
  // heat vision: brightness -> colour
  const RAMP = [[0, 8, 6, 48], [.16, 26, 20, 130], [.34, 40, 60, 215], [.5, 130, 30, 190], [.66, 232, 52, 90], [.8, 255, 140, 30], [.92, 255, 226, 70], [1, 255, 255, 235]], LUT = new Uint8Array(768); for (let i = 0; i < 256; i++) { const v = i / 255; let k = 1; while (k < RAMP.length - 1 && RAMP[k][0] < v) k++; const a = RAMP[k - 1], b = RAMP[k], q = clamp((v - a[0]) / (b[0] - a[0])); for (let j = 0; j < 3; j++) LUT[i * 3 + j] = lerp(a[j + 1], b[j + 1], q); }
  const [ht, hx] = cv(540, 960, { willReadFrequently: true }), heat = () => { hx.drawImage(gl.domElement, 0, 0, 540, 960); const im = hx.getImageData(0, 0, 540, 960), d = im.data; for (let i = 0; i < d.length; i += 4) { const g = clamp(Math.round(d[i] * .4 + d[i + 1] * .45 + d[i + 2] * .15), 0, 255) * 3; d[i] = LUT[g]; d[i + 1] = LUT[g + 1]; d[i + 2] = LUT[g + 2]; } hx.putImageData(im, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(ht, 0, 0, W, H); };
  function renderAt(t) { t = clamp(t, 0, END - 1e-4); ctx.globalAlpha = 1; const c = renderFrame(t); c.heat ? heat() : ctx.drawImage(gl.domElement, 0, 0, W, H); D2.overlay(t, c, def); return out; }
  return { renderAt, out, gl, dbg, total: END, frames: Math.round(END * FPS), cues: { events: EV, music: MUS } };
}
