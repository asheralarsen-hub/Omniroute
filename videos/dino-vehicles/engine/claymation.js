// Plasticine look: every clay surface gets soft lumps and fingerprints, and trembles a little from pose to pose, like a model moved by hand.
// Use: const C = claymation(S); ... return C.film(K.film(look, base, shots)). Poses are held for 1/fps of a second; captions stay smooth.
export default (S, { fps = 10, lump = .05, print = .016, boil = .014 } = {}) => {
  const U = { value: 0 }, seen = new Set(), noise = `
  float cH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float cN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(cH(i), cH(i + vec3(1,0,0)), f.x), mix(cH(i + vec3(0,1,0)), cH(i + vec3(1,1,0)), f.x), f.y), mix(mix(cH(i + vec3(0,0,1)), cH(i + vec3(1,0,1)), f.x), mix(cH(i + vec3(0,1,1)), cH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
  const knead = () => S.scene.traverse(q => { for (const m of [].concat(q.material || [])) { if (!m.isMeshLambertMaterial || seen.has(m) || Object.hasOwn(m, 'onBeforeCompile')) continue; seen.add(m); if (!q.isInstancedMesh) m.flatShading = false;
    m.onBeforeCompile = sh => { sh.uniforms.uPose = U;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uPose; varying vec3 vClay;' + noise).replace('#include <begin_vertex>', `#include <begin_vertex>
  float cS = length(modelMatrix[0].xyz); vClay = position * cS; transformed += normal * (cN(vClay * 2.1 + uPose * 3.7) - .5) * ${(boil * 2).toFixed(4)} / max(cS, .05);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPose; varying vec3 vClay;' + noise).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 q = vClay + vec3(uPose * .13, uPose * .07, 0.); float ring = sin(length(fract(vClay * 1.15 + .31) - .5) * 52.) * smoothstep(.46, .2, length(fract(vClay * 1.15 + .31) - .5)) * step(.55, cH(floor(vClay * 1.15 + .31)));
    float h = cN(q * 3.3) * ${lump.toFixed(4)} + cN(q * 9.) * ${(lump * .28).toFixed(4)} + ring * ${(print * .35).toFixed(4)};
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(det) * normal - g); }`); };
    m.customProgramCacheKey = () => 'clay' + (q.isInstancedMesh ? 1 : 0); m.needsUpdate = true; } });
  const film = f => { knead(); return { ...f, shots: f.shots.map(([t0, g]) => [t0, (t, c, s) => { const n = Math.floor(t * fps + 1e-4), q = Math.max(t0, n / fps); U.value = (n * 7) % 31; return g(q, c, s); }]) }; };
  return { film };
};
