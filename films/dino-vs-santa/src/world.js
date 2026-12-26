// World: sky, frozen-lake arena, forest, mountains, cottage yard, props.
import { THREE, V3, C, G, scene, toon, fxmat, mk, inst, geo, weld, clamp, lerp, mulberry, NOISE, renderer, FX, smooth } from './core.js';
import { cbox, merge, Limb } from './chars.js';

// ---------- sky ----------
const c3 = h => C(h);
export const SKY = {
  night: { top: 0x070d33, mid: 0x18327e, hor: 0x5a93d6, st: 1, au: 1, mo: 1, cc: .30, c1: 0x101a4c, c2: 0x1f3578, c3: 0x5f86cc, vo: 0, ey: 0x88ccff, ei: 0, fog: 0x3a63b0, fd: .0032, sh: 0x5f70c8, lc: 0xeaf4ff, rim: 0xaee0ff },
  corrupt: { top: 0x12042a, mid: 0x4a1476, hor: 0xd052c0, st: .25, au: 0, mo: 1, cc: .56, c1: 0x1f0a3c, c2: 0x4d1c80, c3: 0xb04ad0, vo: 1.5, ey: 0xff6bf0, ei: .8, fog: 0x7a2f9a, fd: .0036, sh: 0x6a52b8, lc: 0xf6e4ff, rim: 0xff9bf4 },
  meteor: { top: 0x1c0414, mid: 0x7a1626, hor: 0xff7a34, st: 0, au: 0, mo: 0, cc: .66, c1: 0x26081a, c2: 0x741a2a, c3: 0xf2622c, vo: 2.2, ey: 0xffd060, ei: 1.5, fog: 0xa03a34, fd: .0040, sh: 0x7a4a7c, lc: 0xffe6cc, rim: 0xffa050 },
  above: { top: 0x050828, mid: 0x123a86, hor: 0x86d8ff, st: 1, au: .5, mo: 1, cc: 0, c1: 0x101a4c, c2: 0x1f3578, c3: 0x5f86cc, vo: 0, ey: 0, ei: 0, fog: 0x4f9ae0, fd: .0016, sh: 0x6078d0, lc: 0xf2f8ff, rim: 0xbfe8ff },
  ash: { top: 0x1b1828, mid: 0x3c3a54, hor: 0x8b8496, st: 0, au: 0, mo: 0, cc: .62, c1: 0x201d30, c2: 0x3f3c58, c3: 0x77728a, vo: .6, ey: 0x9a90b0, ei: 0, fog: 0x6c6880, fd: .011, sh: 0x6a6a98, lc: 0xe6e2f0, rim: 0xb8b8dc },
  power: { top: 0x04231f, mid: 0x0d6a58, hor: 0xffe27a, st: .3, au: 0, mo: 0, cc: .60, c1: 0x06282a, c2: 0x127058, c3: 0xb8f07a, vo: 2.6, ey: 0xfff6b0, ei: 1.8, fog: 0x2f8a6a, fd: .0036, sh: 0x55808c, lc: 0xfffbe0, rim: 0xe8ff8a },
  clash: { top: 0x0a0418, mid: 0x3a1a70, hor: 0xffb0e0, st: .5, au: 0, mo: 0, cc: .60, c1: 0x140830, c2: 0x45208a, c3: 0xff8ad0, vo: 3.4, ey: 0xffffff, ei: 2.2, fog: 0x6a3a9a, fd: .0030, sh: 0x6a5cc0, lc: 0xffffff, rim: 0xffffff },
  dawn: { top: 0x3f7fd8, mid: 0xffb79c, hor: 0xffe7a6, st: .12, au: 0, mo: 0, cc: .46, c1: 0xc77fae, c2: 0xffa99a, c3: 0xfff0d0, vo: 0, ey: 0xffffff, ei: 0, fog: 0xffd0b0, fd: .0030, sh: 0xa994dc, lc: 0xfff2dc, rim: 0xffe9b0 },
  space: { top: 0x02030d, mid: 0x050a22, hor: 0x0b1a44, st: 1.4, au: 0, mo: 1, cc: 0, c1: 0, c2: 0, c3: 0, vo: 0, ey: 0, ei: 0, fog: 0x050a22, fd: .00001, sh: 0x4a58a8, lc: 0xffffff, rim: 0x9fd4ff },
};
const su = { top: { value: c3(0) }, mid: { value: c3(0) }, hor: { value: c3(0) }, c1: { value: c3(0) }, c2: { value: c3(0) }, c3: { value: c3(0) }, ey: { value: c3(0) }, st: { value: 0 }, au: { value: 0 }, mo: { value: 0 }, cc: { value: 0 }, vo: { value: 0 }, ei: { value: 0 }, vd: { value: new THREE.Vector2(0, -1.2) }, md: { value: V3(-.45, .42, -.8).normalize() }, ms: { value: .115 }, mk: { value: 0 }, ct: { value: 0 }, spin: { value: 1 } };
export const sky = new THREE.Mesh(new THREE.SphereGeometry(4500, 40, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { ...G, ...su },
  vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;gl_Position.z=p.w*.99999;}',
  fragmentShader: `varying vec3 d;uniform float uTime,st,au,mo,cc,vo,ei,ms,mk,ct,spin;uniform vec3 top,mid,hor,c1,c2,c3,ey,md;uniform vec2 vd;${NOISE}
  void main(){vec3 D=normalize(d);float y=D.y;vec3 c=mix(hor,mid,smoothstep(-.03,.24,y));c=mix(c,top,smoothstep(.18,.78,y));
  if(st>.01){vec3 p=D*95.;vec3 i=floor(p);float h=h3(i);if(h>.972){vec3 f=fract(p)-.5;float r=length(f);float tw=.7+.3*sin(uTime*3.+h*900.);c+=vec3(.9,.95,1.)*st*smoothstep(.24*fract(h*91.)+.05,.0,r)*tw*1.6*smoothstep(-.02,.25,y+.1*st);}}
  if(au>.01&&y>.02){vec2 p=D.xz/(y+.35);float w=fbm(vec2(p.x*1.6+uTime*.05,p.y*.8));float b=0.;for(int i=0;i<3;i++){float fi=float(i);float ln=p.y*1.1+.55+fi*.42+sin(p.x*2.1+fi*2.+uTime*.12)*.22+(w-.5)*.7;float e=smoothstep(.0,.05,ln)*smoothstep(.55,.0,ln);float ray=.55+.45*step(.42,vn(vec2(p.x*14.+fi*9.,uTime*.25)));b+=floor(e*ray*4.+.35)/4.;}
   vec3 ac=mix(vec3(.10,.95,.62),vec3(.35,.45,1.),smoothstep(.25,.8,y));c+=ac*b*.42*au*smoothstep(.02,.18,y)*smoothstep(.95,.5,y);}
  if(mo>.01){float a=acos(clamp(dot(D,md),-1.,1.));vec3 q=D-md*dot(D,md);if(a<ms){vec3 pq=q/ms;float n=fb3(pq*2.4+3.);vec3 mc=mix(vec3(1.02,1.0,.90),vec3(.80,.84,.92),step(.52,n));mc=mix(mc,vec3(.66,.72,.86),step(.66,n));
    if(mk>0.){float an=atan(pq.y,pq.x);float rr=length(pq);float cr=1.;for(int i=0;i<7;i++){float fi=float(i);float ta=fi*.92+.3+(vn(vec2(rr*7.,fi*3.))-.5)*.55;float da=abs(mod(an-ta+3.14159,6.28318)-3.14159)*rr;cr=min(cr,step(.035*(1.2-rr),da)+step(mk*1.3,rr));}mc=mix(vec3(.12,.05,.2),mc,cr);}
    c=mix(c,mc,mo*smoothstep(ms,ms-.002,a));}else{float hl=floor(3.*smoothstep(ms*2.3,ms,a)+.2)/3.;c+=vec3(.30,.36,.55)*hl*.35*mo;}}
  if(cc>.01&&y>-.02){vec2 p=D.xz/(max(y,0.)+.16)*.62;vec2 q=p-vd;float r=length(q);float an=vo*1.1/(r+.35)-uTime*.10*step(.01,vo)*spin/(r+.6);float ca=cos(an),sa=sin(an);q=mat2(ca,-sa,sa,ca)*q;q+=vec2(uTime*.02+ct,uTime*.012);
   float n=fbm(q*1.9+fbm(q*1.1+4.)*1.3);float cov=1.-cc;float k=n-cov+.12;float n2=fbm((q+vec2(.10,.13))*1.9+fbm((q+vec2(.10,.13))*1.1+4.)*1.3);float lit=n-n2;
   float a=smoothstep(0.,.012,k);vec3 cl=mix(c2,c1,smoothstep(.10,.112,k));cl=mix(cl,c3,smoothstep(.028,.036,lit)*smoothstep(.30,.0,k));cl=mix(cl,hor,.55*smoothstep(.22,.0,y));c=mix(c,cl,a*smoothstep(-.02,.05,y));
   if(ei>.01){float g=smoothstep(.62,.0,r);g=floor(g*5.)/5.;c+=ey*g*ei*.55;}}
  gl_FragColor=vec4(c,1.);}` }));
