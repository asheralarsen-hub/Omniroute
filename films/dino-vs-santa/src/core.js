// Core: renderer, cel shader, ink outlines, shadow map, post stack.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;
export { THREE };
const Q = new URLSearchParams(location.search);
export const W = +(Q.get('w') || 1920), H = Math.round(W * 9 / 16), FPS = 24;
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C = h => new THREE.Color(h);

// ---------- maths ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
export const E = {
  lin: t => t, in: t => t * t * t, out: t => 1 - (1 - t) ** 3, io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
  in2: t => t * t, out2: t => 1 - (1 - t) ** 2, io2: t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2,
  snap: t => 1 - (1 - t) ** 6, expo: t => t <= 0 ? 0 : 2 ** (10 * t - 10), hold: t => t < 1 ? 0 : 1,
  back: t => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
  elastic: t => t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-9 * t) * Math.sin((t * 10 - .75) * 2.0944) + 1,
};
/** Keyframe track over numbers, arrays or flat pose objects: [[time, value, ease], ...] */
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const [a, va] = keys[i - 1], [b, vb, e] = keys[i];
    return mix(va, vb, (typeof e === 'function' ? e : E[e || 'io2'])((t - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
}
export function mix(a, b, k) {
  if (typeof a === 'number') return a + (b - a) * k;
  if (Array.isArray(a)) return a.map((v, i) => v + (b[i] - v) * k);
  if (a && a.isVector3) return a.clone().lerp(b, k);
  if (typeof a === 'object') { const o = {}; for (const n in a) o[n] = n in b ? mix(a[n], b[n], k) : a[n]; for (const n in b) if (!(n in o)) o[n] = b[n]; return o; }
  return k < .5 ? a : b;
}
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const n1 = (x, s = 0) => { const f = i => { const v = Math.sin((i + s * 57.3) * 127.1) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }; const i = Math.floor(x), u = x - i; return lerp(f(i), f(i + 1), u * u * (3 - 2 * u)); };
export class Spring { constructor(k = 90, d = 9, v = 0) { this.k = k; this.d = d; this.x = v; this.v = 0; } step(target, dt) { const n = 4; for (let i = 0; i < n; i++) { this.v += ((target - this.x) * this.k - this.v * this.d) * dt / n; this.x += this.v * dt / n; } return this.x; } }

// ---------- renderer ----------
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.autoClear = true;
document.body.append(renderer.domElement);
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(45, 16 / 9, .1, 6000);

// ---------- shared uniforms ----------
const SM = 2048;
export const shRT = new THREE.WebGLRenderTarget(SM, SM, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
shRT.depthTexture = new THREE.DepthTexture(SM, SM, THREE.UnsignedIntType);
export const shCam = new THREE.OrthographicCamera(-20, 20, 20, -20, 1, 600); shCam.layers.set(1);
export const G = {
  uTime: { value: 0 }, uL: { value: V3(.5, .8, .4).normalize() }, uLC: { value: C(0xffffff) }, uST: { value: C(0x6f7fc4) },
  uSM: { value: shRT.depthTexture }, uSMat: { value: new THREE.Matrix4() }, uShOn: { value: 1 },
  uFogC: { value: C(0x223366) }, uFogD: { value: .004 }, uRimC: { value: C(0x88ccff) }, uRimP: { value: .32 },
  uP0: { value: new THREE.Vector4(0, 0, 0, 0) }, uP0C: { value: C(0) }, uP1: { value: new THREE.Vector4(0, 0, 0, 0) }, uP1C: { value: C(0) },
  uRes: { value: new THREE.Vector2(W, H) }, uOut: { value: 1 }, uInk: { value: C(0x170c26) },
};
export const NOISE = `
float h1(float n){return fract(sin(n)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s/.9375;}
float fb3(vec3 p){return (vn3(p)*.57+vn3(p*2.1+7.)*.29+vn3(p*4.3+3.)*.14);}
`;
const VERT = `
varying vec3 vW;varying vec3 vN;varying vec3 vO;varying vec3 vC;varying vec2 vU;varying float vI;
uniform float uTime; UVERT
void main(){mat4 M=modelMatrix;vC=vec3(1.);vI=0.;
#ifdef USE_INSTANCING
M=modelMatrix*instanceMatrix;vI=float(gl_InstanceID);
#endif
#ifdef USE_INSTANCING_COLOR
vC=instanceColor;
#endif
vO=position;vU=uv;vec3 p=position;vec3 nn=normal; VINJ
vec4 w=M*vec4(p,1.);vW=w.xyz;vN=mat3(M)*nn;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG = `
varying vec3 vW;varying vec3 vN;varying vec3 vO;varying vec3 vC;varying vec2 vU;varying float vI;
uniform float uTime,uShOn,uFogD,uRimP,uFlash,uCor,uSeed,uEm,uGrad;uniform vec3 uL,uLC,uST,uFogC,uRimC,uP0C,uP1C,uColor,uFlashC,uShade,uCorC;uniform vec4 uP0,uP1;uniform sampler2D uSM;uniform mat4 uSMat;
${NOISE} UFRAG
float shd(vec3 p,vec3 N){vec4 s=uSMat*vec4(p+N*uGrad,1.);vec3 q=s.xyz*.5+.5;if(uShOn<.5||q.x<.002||q.y<.002||q.x>.998||q.y>.998||q.z>1.)return 1.;
 float a=0.;vec2 o=vec2(.6/${SM}.,-.6/${SM}.);float z=q.z-.0009;
 a+=step(z,texture2D(uSM,q.xy+o.xx).r);a+=step(z,texture2D(uSM,q.xy+o.xy).r);a+=step(z,texture2D(uSM,q.xy+o.yx).r);a+=step(z,texture2D(uSM,q.xy+o.yy).r);return smoothstep(.3,.7,a*.25);}
void main(){
#ifdef FLAT
 vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));
#else
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
#endif
 vec3 V=normalize(cameraPosition-vW);vec3 base=uColor*vC;vec3 emi=vec3(0.);float gloss=0.; FINJ
 #ifdef COR
 if(uCor>.001){float n=fb3(vO*2.3+uSeed);float d=uCor*1.3-.15-n;if(d>0.||uCor>.99)base=uCorC;if(d>0.&&d<.05&&uCor<.99)emi+=vec3(1.1,.25,1.0);}
 #endif
 float nl=dot(N,uL);float sh=shd(vW,N);float l=nl*.5+.5;l=min(l,mix(.40,1.,sh));
 #ifdef FLAT
 float a=step(.80,l),b=step(.52,l),c=step(.27,l);
 #else
 float w=fwidth(l)+.004;float a=smoothstep(.84-w,.84+w,l),b=smoothstep(.54-w,.54+w,l),c=smoothstep(.24-w,.24+w,l);
 #endif
 vec3 S=uST*uShade;vec3 col=mix(base*S*S*1.05,base*S,c);col=mix(col,base*uLC,b);col=mix(col,min(base*uLC*1.13+.035,vec3(1.25)),a);
 #ifdef FLAT
 col*=1.+(l-.5)*.16;
 #endif
 // two hard-edged dynamic point lights (explosions, auras)
 for(int i=0;i<2;i++){vec4 P=i==0?uP0:uP1;vec3 PC=i==0?uP0C:uP1C;if(P.w>0.){vec3 d=P.xyz-vW;float r=length(d);float q=(dot(N,d/r)*.5+.5)*(1.-r/P.w);col+=base*PC*(step(.18,q)*.35+step(.42,q)*.55)+PC*step(.60,q)*.10;}}
 float nv=1.-max(dot(N,V),0.);float rim=step(1.-uRimP,nv)*step(-.15,dot(N,normalize(vec3(-uL.x,.55,-uL.z))));col+=uRimC*rim*.42*(.35+base);
 col=min(col,vec3(1.));col+=emi+base*uEm;col=mix(col,uFlashC,uFlash);
 float dist=length(cameraPosition-vW);float f=1.-exp(-pow(dist*uFogD,1.4));
 #ifndef NOFOG
 col=mix(col,uFogC,clamp(f,0.,.94));
 #endif
 gl_FragColor=vec4(col,1.);}`;
/** Cel material. o: flat, em (self light), shade (extra shadow tint), cor (corruptible), frag/vert injections, uniforms, side, nofog */
export function toon(color, o = {}) {
  const d = {}; if (o.flat !== false) d.FLAT = 1; if (o.cor) d.COR = 1; if (o.nofog) d.NOFOG = 1;
  const m = new THREE.ShaderMaterial({
    defines: d, side: o.side ?? THREE.FrontSide,
    uniforms: { ...G, uColor: { value: C(color) }, uFlash: { value: 0 }, uFlashC: { value: C(0xffffff) }, uCor: o.cor || { value: 0 }, uCorC: { value: C(o.corC ?? 0x5b1e96) }, uSeed: { value: o.seed || 0 }, uEm: { value: o.em || 0 }, uShade: { value: C(o.shade || 0xffffff) }, uGrad: { value: o.bias || .03 }, ...(o.uniforms || {}) },
    vertexShader: VERT.replace('UVERT', o.uvert || '').replace('VINJ', o.vert || ''), fragmentShader: FRAG.replace('UFRAG', o.ufrag || '').replace('FINJ', o.frag ? `{${o.frag}}` : ''),
  });
  return m;
}
/** Unlit effect material: frag writes `vec4 c`. */
export function fxmat(frag, o = {}) {
  return new THREE.ShaderMaterial({
    transparent: o.opaque ? false : true, depthWrite: !!o.opaque, depthTest: o.depthTest !== false, side: o.side ?? THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { ...G, ...(o.uniforms || {}) },
    vertexShader: VERT.replace('UVERT', o.uvert || '').replace('VINJ', o.vert || ''),
    fragmentShader: `varying vec3 vW;varying vec3 vN;varying vec3 vO;varying vec3 vC;varying vec2 vU;varying float vI;uniform float uTime,uFogD;uniform vec3 uFogC,uL;${NOISE}${o.ufrag || ''}\nvoid main(){vec4 c=vec4(1.);${frag}\ngl_FragColor=c;}`,
  });
}
// ---------- ink outlines (inverted hull, screen-space width) ----------
const OUTV = `attribute vec3 aN;uniform vec2 uRes;uniform float uOut,uWd;uniform float uFogD;varying float vF;
void main(){mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=modelMatrix*instanceMatrix;
#endif
vec4 w=M*vec4(position,1.);vec3 n=mat3(M)*aN;vec4 c=projectionMatrix*viewMatrix*w;vec2 d=(projectionMatrix*vec4(mat3(viewMatrix)*n,0.)).xy;d=d/max(length(d),1e-5);
float px=uWd*uOut*clamp(11./c.w,.32,1.55)*(uRes.y/1080.);c.xy+=d*px*2./uRes*c.w;c.z+=.0004*c.w;gl_Position=c;float D=length(cameraPosition-w.xyz);vF=clamp(1.-exp(-pow(D*uFogD,1.4)),0.,.94);}`;
const outCache = {};
export function inkMat(w = 3.4, ink) {
  const k = w + '_' + (ink ?? ''); if (outCache[k]) return outCache[k];
  return outCache[k] = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...G, uWd: { value: w }, ...(ink !== undefined ? { uInk: { value: C(ink) } } : {}) }, vertexShader: OUTV, fragmentShader: `uniform vec3 uInk,uFogC;varying float vF;void main(){gl_FragColor=vec4(mix(uInk,uFogC,vF),1.);}` });
}
/** Averages normals by position so hull outlines stay closed on hard edges. */
export function weld(g) {
  if (g.index) g = g.toNonIndexed(); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), a = new Float32Array(p.count * 3);
  const key = i => Math.round(p.getX(i) * 2e3) + ',' + Math.round(p.getY(i) * 2e3) + ',' + Math.round(p.getZ(i) * 2e3);
  for (let i = 0; i < p.count; i++) { const k = key(i); const v = m.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); m.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = m.get(key(i)), l = Math.hypot(...v) || 1; a[i * 3] = v[0] / l; a[i * 3 + 1] = v[1] / l; a[i * 3 + 2] = v[2] / l; }
  g.setAttribute('aN', new THREE.BufferAttribute(a, 3)); return g;
}
/** Mesh with optional ink hull; casts shadows by default. */
export function mk(geo, mat, o = {}) {
  if (!geo.attributes.aN && o.ink !== 0) geo = weld(geo); if (geo.attributes.aN && mat.defines && !('FLAT' in mat.defines)) geo.setAttribute('normal', geo.attributes.aN);
  const m = new THREE.Mesh(geo, mat); if (o.cast !== false) m.layers.enable(1);
  if (o.ink !== 0) { const h = new THREE.Mesh(geo, inkMat(o.ink || 3.4, o.inkC)); h.layers.set(0); m.add(h); m.ink = h; }
  if (o.p) m.position.set(...o.p); if (o.r) m.rotation.set(...o.r); if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s);
  if (o.to) o.to.add(m); m.frustumCulled = o.cull !== false; if (m.ink) m.ink.frustumCulled = m.frustumCulled; return m;
}
/** Instanced mesh with matching ink hull. */
export function inst(g, mat, max, o = {}) {
  if (!g.attributes.aN) g = weld(g); if (mat.defines && !('FLAT' in mat.defines)) g.setAttribute('normal', g.attributes.aN);
  const m = new THREE.InstancedMesh(g, mat, max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; if (o.color !== false) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
  if (o.cast !== false) m.layers.enable(1); if (o.to) o.to.add(m);
  if (o.ink !== 0) { const h = new THREE.InstancedMesh(g, inkMat(o.ink || 2.6, o.inkC), max); h.instanceMatrix = m.instanceMatrix; h.frustumCulled = false; m.add(h); m.hull = h; h.count = 0; } m.setN = n => { m.count = n; if (m.hull) m.hull.count = n; m.visible = n > 0; }; m.setN(0); return m;
}
export const geo = {
  ico: (d = 1, r = 1) => new THREE.IcosahedronGeometry(r, d), box: (x = 1, y = 1, z = 1) => new THREE.BoxGeometry(x, y, z),
  cyl: (a = 1, b = 1, h = 1, s = 8, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open), sph: (r = 1, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b),
  tor: (r = 1, t = .2, a = 6, b = 14) => new THREE.TorusGeometry(r, t, a, b), cone: (r = 1, h = 1, s = 6) => new THREE.ConeGeometry(r, h, s),
  /** lumpy rock */ rock: (d = 1, amp = .25, seed = 1) => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + amp * (Math.sin(x * 5.1 + seed * 3) * Math.cos(y * 4.3 + seed) + Math.sin(z * 6.7 + seed * 2) * .6); p.setXYZ(i, x * k, y * k, z * k); } return g; },
};

// ---------- post ----------
const rtO = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const rtS = new THREE.WebGLRenderTarget(W, H, { ...rtO, samples: 4 });
const lv = [4, 8, 16].map(k => [0, 1].map(() => new THREE.WebGLRenderTarget(W / k | 0, H / k | 0, { ...rtO, depthBuffer: false })));
const qs = new THREE.Scene(), qc = new THREE.Camera(), qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); qm.frustumCulled = false; qs.add(qm);
const QV = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mBright = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: .98 } }, vertexShader: QV, fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);c+=texture2D(t,v+px*vec2(-1,-1)).rgb;c+=texture2D(t,v+px*vec2(1,-1)).rgb;c+=texture2D(t,v+px*vec2(-1,1)).rgb;c+=texture2D(t,v+px*vec2(1,1)).rgb;c=min(c*.25,vec3(4.));float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+.35,m),1.);}` });
const mBlur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: QV, fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.2270;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.3162;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}` });
export const tcv = document.createElement('canvas'); tcv.width = W; tcv.height = H; export const tx = tcv.getContext('2d');
const txT = new THREE.CanvasTexture(tcv); txT.minFilter = txT.magFilter = THREE.LinearFilter; txT.generateMipmaps = false; txT.premultiplyAlpha = true;
export const FXD = { bloom: .55, rad: 0, cen: [.5, .5], ca: 0, sat: 1.06, con: 1.05, vig: .35, imp: 0, impA: 0x0b0712, impB: 0xffffff, impT: .45, flash: 0, flashC: 0xffffff, bar: 0, fade: 0, fadeC: 0x000000, spd: 0, spdC: 0xffffff, spdR: .34, par: 0, parA: 0, tint: 0xffffff, half: 0, split: 0 };
export const FX = { ...FXD };
const mComp = new THREE.ShaderMaterial({
  uniforms: { tS: { value: rtS.texture }, a: { value: lv[0][0].texture }, b: { value: lv[1][0].texture }, c: { value: lv[2][0].texture }, tT: { value: txT }, uTxt: { value: 0 }, uTime: G.uTime, uA: { value: W / H }, uH: { value: H }, ...Object.fromEntries(Object.entries(FXD).map(([k, v]) => ['f_' + k, { value: /C$|^impA|^impB|tint/.test(k) ? C(v) : k === 'cen' ? new THREE.Vector2(.5, .5) : v }])) },
  vertexShader: QV, fragmentShader: `varying vec2 v;uniform sampler2D tS,a,b,c,tT;uniform float uTxt,uTime,uA,uH,f_bloom,f_rad,f_ca,f_sat,f_con,f_vig,f_imp,f_impT,f_flash,f_bar,f_fade,f_spd,f_spdR,f_par,f_parA,f_half,f_split;uniform vec2 f_cen;uniform vec3 f_impA,f_impB,f_flashC,f_fadeC,f_spdC,f_tint;
  float h(float n){return fract(sin(n)*43758.5453);}float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  void main(){vec2 d=v-f_cen;vec3 o;
  if(f_rad>.002){o=vec3(0.);float j=h2(gl_FragCoord.xy+fract(uTime)*61.);for(int i=0;i<9;i++)o+=texture2D(tS,f_cen+d*(1.-f_rad*(float(i)+j)/9.)).rgb;o/=9.;}else o=texture2D(tS,v).rgb;
  if(f_ca>.0005){o.r=mix(o.r,texture2D(tS,f_cen+d*(1.+f_ca)+vec2(f_ca*.25,0.)).r,.9);o.b=mix(o.b,texture2D(tS,f_cen+d*(1.-f_ca)-vec2(f_ca*.25,0.)).b,.9);}
  o+=(texture2D(a,v).rgb*.5+texture2D(b,v).rgb*.35+texture2D(c,v).rgb*.45)*f_bloom;
  o=(o-.5)*f_con+.5;float L=dot(o,vec3(.3,.59,.11));o=mix(vec3(L),o,f_sat)*f_tint;
  vec2 q=vec2(d.x*uA,d.y);float r=length(q);
  if(f_spd>.001){float an=atan(q.y,q.x)/6.28318+.5;float T=floor(uTime*12.);float m=0.;for(int k=0;k<2;k++){float N=k==0?90.:170.;float s=an*N;float id=mod(floor(s),N);float e=h(id*1.7+T*13.1+float(k)*31.);float st=f_spdR+e*.55;float w=(.10+.40*h(id*3.1+T*7.))*smoothstep(st,st+.45,r);if(e<.62)m=max(m,step(abs(fract(s)-.5),w));}o=mix(o,f_spdC,m*f_spd);}
  if(f_par>.001){float ca=cos(f_parA),sa=sin(f_parA);vec2 k=vec2(ca*d.x*uA+sa*d.y,-sa*d.x*uA+ca*d.y);float m=0.;for(int i=0;i<2;i++){float N=i==0?46.:97.;float id=floor(k.y*N);float e=h(id*2.3+float(i)*9.);float x=fract(k.x*(.25+.2*e)-uTime*(4.+5.*e)+e*7.);float w=.5*h(id*5.1)*(smoothstep(0.,.25,x)*smoothstep(.6,.45,x));if(e>.55)m=max(m,step(abs(fract(k.y*N)-.5),w));}o=mix(o,f_spdC,m*f_par*(.35+.65*smoothstep(.12,.5,abs(k.y))));}
  if(f_half>.001){float cs=uH/150.;vec2 g=mat2(.7071,.7071,-.7071,.7071)*gl_FragCoord.xy/cs;float ll=dot(o,vec3(.3,.59,.11));float dt=length(fract(g)-.5);o*=1.-f_half*.45*step(dt,.62*(1.-ll)-.12);}
  if(f_imp>.001){float ll=dot(o,vec3(.34,.5,.16));float s=smoothstep(f_impT-.02,f_impT+.02,ll);o=mix(o,mix(f_impA,f_impB,s),f_imp);}
  o=mix(o,f_flashC,f_flash);
  o*=1.-f_vig*smoothstep(.45,1.15,r);
  if(uTxt>.5){vec4 T=texture2D(tT,v);o=o*(1.-T.a)+T.rgb;}
  float bh=f_bar*.128;if(v.y<bh||v.y>1.-bh)o=mix(o,vec3(.012,.008,.02),1.);
  if(uTxt>1.5){vec4 T=texture2D(tT,v);o=o*(1.-T.a)+T.rgb;}
  o=mix(o,f_fadeC,f_fade);o+=(h2(gl_FragCoord.xy+fract(uTime)*97.)-.5)*.016;gl_FragColor=vec4(o,1.);}`,
});
const pass = (m, rt) => { qm.material = m; renderer.setRenderTarget(rt); renderer.render(qs, qc); };
const depthMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
export const SH = { on: true, r: 18, at: V3(), };
export const txt = { on: 0 }; // 1 = under letterbox, 2 = over
export function draw() {
  if (SH.on) {
    const L = G.uL.value; shCam.left = shCam.bottom = -SH.r; shCam.right = shCam.top = SH.r; shCam.far = 600; shCam.position.copy(SH.at).addScaledVector(L, 250); shCam.up.set(0, 1, .001); shCam.lookAt(SH.at); shCam.updateProjectionMatrix(); shCam.updateMatrixWorld();
    G.uSMat.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);
    scene.overrideMaterial = depthMat; renderer.setRenderTarget(shRT); renderer.clear(); renderer.render(scene, shCam); scene.overrideMaterial = null;
  }
  G.uShOn.value = SH.on ? 1 : 0;
  renderer.setRenderTarget(rtS); renderer.render(scene, camera);
  if (FX.bloom > 0) {
    mBright.uniforms.t.value = rtS.texture; mBright.uniforms.px.value.set(1.2 / W, 1.2 / H); pass(mBright, lv[0][0]);
    lv.forEach((p, i) => {
      if (i) { mBright.uniforms.th.value = -1; mBright.uniforms.t.value = lv[i - 1][0].texture; mBright.uniforms.px.value.set(.8 / p[0].width, .8 / p[0].height); pass(mBright, p[0]); mBright.uniforms.th.value = .98; }
      for (let k = 0; k < 2; k++) { mBlur.uniforms.t.value = p[0].texture; mBlur.uniforms.d.value.set(1 / p[0].width, 0); pass(mBlur, p[1]); mBlur.uniforms.t.value = p[1].texture; mBlur.uniforms.d.value.set(0, 1 / p[0].height); pass(mBlur, p[0]); }
    });
  }
  const u = mComp.uniforms; for (const k in FX) { const q = u['f_' + k].value; if (k === 'cen') q.set(...FX.cen); else if (q && q.isColor) q.set(FX[k]); else u['f_' + k].value = FX[k]; }
  u.uTxt.value = txt.on; if (txt.on) txT.needsUpdate = true; pass(mComp, null);
}
