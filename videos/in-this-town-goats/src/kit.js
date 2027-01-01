// Maths, glossy low-poly materials and shapes, renderer. Every frame depends only on t: no Math.random, no clocks.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
await document.fonts.load('80px "Lilita One"');
export { THREE };
export const W = 1080, H = 1920, PI = Math.PI, { sin, cos, abs, max, min, floor, exp, hypot } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
export const io = x => x * x * (3 - 2 * x), out = x => 1 - (1 - x) ** 3, back = x => { const k = 2; return 1 + (k + 1) * (x - 1) ** 3 + k * (x - 1) ** 2; };
export const pop = (t, a, d = .3) => t <= a ? 0 : back(seg(t, a, a + d)), bump = (t, a, b) => t <= a || t >= b ? 0 : sin(PI * (t - a) / (b - a));
export const wob = (k, amp = 1, f = 22, d = 6) => k < 0 ? 0 : amp * exp(-k * d) * sin(k * f);
export const hash = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
export const mixAt = (t, ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const k = io(seg(t, ks[i - 1][0], ks[i][0])), a = ks[i - 1][1], b = ks[i][1]; return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], k)) : lerp(a, b, k); } return ks.at(-1)[1]; };

// ---------- materials: shiny plastic that mirrors the studio lights
const mc = new Map(), key = (c, o) => c + JSON.stringify(o);
export const mat = (c, o = {}) => { const k = key(c, o); if (!mc.has(k)) { const { r = .24, ...q } = o; mc.set(k, new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: 0, ior: 1.75, envMapIntensity: 1, ...q })); } return mc.get(k); };
export const flat = (c, o = {}) => { const k = 'f' + key(c, o); if (!mc.has(k)) mc.set(k, new THREE.MeshBasicMaterial({ color: c, ...o })); return mc.get(k); };
const M = c => c.isMaterial ? c : mat(c);
// facets stay visible, but the normal leans a little towards the smooth one so highlights slide across each facet
export function facet(g, k = .3) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = p.count, acc = new Map(), A = new THREE.Vector3(), B = A.clone(), C = A.clone(), F = [], id = i => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
  for (let i = 0; i < n; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2); const f = B.clone().sub(A).cross(C.clone().sub(A)).normalize(); F.push(f); for (let j = 0; j < 3; j++) { const q = id(i + j); acc.has(q) ? acc.get(q).add(f) : acc.set(q, f.clone()); } }
  const N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const s = acc.get(id(i)).clone().normalize(), f = F[floor(i / 3)], v = f.clone().multiplyScalar(1 - k).addScaledVector(s, k).normalize(); N.set([v.x, v.y, v.z], i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
const gc = new Map(); export const geo = (k, f) => { if (!gc.has(k)) gc.set(k, f()); return gc.get(k); };
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, M(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !o.material.isMeshBasicMaterial; return o; };
export const box = (w, h, d, c, x, y, z, r = .06) => mesh(geo(`b${w},${h},${d},${r}`, () => r ? new RoundedBoxGeometry(w, h, d, 2, min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d)), c, x, y, z);
export const cyl = (a, b, h, c, x, y, z, n = 8) => mesh(geo(`c${a},${b},${h},${n}`, () => facet(new THREE.CylinderGeometry(a, b, h, n))), c, x, y, z);
export const cone = (r, h, c, x, y, z, n = 6) => mesh(geo(`k${r},${h},${n}`, () => facet(new THREE.ConeGeometry(r, h, n))), c, x, y, z);
export const ico = (r, c, x, y, z, d = 1, jit = 0, seed = 1) => mesh(geo(`i${r},${d},${jit},${seed}`, () => { const g = new THREE.IcosahedronGeometry(r, d); if (jit) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = Math.round(p.getX(i) * 91) * 7.3 + Math.round(p.getY(i) * 91) * 3.1 + Math.round(p.getZ(i) * 91) * 11.7 + seed * 13, s = 1 + (hash(q) - .5) * jit * 2; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } } return facet(g); }), c, x, y, z);
export const sph = (r, c, x, y, z, a = 14, b = 10, k = .3) => mesh(geo(`s${r},${a},${b},${k}`, () => facet(new THREE.SphereGeometry(r, a, b), k)), c, x, y, z);
export const torus = (R, r, c, x, y, z, a = 6, b = 20, arc = PI * 2) => mesh(geo(`t${R},${r},${a},${b},${arc}`, () => facet(new THREE.TorusGeometry(R, r, a, b, arc))), c, x, y, z);
export const sc = (o, x, y = x, z = x) => { o.scale.set(x, y, z); return o; }, rot = (o, x, y, z) => { o.rotation.set(x, y, z); return o; }, at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
export const group = (...k) => { const g = new THREE.Group(); k.length && g.add(...k); return g; }, noShadow = o => { o.castShadow = o.receiveShadow = false; return o; };
export const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const sign = (txt, w, h, x, y, z, { bg = '#fff8e8', fg = '#2b1730', px = 900, r = 40 } = {}) => {
  const map = tex(px, Math.round(px * h / w), (g, a, b) => { if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, a, b, r); g.fill(); } const L = txt.split('\n'); let s = b / L.length * .8; g.font = `${s}px "Lilita One"`; s *= min(1, a * .88 / max(...L.map(l => g.measureText(l).width))); g.font = `${s}px "Lilita One"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; L.forEach((l, i) => g.fillText(l, a / 2, b / 2 + (i - (L.length - 1) / 2) * s * 1.05 + s * .04)); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: .02, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide })); m.position.set(x, y, z); m.receiveShadow = true; return m;
};
const blobM = new THREE.MeshBasicMaterial({ color: 0x0d2c34, transparent: true, opacity: .3, depthWrite: false });
export const blob = r => { const m = new THREE.Mesh(geo('blob' + r, () => new THREE.CircleGeometry(r, 18)), blobM); m.rotation.x = -PI / 2; m.position.y = .04; m.renderOrder = 1; return m; };
export const ghost = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });

// ---------- renderer
const gl = document.createElement('canvas'); export const R = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true });
R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, W / H, .5, 260); scene.fog = new THREE.Fog(0xffffff, 30, 120);
const hemi = new THREE.HemisphereLight(0xffffff, 0x4a8a86, 1), sun = new THREE.DirectionalLight(0xffffff, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .035; sun.shadow.radius = 2.5;
const rim = new THREE.DirectionalLight(0x9fe0ff, 1); scene.add(hemi, sun, sun.target, rim, rim.target);
let shW = 0; const shadowBox = w => { if (w === shW) return; shW = w; Object.assign(sun.shadow.camera, { left: -w, right: w, top: w, bottom: -w, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix(); };

// the studio the shiny things reflect: sky, ground and big soft lamps
const pm = new THREE.PMREMGenerator(R);
const studio = (top, mid, low, lamps) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(low) } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b,c;void main(){float h=normalize(p).y;gl_FragColor=vec4(mix(mix(c,b,smoothstep(-.25,.02,h)),a,smoothstep(.05,.8,h)),1.);}' })));
  for (const [x, y, z, w, h, c, i] of lamps) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); } return pm.fromScene(s, .012).texture; };
const ENV = {
  day: { a: 0x2f9df0, b: 0xbdefff, fog: 0xc4f0f5, sun: 0xfff1d2, si: 2.5, h: .8, hs: 0xf2fbff, hg: 0x4f9088, dir: [-7, 13, 9], rim: 0xbfeaff, ri: .9, ei: .62, tint: [1.01, 1, .98], env: studio(0x6fc4ff, 0xe6f8ff, 0x4f8f80, [[-14, 20, 16, 16, 9, 0xfff6e2, 9], [18, 12, 12, 5, 18, 0xffffff, 6], [0, 26, -10, 26, 5, 0xffffff, 4], [-22, 6, -4, 4, 16, 0xbfe8ff, 4]]) },
  gold: { a: 0x6a7df0, b: 0xffc68c, fog: 0xffcfa0, sun: 0xffbd70, si: 3, h: .7, hs: 0xdde4ff, hg: 0x8a6a60, dir: [-11, 7.5, 8], rim: 0xff9fd0, ri: 1.2, ei: .62, tint: [1.04, .99, .94], env: studio(0x7f8cf5, 0xffd9b0, 0x8a5a66, [[-20, 10, 12, 14, 10, 0xffd08a, 10], [18, 12, 12, 5, 18, 0xffe6ff, 5], [0, 26, -10, 26, 5, 0xffffff, 3]]) },
  night: { a: 0x0a1040, b: 0x4150a8, fog: 0x2b3478, sun: 0xbccfff, si: 2.8, h: .95, hs: 0x8fa4ff, hg: 0x2a3560, dir: [6, 12, 9], rim: 0xff8fd8, ri: 1, ei: .8, tint: [.99, 1, 1.07], env: studio(0x1a2468, 0x5a6ad0, 0x1a2048, [[14, 20, 14, 10, 10, 0xe6ecff, 8], [-18, 10, 12, 4, 16, 0xff9fe0, 4], [0, 24, -12, 24, 4, 0x9fc0ff, 4]]) },
  space: { a: 0x160a3c, b: 0x5a2f9a, fog: 0x2a1560, sun: 0xfff0d8, si: 3, h: .6, hs: 0xcfd0ff, hg: 0x4a3a90, dir: [-9, 11, 12], rim: 0x66e0ff, ri: 1.6, ei: .6, tint: [1.01, 1, 1.02], env: studio(0x3a2a90, 0x8a60d8, 0x2a1a60, [[-14, 18, 16, 14, 9, 0xffffff, 9], [18, 10, 10, 4, 18, 0x9fe8ff, 6], [0, -20, 10, 20, 5, 0xff8fd8, 3]]) },
};
const skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(0.,.45,normalize(p).y)),1.);}' })); scene.add(sky);
const moon = sph(6, flat(0xfff3c8), 0, 0, 0, 20, 14), clouds = group(), stars = group(); scene.add(moon, clouds, stars);
for (let i = 0; i < 12; i++) { const g = group(), h = q => hash(i * 9.1 + q); for (let j = 0; j < 4; j++) g.add(sc(ico(5 + floor(h(j) * 3), flat(0xffffff, { fog: false }), j * 5 - 7, h(j + 5) * 2, 0), 1, .6, .8)); const a = i / 12 * PI * 2; g.position.set(sin(a) * 150, 34 + h(9) * 44, cos(a) * 150); g.rotation.y = a; clouds.add(g); }
for (let i = 0; i < 130; i++) { const a = hash(i) * PI * 2, e = .05 + hash(i + 500) * 1.2, r = 185; stars.add(sc(mesh(geo('star', () => new THREE.IcosahedronGeometry(.5, 0)), flat(0xffffff, { fog: false }), cos(e) * sin(a) * r, sin(e) * r, cos(e) * cos(a) * r), .6 + hash(i + 90) * 1.1)); }
export const windowM = new THREE.MeshPhysicalMaterial({ color: 0x8fdcf5, roughness: .08, metalness: 0, ior: 2.1 }), lampM = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });

// ground mirror: a half-size flipped render laid over the ground, stronger at grazing angles
const mirror = new Reflector(new THREE.PlaneGeometry(260, 260), { textureWidth: W / 2, textureHeight: H / 2, clipBias: .002, multisample: 0, shader: { name: 'gloss', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, k: { value: 1 }, cam: { value: new THREE.Vector3() } },
  vertexShader: 'uniform mat4 textureMatrix;varying vec4 u;varying vec3 w;void main(){u=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform vec3 cam;uniform float k;varying vec4 u;varying vec3 w;void main(){vec2 p=u.xy/u.w;vec3 s=vec3(0.);for(int i=0;i<6;i++){float a=float(i)*2.4,r=sqrt(float(i)+.5)*.0016;s+=min(texture2D(tDiffuse,p+vec2(cos(a),sin(a)*.8)*r).rgb,vec3(1.4));}s/=6.;vec3 v=cam-w;float c=clamp(v.y/length(v),0.,1.),d=length(v.xz);gl_FragColor=vec4(s,k*mix(.4,.09,smoothstep(.05,.45,c))*(1.-smoothstep(40.,80.,d)));}' } });
mirror.rotation.x = -PI / 2; mirror.position.y = .055; mirror.material.transparent = true; mirror.material.depthWrite = false; mirror.renderOrder = 2; scene.add(mirror);

const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }), b1 = new THREE.WebGLRenderTarget(W / 4, H / 4, { type: THREE.HalfFloatType, depthBuffer: false }), b2 = b1.clone();
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false });
const bright = pass({ c: { value: rt.texture } }, 'varying vec2 u;uniform sampler2D c;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(mod(float(i),2.)-.5,floor(float(i)/2.)-.5)*2.;s+=min(texture2D(c,u+o/vec2(1080.,1920.)).rgb,vec3(6.));}s*=.25;float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*smoothstep(.95,1.9,l),1.);}');
const blur = pass({ c: { value: null }, d: { value: new THREE.Vector2() } }, 'varying vec2 u;uniform sampler2D c;uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-8;i<=8;i++){float f=float(i),g=exp(-f*f/26.);s+=texture2D(c,u+d*f*1.5).rgb*g;w+=g;}gl_FragColor=vec4(s/w,1.);}');
const post = pass({ c: { value: rt.texture }, d: { value: rt.depthTexture }, g: { value: b1.texture }, f: { value: 8 }, k: { value: 1 }, n: { value: .5 }, z: { value: 260 }, bl: { value: .55 }, tint: { value: new THREE.Color(1, 1, 1) } },
  `varying vec2 u;uniform sampler2D c,d,g;uniform float f,k,n,z,bl;uniform vec3 tint;
 float D(vec2 p){float e=texture2D(d,p).r;return n*z/(z-e*(z-n));}
 float coc(float q){return clamp((abs(q-f)-f*.16)/q*k,0.,1.)*12.;}
 void main(){float q=D(u),r0=coc(q);vec3 s=min(texture2D(c,u).rgb,vec3(3.));float w=1.;
 if(k>0.){for(int i=0;i<20;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/20.)*12.;vec2 p=u+vec2(cos(a),sin(a))*r/vec2(1080.,1920.);float qq=D(p),cc=coc(qq);if(qq>q+.3)cc=min(cc,r0);float m=smoothstep(r-1.5,r+1.5,cc);s+=min(texture2D(c,p).rgb,vec3(3.))*m;w+=m;}}
 s/=w;s+=texture2D(g,u).rgb*bl;s*=tint;float l=dot(s,vec3(.3,.59,.11));s=max(mix(vec3(l),s,1.06),0.);vec2 v=(u-.5)*vec2(.8,1.);s*=1.-dot(v,v)*.5;
 vec3 h=max(s-.72,0.);s=min(s,.72)+.28*(1.-exp(-h/.28));
 gl_FragColor=vec4(mix(s*12.92,1.055*pow(max(s,vec3(1e-5)),vec3(.41666))-.055,step(.0031308,s)),1.);}`);
const ps = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post), pc = new THREE.Camera(); quad.frustumCulled = false; ps.add(quad);
const run = (m, target) => { quad.material = m; R.setRenderTarget(target); R.render(ps, pc); };

// v: { env, o:[x,z origin], p, t, fov, blur, focus, roll, shadow, mirror, near }
export function draw(v) {
  const e = ENV[v.env || 'day'], o = v.o || [0, 0], nt = v.env === 'night', sp = v.env === 'space'; skyU.a.value.set(e.a); skyU.b.value.set(e.b); scene.fog.color.set(e.fog); scene.fog.near = nt ? 20 : 34; scene.fog.far = nt ? 100 : 130; scene.environment = e.env; scene.environmentIntensity = e.ei;
  hemi.color.set(e.hs); hemi.groundColor.set(e.hg); hemi.intensity = e.h; sun.color.set(e.sun); sun.intensity = e.si; const c = v.t, s = v.shadow || 11; shadowBox(s);
  sun.target.position.set(c[0], 0, c[2]); sun.position.set(c[0] + e.dir[0] * 2.2, e.dir[1] * 2.2, c[2] + e.dir[2] * 2.2); rim.color.set(e.rim); rim.intensity = e.ri; rim.position.set(c[0] + 8, 7, c[2] - 12); rim.target.position.set(c[0], 1, c[2]);
  post.uniforms.tint.value.setRGB(...e.tint); moon.visible = nt; stars.visible = nt || sp; clouds.visible = !nt && !sp; windowM.emissive.set(nt ? 0xffa83a : 0); windowM.emissiveIntensity = nt ? 1.3 : 0;
  camera.fov = v.fov || 30; camera.near = v.near || .5; camera.position.set(...v.p); camera.up.set(0, 1, 0); camera.lookAt(...v.t); camera.rotateZ(v.roll || 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  sky.position.copy(camera.position); stars.position.copy(camera.position); moon.position.set(o[0] + 20, 52, o[1] - 120); clouds.position.set(o[0], 0, o[1]); mirror.visible = v.mirror !== 0; mirror.material.uniforms.k.value = v.mirror ?? 1; mirror.material.uniforms.cam.value.copy(camera.position); mirror.position.x = o[0]; mirror.position.z = o[1];
  post.uniforms.f.value = v.focus ?? hypot(v.p[0] - c[0], v.p[1] - c[1], v.p[2] - c[2]); post.uniforms.k.value = v.blur ?? .7; post.uniforms.n.value = camera.near; post.uniforms.bl.value = v.bloom ?? .55;
  R.setRenderTarget(rt); R.render(scene, camera); run(bright, b1); blur.uniforms.c.value = b1.texture; blur.uniforms.d.value.set(4 / W, 0); run(blur, b2); blur.uniforms.c.value = b2.texture; blur.uniforms.d.value.set(0, 4 / H); run(blur, b1); run(post, null); return gl;
}
export const project = (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z < 1]; };