sky.renderOrder = -10; sky.frustumCulled = false;
export const skyU = su;
const tmpC = new THREE.Color();
export function setSky(a, b = a, k = 0) {
  const A = SKY[a], B = SKY[b]; for (const n of ['top', 'mid', 'hor', 'c1', 'c2', 'c3', 'ey']) su[n].value.set(A[n]).lerp(tmpC.set(B[n]), k); for (const n of ['st', 'au', 'mo', 'cc', 'vo', 'ei']) su[n].value = lerp(A[n], B[n], k);
  G.uFogC.value.set(A.fog).lerp(tmpC.set(B.fog), k); G.uFogD.value = lerp(A.fd, B.fd, k); G.uST.value.set(A.sh).lerp(tmpC.set(B.sh), k); G.uLC.value.set(A.lc).lerp(tmpC.set(B.lc), k); G.uRimC.value.set(A.rim).lerp(tmpC.set(B.rim), k);
}

// ---------- terrain ----------
export const YARD = V3(0, 0, 64);
const nz = (x, z) => Math.sin(x * .071 + 1.3) * Math.cos(z * .063) * 1.6 + Math.sin(x * .19 + z * .13) * .55 + Math.cos(z * .23 - x * .08) * .4;
export function hgt(x, z) { const r = Math.hypot(x, z), a = smooth(40, 62, r) * smooth(10, 24, Math.hypot(x - YARD.x, z - YARD.z)); return a * (nz(x, z) + 1.4 + smooth(90, 240, r) * 14); }
const snowMat = toon(0xe6f0ff, { shade: 0xf0f6ff, bias: .08, frag: 'base*=.965+.07*step(.5,vn(vW.xz*.35));' });
export const iceU = { crack: { value: 0 }, cr: { value: 6 }, cc: { value: C(0x0c3f66) }, glow: { value: 0 }, gc: { value: C(0xff4dff) }, dk: { value: 0 } };
const iceMat = toon(0x7fd8cf, { flat: false, bias: .05, shade: 0xe6f6ff, uniforms: { ck: iceU.crack, cr: iceU.cr, ccol: iceU.cc, cgl: iceU.glow, cgc: iceU.gc, dk: iceU.dk }, ufrag: `uniform float ck,cr,cgl,dk;uniform vec3 ccol,cgc;
 vec2 hh(vec2 p){return vec2(h2(p),h2(p+17.3));}float vor(vec2 x){vec2 n=floor(x),f=fract(x);vec2 mr;float md=8.;vec2 mg;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 o=hh(n+g);vec2 r=g+o-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}md=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=mg+vec2(i,j);vec2 o=hh(n+g);vec2 r=g+o-f;if(dot(mr-r,mr-r)>1e-5)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return md;}`,
  frag: `vec2 q=vW.xz;float ch=mod(floor(q.x/9.)+floor(q.y/9.),2.);base*=mix(.90,1.04,ch);float sk=(q.x+q.y*.55)*.22;float sn=step(.80,vn(vec2(sk*3.,sk*.3)+floor(sk*3.)*.0))*step(.35,vn(q*.10));base=mix(base,vec3(.86,1.,.98),sn*.45);
  float rr=length(q);if(ck>.0){float v=vor(q/cr);float wd=.030+.035*vn(q*.4);float m=(1.-smoothstep(wd,wd+.012,v))*step(rr,ck);base=mix(base,ccol,m);emi+=cgc*m*cgl;float v2=vor(q/cr*2.7+9.);base=mix(base,ccol*1.6,(1.-smoothstep(.02,.032,v2))*step(rr,ck*.7)*.55);}base*=1.-dk*.6;` });
