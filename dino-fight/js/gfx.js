// Engine: cel shader, ink outlines, painted sky, post pass. Everything is a function of the uniforms in U.
import * as T from '/node_modules/three/build/three.module.js';
export { T };
T.ColorManagement.enabled = false;
export const W = innerWidth, H = innerHeight;
const V3 = (x, y, z) => new T.Vector3(x, y, z), C3 = h => new T.Color(h);

export const U = {
  uTime: { value: 0 }, uLight: { value: V3(.4, .8, .5) }, uShadow: { value: C3(0x4a4a7a) }, uLit: { value: C3(0xffffff) },
  uRimC: { value: C3(0xffffff) }, uRim: { value: 0 }, uRimD: { value: V3(0, 0, -1) },
  uFogC: { value: C3(0xff8866) }, uFog: { value: new T.Vector2(60, 200) },
  uImp: { value: 0 }, uFg: { value: C3(0xffffff) }, uBg: { value: C3(0x000000) }, uRes: { value: new T.Vector2(W, H) },
  uKey: { value: V3(0, 0, 0) }, uKeyC: { value: C3(0x66ff88) }, uKeyR: { value: 0 }, uImpD: { value: 11 },   // a point light from auras and energy
};

export const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
`;

const celV = `
attribute vec3 sn; attribute vec4 col;
varying vec3 vW; varying vec4 vC; varying vec2 vUv2; uniform float uOut; uniform vec2 uRes; varying float vZ;
void main(){
  vec4 p = vec4(position,1.); vec3 n = sn;
  #ifdef USE_INSTANCING
    p = instanceMatrix*p; n = mat3(instanceMatrix)*n;
  #endif
  vC = col;
  #ifdef USE_INSTANCING_COLOR
    vC.rgb *= instanceColor;
  #endif
  vUv2 = uv;
  vec4 w = modelMatrix*p; vW = w.xyz; vec4 v = viewMatrix*w; vZ = -v.z; gl_Position = projectionMatrix*v;
  #ifdef OUTLINE
    vec3 nn = normalize(mat3(viewMatrix)*mat3(modelMatrix)*n);
    float px = clamp(uOut*projectionMatrix[1][1]*uRes.y*.5/max(gl_Position.w,.1), 1.3, 13.);
    gl_Position.xy += normalize(nn.xy+1e-5)*min(1.,length(nn.xy)*1.6)*px*2./uRes*gl_Position.w;
  #endif
}`;
const celF = `
varying vec3 vW; varying vec4 vC; varying vec2 vUv2; varying float vZ;
uniform vec3 uLight,uShadow,uLit,uRimC,uRimD,uFogC,uFg,uBg,uKey,uKeyC; uniform float uImpD,uRim,uImp,uTime,uOpac,uGlow,uGrid,uKeyR; uniform vec2 uFog; uniform vec3 uTint;
void main(){
  #ifdef OUTLINE
    vec3 oc = vC.rgb*uTint*.16*uShadow + vec3(.05,.015,.07);
    float f0 = smoothstep(uFog.x,uFog.y,vZ); oc = mix(oc,uFogC,f0*.9);
    if(uImp>.5) oc = uBg;
    gl_FragColor = vec4(oc,uOpac); return;
  #else
  vec3 N = normalize(cross(dFdx(vW),dFdy(vW))); vec3 V = normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N;
  float d = dot(N,normalize(uLight)), b = clamp(d*.55+.5,0.,1.);
  float q = clamp(floor(b*4.6)/3.6,0.,1.), k = mix(q,b,.3);
  vec3 base = vC.rgb*uTint; float fl = vC.a;                      // a: 0 shaded … 1 flat … 2+ emissive
  vec3 c = base*mix(uShadow,uLit,k);
  c = mix(c, base*mix(uShadow,uLit,.86+.14*k), clamp(fl,0.,1.));
  float fr = 1.-max(dot(N,V),0.);
  c += uRimC*uRim*step(.42,fr*(.55+.6*max(dot(N,normalize(uRimD)),0.)))*(1.-clamp(fl,0.,1.)*.5);
  if(uKeyR>0.){ vec3 L=uKey-vW; float r=length(L); float a=max(dot(N,L/r),0.)*smoothstep(uKeyR,0.,r); c += (base*.5+.03)*uKeyC*floor(a*4.+.35)/3.; }
  if(fl>1.001) c = base*(fl-1.+1.);
  if(uGrid>0.){ vec2 e=min(vUv2,1.-vUv2); float g=min(e.x,e.y), aw=fwidth(g)*1.2; c*=mix(.42,1.,smoothstep(uGrid-aw,uGrid+aw,g)); }
  c = mix(c,uFogC,smoothstep(uFog.x,uFog.y,vZ)*step(fl,1.5));
  if(uImp>.5){ float s = step(mix(.5,1.2,smoothstep(uImpD,uImpD*1.35,vZ)),b)*.999; if(fl>.5) s=1.; if(uGrid>0.) s=step(.985,b)*step(.03,min(min(vUv2.x,1.-vUv2.x),min(vUv2.y,1.-vUv2.y)))*step(vZ,26.); c = mix(uBg,uFg,s); }
  gl_FragColor = vec4(c,uOpac);
  #endif
}`;
export function celMat(o = {}) {
  return new T.ShaderMaterial({
    vertexShader: celV, fragmentShader: celF, defines: o.outline ? { OUTLINE: 1 } : {}, side: o.side ?? (o.outline ? T.BackSide : T.FrontSide),
    transparent: !!o.transparent, depthWrite: o.depthWrite ?? true,
    uniforms: { ...U, uOut: { value: o.width ?? .028 }, uOpac: { value: o.opacity ?? 1 }, uGlow: { value: 0 }, uGrid: { value: o.grid ?? 0 }, uTint: { value: C3(o.tint ?? 0xffffff) } },
  });
}

// ——— geometry: merge coloured primitives into one flat-shaded mesh with smooth hull normals ———
const _m = new T.Matrix4();
export function xf(px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new T.Matrix4().compose(V3(px, py, pz), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V3(sx, sy, sz));
}
export function merge(list) {   // [geometry, colour, matrix, flat]
  const pos = [], sn = [], col = [], uv = [];
  for (const [g0, c, m, fl = 0] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m);
    const p = g.attributes.position, map = new Map(), key = i => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
    const a = V3(), b = V3(), d = V3(), fn = [];
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); d.fromBufferAttribute(p, i + 2).sub(a); b.cross(d);
      if (b.length() > 1e-9) b.normalize(); fn.push(b.clone());
      for (let j = 0; j < 3; j++) { const k = key(i + j); if (!map.has(k)) map.set(k, []); const L = map.get(k); if (!L.some(n => n.dot(b) > .995)) L.push(b.clone()); }
    }
    const cc = C3(c), uu = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const s = V3(); map.get(key(i)).forEach(n => s.add(n)); if (s.length() < 1e-6) s.copy(fn[i / 3 | 0]); s.normalize();
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); sn.push(s.x, s.y, s.z); col.push(cc.r, cc.g, cc.b, fl); uv.push(uu ? uu.getX(i) : 0, uu ? uu.getY(i) : 0);
    }
  }
  const o = new T.BufferGeometry(); const A = (n, a, k) => o.setAttribute(n, new T.Float32BufferAttribute(a, k));
  A('position', pos, 3); A('sn', sn, 3); A('normal', sn, 3); A('col', col, 4); A('uv', uv, 2); return o;
}
export function part(list, o = {}) {   // a mesh plus its ink hull
  const g = merge(list), m = new T.Mesh(g, o.mat ?? celMat(o)); m.frustumCulled = false;
  if (o.outline !== false) { const h = new T.Mesh(g, celMat({ outline: true, width: o.width })); h.frustumCulled = false; m.add(h); m.hull = h; }
  return m;
}
export const ico = (r, d = 1) => new T.IcosahedronGeometry(r, d);
export const box = (x, y, z) => new T.BoxGeometry(x, y, z);
export const cyl = (a, b, h, n = 6, o = false) => new T.CylinderGeometry(a, b, h, n, 1, o);
export const cone = (r, h, n = 5) => new T.ConeGeometry(r, h, n, 1);
export const sph = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b);
export function loft(secs) {   // sections: [z, [[x,y]…]] with equal point counts → closed low-poly tube
  const v = [], n = secs[0][1].length, P = (i, j) => { const [z, r] = secs[i], q = r[(j + n) % n]; return [q[0], q[1], z]; };
  const tri = (a, b, c) => v.push(...a, ...b, ...c);
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < n; j++) { const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j); tri(a, b, c); tri(a, c, d); }
  for (const [i, f] of [[0, 1], [secs.length - 1, 0]]) for (let j = 1; j < n - 1; j++) f ? tri(P(i, 0), P(i, j + 1), P(i, j)) : tri(P(i, 0), P(i, j), P(i, j + 1));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}

// ——— renderer, scene, sky ———
export const cv = document.getElementById('gl');
export const R = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.outputColorSpace = T.LinearSRGBColorSpace; R.autoClear = false; R.info.autoReset = true;
export const scene = new T.Scene(), cam = new T.PerspectiveCamera(45, W / H, .08, 900);
export const SKY = {
  uTop: { value: C3(0x2b1055) }, uMid: { value: C3(0xd1345b) }, uHor: { value: C3(0xffb35c) }, uSunD: { value: V3(0, .1, -1) }, uSunR: { value: .3 }, uSunC: { value: C3(0xfff0c0) },
  uClA: { value: C3(0xff9a76) }, uClB: { value: C3(0x7a2360) }, uCloud: { value: .5 }, uVort: { value: 0 }, uStars: { value: 0 },
  uBurst: { value: 0 }, uBA: { value: C3(0xffffff) }, uBB: { value: C3(0x000000) }, uBC: { value: new T.Vector2(.5, .5) }, uBS: { value: 0 }, uBK: { value: 0 }, uIV: { value: new T.Matrix4() }, uCP: { value: V3(0, 0, 0) }, ...U,
};
const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: SKY,
  vertexShader: `varying vec2 vU; varying vec3 vD; uniform mat4 uIV; uniform vec3 uCP; void main(){ vU=uv; vec4 a=uIV*vec4(position.xy,1.,1.); vD=a.xyz/a.w-uCP; gl_Position=vec4(position.xy,1.,1.); }`,
  fragmentShader: NOISE + `varying vec2 vU; varying vec3 vD; uniform vec3 uTop,uMid,uHor,uSunD,uSunC,uClA,uClB,uBA,uBB,uFg,uBg; uniform float uSunR,uCloud,uVort,uStars,uTime,uBurst,uBS,uBK,uImp; uniform vec2 uBC,uRes;
  float rays(vec2 p,float seed,float n){ float a=atan(p.y,p.x)/6.2832+.5, r=length(p); float i=floor(a*n); float w=h21(vec2(i,seed)); float f=abs(fract(a*n)-.5)*2.; float len=.12+.75*h21(vec2(i,seed+7.)); return step(f,(.35+.65*w)*smoothstep(len*.55,len*1.6,r)*1.1)*step(.35,w); }
  void main(){
    vec3 d=normalize(vD); float y=d.y;
    float g=smoothstep(-.02,.34,y), g2=smoothstep(.22,.95,y);
    vec3 c=mix(mix(uHor,uMid,g),uTop,g2);
    if(uStars>0.){ vec2 s=vec2(atan(d.x,d.z)*38.,asin(clamp(y,-1.,1.))*38.); vec2 id=floor(s); float h=h21(id); vec2 q=fract(s)-.5-(vec2(h21(id+3.),h21(id+9.))-.5)*.6; float st=step(.9,h)*smoothstep(.10*h,.02,length(q)); c+=st*uStars*(.6+.4*sin(uTime*7.+h*40.)); }
    float sd=acos(clamp(dot(d,normalize(uSunD)),-1.,1.));
    c=mix(c,mix(uSunC,uHor,.45),smoothstep(uSunR*2.6,uSunR,sd)*.4*step(.001,uSunR));
    c=mix(c,mix(c,uSunC,.45),step(sd,uSunR*1.28)); c=mix(c,uSunC*1.12,step(sd,uSunR));
    // toon clouds: thresholded noise projected on a ceiling plane, two flat tones and a lit edge
    if(uCloud>0.&&y>-.02){
      vec2 p=d.xz/(max(y,0.)+.16)*1.15; if(uVort>0.){ float r=length(p),a=atan(p.y,p.x); a+=uVort*(2.6/(r+.5))+uTime*.35*uVort; p=vec2(cos(a),sin(a))*r*(1.+.2*uVort); }
      float n=fbm(p*1.5+vec2(uTime*.05,0.)), n2=fbm(p*1.5+vec2(uTime*.05+.16,.13));
      float th=1.-uCloud*.62; float m=smoothstep(th,th+.012,n), core=smoothstep(th+.06,th+.072,n2);
      vec3 cl=mix(uClA,uClB,core); c=mix(c,cl,m*smoothstep(-.02,.09,y)*.94);
    }
    if(uBurst>0.){ vec2 p=(vU-uBC)*vec2(uRes.x/uRes.y,1.); float r=length(p); vec3 bc=mix(uBA,uBB,smoothstep(.0,.62,r)); float q=rays(p,floor(uBS),90.)*.65+rays(p,floor(uBS)+31.,210.)*.35; bc=mix(bc,mix(uBB*.25,uBA*1.3,uBK),q*.75); c=mix(c,bc,uBurst); }
    if(uImp>.5){ vec2 p=(vU-uBC)*vec2(uRes.x/uRes.y,1.); float q=max(rays(p,floor(uBS),70.),rays(p,floor(uBS)+11.,160.)); if(uBC.y<-5.) q=uImp>1.5?1.:0.; c=mix(uFg,uBg,q); if(uImp>1.5) c=mix(uBg,uFg,q); }
    gl_FragColor=vec4(c,1.);
  }` }));
sky.frustumCulled = false; sky.renderOrder = -100; scene.add(sky);

// ——— post: MSAA scene → emissive bloom → radial smear, chroma split, grade ———
const RT = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o });
const main = RT(W, H, { depthBuffer: true, samples: 4 }), q1 = RT(W >> 2, H >> 2), q2 = RT(W >> 2, H >> 2), e1 = RT(W >> 4, H >> 4), e2 = RT(W >> 4, H >> 4);
const fs = new T.Scene(), fcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; fs.add(quad);
const FV = `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const FM = (f, u) => new T.ShaderMaterial({ vertexShader: FV, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
const mB = FM(`varying vec2 vU; uniform sampler2D t; uniform vec2 p; void main(){ vec3 s=vec3(0.); for(int x=0;x<2;x++)for(int y=0;y<2;y++) s+=max(min(texture2D(t,vU+(vec2(x,y)-.5)*p*2.).rgb,vec3(5.))-1.02,0.); gl_FragColor=vec4(s*.25,1.); }`, { t: { value: null }, p: { value: new T.Vector2(1 / W, 1 / H) } });
const mG = FM(`varying vec2 vU; uniform sampler2D t; uniform vec2 d; void main(){ vec3 s=texture2D(t,vU).rgb*.2; for(int i=1;i<6;i++){ float w=.2*exp(-float(i*i)*.09); s+=(texture2D(t,vU+d*float(i)).rgb+texture2D(t,vU-d*float(i)).rgb)*w; } gl_FragColor=vec4(s*.62,1.); }`, { t: { value: null }, d: { value: new T.Vector2() } });
export const POST = {
  t: { value: main.texture }, b1: { value: q1.texture }, b2: { value: e1.texture }, uBloom: { value: 1 }, uCA: { value: 0 }, uRad: { value: 0 }, uRC: { value: new T.Vector2(.5, .5) },
  uFlash: { value: 0 }, uFlC: { value: C3(0xffffff) }, uVig: { value: .35 }, uSat: { value: 1.08 }, uCon: { value: 1.04 }, uTintP: { value: C3(0xffffff) }, uDark: { value: 0 }, ...U,
};
const mF = FM(`varying vec2 vU; uniform sampler2D t,b1,b2; uniform float uBloom,uCA,uRad,uFlash,uVig,uSat,uCon,uImp,uDark; uniform vec2 uRC; uniform vec3 uFlC,uTintP;
  vec3 S(vec2 u){ vec2 d=u-uRC; if(uCA*(uImp>.5?.2:1.)>.0005) return vec3(texture2D(t,u+(d+vec2(.25,0.))*uCA*(uImp>.5?.2:1.)).r,texture2D(t,u).g,texture2D(t,u-(d+vec2(.25,0.))*uCA*(uImp>.5?.2:1.)).b); return texture2D(t,u).rgb; }
  void main(){ vec3 c; if(uRad>0.&&uImp<.5){ c=vec3(0.); float w=0.; for(int i=0;i<9;i++){ float k=float(i)/8.; float a=1.-.55*k; c+=S(uRC+(vU-uRC)*(1.-uRad*k))*a; w+=a; } c/=w; } else c=S(vU);
    c=min(c,vec3(1.6));
    if(uImp<.5){ c+=(texture2D(b1,vU).rgb*1.0+texture2D(b2,vU).rgb*1.1)*uBloom; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat); c=(c-.5)*uCon+.5; c*=uTintP; vec2 q=(vU-.5)*vec2(.95,.9); c*=1.-uVig*smoothstep(.22,.78,length(q)*1.25); }
    c*=1.-uDark; c=mix(c,uFlC,uFlash); gl_FragColor=vec4(clamp(c,0.,1.),1.); }`, POST);
const pass = (m, rt) => { quad.material = m; R.setRenderTarget(rt); R.render(fs, fcam); };
export function draw() {
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  SKY.uIV.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); SKY.uCP.value.copy(cam.position);
  R.setRenderTarget(main); R.clear(); R.render(scene, cam);
  if (U.uImp.value < .5) {
    mB.uniforms.t.value = main.texture; pass(mB, q1);
    const g = (a, b, dx, dy) => { mG.uniforms.t.value = a.texture; mG.uniforms.d.value.set(dx, dy); pass(mG, b); };
    g(q1, q2, 4 / W, 0); g(q2, q1, 0, 4 / H); g(q1, e2, 16 / W, 0); g(e2, e1, 0, 16 / H);
  }
  pass(mF, null);
}
const _v = V3();
export function project(x, y, z) { _v.set(x, y, z).project(cam); return [(_v.x * .5 + .5) * W, (-_v.y * .5 + .5) * H, _v.z < 1]; }   // the one world → screen function
