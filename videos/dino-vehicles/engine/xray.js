// X-ray look: see-through materials, and a cutting plane that turns a solid model into its x-ray copy.
import * as THREE from 'three';
// solids are cut by SCAN, x-ray copies by its opposite, so a moving plane "develops" the picture
export const SCAN = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e4), SCANI = SCAN.clone().negate(), scanU = { value: 0 };
export const setScan = (n, d) => { SCAN.normal.set(...n); SCAN.constant = d; SCANI.copy(SCAN).negate(); };
export const noScan = xray => setScan([1, 0, 0], xray ? -1e4 : 1e4);
const xc = new Map();
export const xmat = (color, { base = .05, rim = .9, pow = 2.2, clip = true, solid = 0 } = {}) => {
  const k = [color, base, rim, pow, clip, solid].join(); if (xc.has(k)) return xc.get(k);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending, clipping: true, clippingPlanes: clip ? [SCANI] : [],
    uniforms: { c: { value: new THREE.Color(color) }, b: { value: base }, r: { value: rim }, p: { value: pow }, k: { value: 1 }, sd: { value: solid } },
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vN, vV; void main() { vec4 p4 = vec4(position, 1.); vec3 nn = normal;
      #ifdef USE_INSTANCING
        p4 = instanceMatrix * p4; nn = mat3(instanceMatrix) * nn;
      #endif
      vec4 mvPosition = modelViewMatrix * p4; vN = normalize(normalMatrix * nn); vV = normalize(-mvPosition.xyz);
      #include <clipping_planes_vertex>
      gl_Position = projectionMatrix * mvPosition; }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform vec3 c; uniform float b, r, p, k, sd; varying vec3 vN, vV; void main() {
      #include <clipping_planes_fragment>
      float d = abs(dot(normalize(vN), normalize(vV))), f = pow(1. - d, p);
      gl_FragColor = sd > 0. ? vec4(mix(c * (.38 + .5 * d), c * 1.15 + .12, f), clamp(b + r * f, 0., 1.) * k * sd) : vec4(c * (b + r * f) * k, 1.);
      #include <colorspace_fragment>
      }` });
  xc.set(k, m); return m;
};
// swap every material under o for an x-ray one
export const xrayed = (o, color, opt) => { o.traverse(q => { if (q.isMesh) { q.material = xmat(color, opt); q.castShadow = q.receiveShadow = false; } }); return o; };
export const clipSolid = o => { o.traverse(q => { if (q.isMesh) { q.material = q.material.clone(); q.material.clippingPlanes = [SCAN]; q.material.clipShadows = false; q.material.side = THREE.DoubleSide; } }); return o; };