export const W3 = {};
export function buildWorld() {
  scene.add(sky); const w = W3.root = new THREE.Group(); scene.add(w); const rnd = mulberry(7);
  { const g = new THREE.PlaneGeometry(900, 900, 150, 150); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const k = .30 + .70 * Math.min(1, Math.hypot(x, z) / 450); x *= k; z *= k; x += (rnd() - .5) * 2; z += (rnd() - .5) * 2; p.setXYZ(i, x, hgt(x, z) - .02, z); } W3.ground = mk(g, snowMat, { ink: 0, cast: false, to: w }); W3.ground.frustumCulled = false; }
  { const g = new THREE.CircleGeometry(41, 56); g.rotateX(-Math.PI / 2); W3.ice = mk(g, iceMat, { ink: 0, cast: false, to: w, p: [0, .035, 0] }); const rim = new THREE.Group(); w.add(rim); W3.rim = rim; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 + rnd() * .1, r = 41 + rnd() * 2; mk(geo.rock(1, .2, i), snowMat, { to: rim, p: [Math.cos(a) * r, .1, Math.sin(a) * r], s: [1.6 + rnd() * 1.8, .6 + rnd() * .9, 1.4 + rnd() * 1.5], r: [0, rnd() * 6, 0], ink: 0, cast: false }); } }
  // mountains
  const mtn = (seed, h) => { const g = new THREE.ConeGeometry(1, 1, 9, 5); g.translate(0, .5, 0); const q = mulberry(seed), p = g.attributes.position, ph = q() * 6; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x); const k = 1 + .22 * Math.sin(a * 3 + ph) + .16 * Math.sin(a * 5 + ph * 2 + y * 6); p.setXYZ(i, x * k + Math.sin(y * 5 + ph) * .05, y + (y > .02 && y < .98 ? Math.sin(a * 4 + ph) * .05 : 0), z * k); } return g; };
  const mFrag = 'float sl=vO.y+.13*(vn(vec2(atan(vO.z,vO.x)*5.,vO.y*7.))-.5);base=mix(base,vec3(.93,.96,1.),step(.50,sl));';
  const mm = toon(0x5a6fa8, { frag: mFrag, shade: 0xe8ecff }); W3.mtn = new THREE.Group(); w.add(W3.mtn);
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rnd() * .15, r = 300 + rnd() * 170; if (Math.abs(Math.atan2(Math.sin(a + 1.18), Math.cos(a + 1.18))) < .40) continue; const h = 70 + rnd() * 110; mk(mtn(i + 3, 1), mm, { to: W3.mtn, p: [Math.cos(a) * r, -4, Math.sin(a) * r], s: [h * .85, h, h * .85], r: [0, rnd() * 6, 0], ink: 0, cast: false }); }
  // the mountain that gets sliced
  { const U = W3.cutU = { n: { value: V3(.34, .94, 0).normalize() }, o: { value: 0 }, on: { value: 0 }, g: { value: 0 } }; const g = mtn(77, 1); const mat = s => { const m = toon(0x5a6fa8, { side: THREE.DoubleSide, shade: 0xe8ecff, uniforms: { cn: U.n, co: U.on, cg: U.g }, ufrag: 'uniform vec3 cn;uniform float co,cg;', frag: `float cd=dot(vec3(vO.x,vO.y-.40,vO.z),cn);if(co>.5&&cd*${s}.<0.)discard;${mFrag}if(co>.5&&abs(cd)<.014*cg){base=vec3(1.);emi=vec3(.7,.35,.55)*cg;}if(!gl_FrontFacing){base=vec3(1.,.55,.95);emi=vec3(.55,.25,.55);}` }); return m; }; const G0 = W3.big = new THREE.Group(); G0.position.set(118, -4, -290); G0.scale.set(165, 235, 165); w.add(G0); W3.lo = mk(g, mat(-1), { to: G0, ink: 0, cast: false }); W3.hi = mk(g, mat(1), { to: G0, ink: 0, cast: false }); }
  // pines
  { const t = [], L = (r, h, y) => { const c = new THREE.ConeGeometry(r, h, 7); c.translate(0, y, 0); return c; }; const f1 = weld(merge([L(1.15, 1.5, 1.5), L(.92, 1.35, 2.3), L(.62, 1.25, 3.05)])); const f2 = weld(merge([L(1.02, .62, 1.98), L(.80, .58, 2.72), L(.50, .72, 3.36)])); const tr = weld(new THREE.CylinderGeometry(.17, .22, 1, 6).translate(0, .45, 0));
    const N = 620; const A = W3.pines = [inst(f1, toon(0x1f6f5f, { shade: 0xcfe4ff }), N, { to: w, ink: 2.4 }), inst(f2, toon(0xeef6ff), N, { to: w, ink: 0 }), inst(tr, toon(0x5a3a35), N, { to: w, ink: 0 })]; const m = new THREE.Matrix4(), list = W3.pineList = []; let n = 0;
    while (n < N) { const a = rnd() * 6.283, r = 50 + Math.pow(rnd(), 1.4) * 190, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - YARD.x, z - YARD.z) < 17 || (Math.abs(x) < 7 && z > 38 && z < 70)) continue; const s = 1.3 + rnd() * 2.1; list.push({ x, z, y: hgt(x, z) - .1, s, a: rnd() * 6, r, fall: 0 }); n++; } W3.setPines(); }
  buildYard(w, rnd); buildPole(w);
}
const mP = new THREE.Matrix4(), qP = new THREE.Quaternion(), qY = new THREE.Quaternion();
/** fell trees outward from the centre: k(tree) -> 0..1 */
W3.setPines = (k) => { const A = W3.pines; W3.pineList.forEach((t, i) => { const f = k ? k(t) : 0, sc = W3.hide && W3.hide(t) ? 0 : t.s; qP.setFromAxisAngle(V3(t.z / t.r, 0, -t.x / t.r), f * 1.45); qY.setFromAxisAngle(V3(0, 1, 0), t.a); qP.multiply(qY); mP.compose(V3(t.x, t.y, t.z), qP, V3(sc, sc, sc)); A.forEach(a => a.setMatrixAt(i, mP)); }); A.forEach(a => { a.setN(W3.pineList.length); a.instanceMatrix.needsUpdate = true; }); };
export const labelTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
const texToon = (tex, o = {}) => toon(0xffffff, { ...o, uniforms: { tx: { value: tex } }, ufrag: 'uniform sampler2D tx;', frag: 'base*=texture2D(tx,vU).rgb;' });

export function makeGift(to, s = 1) {
  const g = new THREE.Group(); to.add(g); g.scale.setScalar(s); const y = toon(0xffcb3a, { shade: 0xffd8c8 }), r = toon(0xe0303a, { shade: 0xffc0d8 });
  g.box = new THREE.Group(); g.add(g.box); mk(cbox(1, .8, 1, .03), y, { to: g.box, p: [0, .4, 0], ink: 4 }); mk(cbox(.2, .82, 1.02, .01), r, { to: g.box, p: [0, .4, 0], ink: 0 }); mk(cbox(1.02, .82, .2, .01), r, { to: g.box, p: [0, .4, 0], ink: 0 });
  g.lid = new THREE.Group(); g.lid.position.y = .8; g.add(g.lid); mk(cbox(1.1, .2, 1.1, .03), y, { to: g.lid, p: [0, .05, 0], ink: 4 }); mk(cbox(.22, .22, 1.12, .01), r, { to: g.lid, p: [0, .05, 0], ink: 0 }); mk(cbox(1.12, .22, .22, .01), r, { to: g.lid, p: [0, .05, 0], ink: 0 });
  for (const q of [-1, 1]) mk(geo.tor(.17, .07, 5, 9), r, { to: g.lid, p: [q * .19, .27, 0], r: [0, .3 * q, q * .5], s: [1.2, .85, 1], ink: 3 }); mk(geo.ico(0), r, { to: g.lid, p: [0, .2, 0], s: .11, ink: 3 });
  const tag = labelTex(512, 256, (c, w, h) => { c.fillStyle = '#fff8e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8303a'; c.font = '700 60px Bangers'; c.textAlign = 'center'; c.fillText('TO:', 256, 82); c.font = '700 130px Bangers'; c.fillText('DINO', 256, 205); }); tag.needsUpdate = true;
  g.tag = new THREE.Group(); g.tag.position.set(.30, .70, .60); g.add(g.tag); mk(new THREE.BoxGeometry(.56, .28, .02), texToon(tag), { to: g.tag, p: [0, -.10, .02], r: [-.12, 0, -.14], ink: 3 }); return g;
}
export function makeCane(to, len = 4, r = .12, cor = { value: 0 }) {
  const g = new THREE.Group(); to.add(g); const m = toon(0xffffff, { flat: false, uniforms: { ck: cor, ln: { value: len } }, ufrag: 'uniform float ck,ln;', frag: 'float st=step(.5,fract(vU.x*1.+vU.y*ln*1.1));base=mix(mix(vec3(.98,.96,.95),vec3(.96,.88,1.),ck),mix(vec3(.88,.14,.18),vec3(.52,.10,.78),ck),st);' });
  const pts = []; for (let i = 0; i <= 6; i++) pts.push(V3(0, len * .8 * i / 6, 0)); const R = len * .16; for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI * 1.05; pts.push(V3(R - Math.cos(a) * R, len * .8 + Math.sin(a) * R, 0)); }
  const gg = weld(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 9)); mk(gg, m, { to: g, ink: 3.6 }); g.hook = V3(R * 2, len * .8 - .1, 0); g.R = R; return g;
}
function buildPole(w) { const g = W3.pole = new THREE.Group(); w.add(g); g.position.set(0, 0, -30); const c = makeCane(g, 11, .34, { value: 0 }); g.gift = makeGift(g, 1.7); g.hookP = c.hook; g.str = new Limb(toon(0xe0303a, { flat: false }), g, 5, 4, 2.4); g.sw = 0; g.swv = 0; g.visible = false; }
W3.poleStep = (dt, wind = 0) => { const g = W3.pole; g.swv += (-g.sw * 9 - g.swv * .5 + wind) * dt; g.sw += g.swv * dt; const L = 2.2, a = g.sw, h = g.hookP, x = h.x + Math.sin(a) * L, y = h.y - Math.cos(a) * L; g.gift.position.set(x, y - 1.6, 0); g.gift.rotation.set(0, G.uTime.value * .4, a); g.str.set(h, h.clone().lerp(V3(x, y, 0), .5), V3(x, y + .1, 0), () => .05); };

function buildYard(w, rnd) {
  const y = W3.yard = new THREE.Group(); y.position.copy(YARD); w.add(y); const T = (c, o) => toon(c, o);
  // cottage
  const h = new THREE.Group(); h.position.set(7.2, 0, 2.5); h.rotation.y = -.62; y.add(h); const wood = T(0x9a5a3c, { shade: 0xffd8e0, frag: 'base*=.90+.14*step(.18,fract(vO.y*2.4));' }), snow = T(0xf2f8ff), win = T(0xffd76a, { em: .75, nofog: 1 }), dk = T(0x5a3228);
  mk(geo.box(5.6, 3, 4.4), wood, { to: h, p: [0, 1.5, 0], ink: 4 }); const pr = new THREE.Shape(); pr.moveTo(-3.4, 0); pr.lineTo(3.4, 0); pr.lineTo(0, 2.7); const rf = new THREE.ExtrudeGeometry(pr, { depth: 5.4, bevelEnabled: false }); mk(rf, snow, { to: h, p: [0, 2.95, -2.7], ink: 4.4 }); mk(rf, wood, { to: h, p: [0, 2.9, -2.62], s: [.84, .84, .985], ink: 0 }); mk(geo.box(.8, 2.2, .8), T(0x8a4048), { to: h, p: [1.7, 4.8, -.9], ink: 4 }); mk(geo.box(1, .3, 1), snow, { to: h, p: [1.7, 5.95, -.9], ink: 3 });
  mk(geo.box(1.15, 1.95, .16), dk, { to: h, p: [0, .98, 2.24], ink: 3 }); mk(geo.tor(.32, .10, 5, 10), T(0x2f9a56), { to: h, p: [0, 1.45, 2.36], ink: 2.4 }); for (const s of [-1, 1]) { mk(geo.box(1.0, 1.0, .12), win, { to: h, p: [s * 1.75, 1.6, 2.22], ink: 3.4 }); mk(geo.box(1.0, .08, .16), dk, { to: h, p: [s * 1.75, 1.6, 2.26], ink: 0 }); mk(geo.box(.08, 1.0, .16), dk, { to: h, p: [s * 1.75, 1.6, 2.26], ink: 0 }); mk(geo.box(1.25, .16, .3), snow, { to: h, p: [s * 1.75, 1.05, 2.3], ink: 2.4 }); }
  // tree
  const t = W3.tree = new THREE.Group(); t.position.set(-4.6, 0, 1.2); y.add(t); mk(geo.cyl(.26, .34, 1.2, 7), T(0x6a4236), { to: t, p: [0, .5, 0], ink: 3 });[[2.1, 2.3, 1.9], [1.65, 2.0, 3.2], [1.15, 1.8, 4.4], [.7, 1.4, 5.4]].forEach(([r, hh, yy], i) => { mk(geo.cone(r, hh, 9), T(0x24805c, { shade: 0xcfe4ff }), { to: t, p: [0, yy, 0], r: [0, i * .4, 0], ink: 4 }); });
  W3.bulbs = []; const cs = [0xff5a5a, 0xffd84a, 0x5ad0ff, 0xff8af0, 0x8aff7a]; for (let i = 0; i < 46; i++) { const u = i / 46, a = u * 24, r = 2.02 * (1 - u) + .30, m = fxmat('c=vec4(bc*bi,1.);', { opaque: 1, ufrag: 'uniform vec3 bc;uniform float bi;', uniforms: { bc: { value: C(cs[i % 5]) }, bi: { value: 1 } } }); W3.bulbs.push(mk(geo.ico(1), m, { to: t, p: [Math.cos(a) * r, 1.05 + u * 4.7, Math.sin(a) * r], s: .105, ink: 2, cast: false })); }
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? .24 : .55; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } W3.star = mk(new THREE.ExtrudeGeometry(st, { depth: .16, bevelEnabled: false }), T(0xffe25a, { em: .55, nofog: 1 }), { to: t, p: [0, 6.35, -.08], ink: 3.4 });
  // stump + shake
  const s = W3.stump = new THREE.Group(); s.position.set(1.0, 0, 1.4); y.add(s); mk(geo.cyl(.62, .74, .95, 10), T(0x7a4c3a), { to: s, p: [0, .47, 0], ink: 4 }); mk(geo.cyl(.60, .60, .06, 10), T(0xdcae7c), { to: s, p: [0, .96, 0], ink: 0 }); mk(geo.rock(1, .1, 2), snow, { to: s, p: [0, .02, 0], s: [1.05, .16, 1.05], ink: 0 });
  const nt = labelTex(512, 340, (c, W, H) => { c.fillStyle = '#fff8e6'; c.fillRect(0, 0, W, H); c.fillStyle = '#6a2fa0'; c.textAlign = 'center'; c.font = '700 84px Bangers'; c.fillText('FOR SANTA', 256, 130); c.font = '700 54px Bangers'; c.fillText('(totally not evil)', 256, 236); }); W3.note = mk(new THREE.BoxGeometry(.62, .42, .025), texToon(nt), { to: s, p: [-.24, .72, .72], r: [-.14, -.1, .05], ink: 3 });
  W3.shake = makeShake(s); W3.shake.position.set(.05, .99, 0);
  for (let i = 0; i < 16; i++) { const a = -2.5 + i * .33; if (i > 5 && i < 10) continue; const x = Math.cos(a) * 13, z = Math.sin(a) * 13; mk(cbox(.22, 1.3, .18, .04), T(0xc98a5e), { to: y, p: [x, .55, z], ink: 3 }); }
  W3.moundG = new THREE.Group(); y.add(W3.moundG); for (let i = 0; i < 12; i++) { const a = rnd() * 6.283, r = 9 + rnd() * 6; mk(geo.rock(1, .16, i + 40), snowMat, { to: W3.moundG, p: [Math.cos(a) * r, .0, Math.sin(a) * r], s: [1.2 + rnd() * 1.4, .4 + rnd() * .4, 1 + rnd()], ink: 0 }); }
}
export function makeShake(to) {
  const g = new THREE.Group(); to.add(g); g.liq = { value: 1 }; mk(geo.cyl(.25, .18, .66, 14), toon(0xa86ae0, { flat: false, shade: 0xffd8ff, em: .12, uniforms: { lq: g.liq }, ufrag: 'uniform float lq;', frag: 'float yy=vO.y+.5;base=mix(vec3(.95,.92,1.),base,step(yy,lq*.93));base=mix(base,vec3(.72,.42,.95),step(.55,vn(vec2(vU.x*9.,yy*4.-uTime*.6)))*step(yy,lq*.93));' }), { to: g, p: [0, .33, 0], ink: 4 });
  mk(geo.cyl(.275, .275, .06, 14), toon(0xffffff, { flat: false }), { to: g, p: [0, .68, 0], ink: 3 }); mk(new THREE.SphereGeometry(.24, 12, 6, 0, 6.283, 0, 1.57), toon(0xd9b6ff, { flat: false, em: .1 }), { to: g, p: [0, .70, 0], s: [1, .8, 1], ink: 3 }); mk(geo.cyl(.035, .035, .62, 8), toon(0xff5ac8, { flat: false, frag: 'base=mix(base,vec3(1.),step(.5,fract(vO.y*5.)));' }), { to: g, p: [.06, 1.02, 0], r: [0, 0, -.16], ink: 3 }); return g;
}

// ---------- sleigh ----------
export function makeSleigh() {
  const g = new THREE.Group(); scene.add(g); const red = toon(0xc8232c, { shade: 0xffb4d0 }), gold = toon(0xf5c542), br = toon(0x9a6240, { shade: 0xffd8e0 }), dk = toon(0x4a2c28); const sl = g.sl = new THREE.Group(); g.add(sl);
  const sh = new THREE.Shape(); sh.moveTo(-1.8, .5); sh.lineTo(1.3, .5); sh.quadraticCurveTo(2.2, .6, 2.3, 1.7); sh.lineTo(1.7, 1.2); sh.lineTo(.3, 1.1); sh.lineTo(-.9, 1.3); sh.lineTo(-2.1, 2.3); const eg = new THREE.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: false }); mk(eg, red, { to: sl, p: [0, 0, -.95], ink: 4 }); for (const s of [-1, 1]) { mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-2.4, .05, 0), V3(1.6, .05, 0), V3(2.7, .4, 0), V3(2.8, 1.1, 0), V3(2.4, 1.2, 0)]), 20, .08, 6), gold, { to: sl, p: [0, 0, s * .8], ink: 3 }); mk(geo.box(.1, .5, .1), gold, { to: sl, p: [-1.2, .28, s * .8], ink: 0 }); mk(geo.box(.1, .5, .1), gold, { to: sl, p: [1, .28, s * .8], ink: 0 }); }
  mk(geo.rock(1, .12, 5), toon(0x8a5a3a), { to: sl, p: [-1.2, 1.9, 0], s: [1.05, 1.2, .95], ink: 4 }); g.deer = []; for (let r = 0; r < 3; r++) for (const s of [-1, 1]) { const d = new THREE.Group(); d.position.set(5 + r * 3.0, .5, s * .8); g.add(d); mk(cbox(1.5, .62, .55, .12), br, { to: d, p: [0, 1.05, 0], ink: 3.4 }); mk(cbox(.34, .85, .34, .08), br, { to: d, p: [.75, 1.55, 0], r: [0, 0, -.45], ink: 3 }); mk(cbox(.62, .34, .34, .08), br, { to: d, p: [1.12, 1.98, 0], ink: 3 }); if (r === 2 && s === 1) mk(geo.ico(1), toon(0xff3030, { em: .9 }), { to: d, p: [1.46, 2.0, 0], s: .12, ink: 2 }); for (const q of [-1, 1]) { mk(geo.cyl(.03, .04, .6, 5), dk, { to: d, p: [.95, 2.40, q * .18], r: [q * .4, 0, .3], ink: 2 }); mk(geo.cyl(.025, .03, .3, 5), dk, { to: d, p: [1.02, 2.46, q * .30], r: [q * .9, 0, -.6], ink: 2 }); } d.legs = [[.55, .16], [.55, -.16], [-.55, .16], [-.55, -.16]].map(([x, z]) => { const L = new THREE.Group(); L.position.set(x, .85, z); d.add(L); mk(cbox(.14, .85, .14, .03), br, { to: L, p: [0, -.4, 0], ink: 2.6 }); return L; }); g.deer.push(d); }
  g.step = t => { g.deer.forEach((d, i) => { const p = t * 11 + i * .9; d.position.y = .5 + Math.sin(p) * .16; d.rotation.z = Math.cos(p) * .08; d.legs.forEach((L, j) => L.rotation.z = Math.sin(p + (j < 2 ? 0 : 2.3)) * .85); }); sl.rotation.z = Math.sin(t * 3) * .03; }; g.visible = false; return g;
}
/** Low-poly cloud sea for the fight above the clouds. */
export function makeClouds() { const m = inst(new THREE.IcosahedronGeometry(1, 2), toon(0xf4f8ff, { flat: false, shade: 0xf0f4ff, bias: .6 }), 900, { to: scene, ink: 0, cast: false }); m.fill = (seed, R0, y, sc = 1) => { const q = mulberry(seed), M = new THREE.Matrix4(); for (let i = 0; i < 900; i++) { const a = q() * 6.283, r = Math.sqrt(q()) * R0, s = (6 + q() * 16) * sc; M.compose(V3(Math.cos(a) * r, y - s * .35 + q() * 3, Math.sin(a) * r), new THREE.Quaternion(), V3(s * (1 + q() * .7), s * .62, s * (1 + q() * .7))); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; m.setN(900); }; m.visible = false; return m; }
/** The planet as seen from orbit. */
export function makePlanet() { const g = new THREE.Group(); scene.add(g); const u = g.u = { w: { value: 0 }, w2: { value: 0 } }; const m = toon(0x2f7fd0, { flat: false, nofog: 1, uniforms: u, ufrag: 'uniform float w,w2;', frag: `vec3 q=normalize(vO);float n=fb3(q*2.6+4.);base=mix(vec3(.16,.42,.80),vec3(.28,.62,.45),step(.54,n));base=mix(base,vec3(.93,.96,1.),step(.62-.45*smoothstep(.35,.95,q.y),fb3(q*4.+1.)));float cl=fb3(q*5.5+vec3(uTime*.02));base=mix(base,vec3(1.),step(.63,cl)*.9);float a=acos(clamp(q.y,-1.,1.));float d=abs(a-w);if(w>0.){emi+=vec3(1.2,1.0,.6)*step(d,.034)+vec3(1.,.4,.9)*step(d,.075)*.7;base=mix(base,vec3(.95,.45,.8),step(a,w)*.22);}d=abs(a-w2);if(w2>0.)emi+=vec3(.5,1.2,.7)*step(d,.014);` }); mk(new THREE.SphereGeometry(1, 72, 48), m, { to: g, ink: 0, cast: false }); const at = fxmat('float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vW)));c=vec4(.45,.75,1.,floor(smoothstep(.95,.35,f)*4.)/4.*.0+smoothstep(.2,1.,f)*.55);', { side: THREE.BackSide }); mk(new THREE.SphereGeometry(1.035, 48, 32), at, { to: g, ink: 0, cast: false }); g.visible = false; return g; }
