import * as T from 'three';

/** Granite surface for the quarry ridge and its boulders, after the technique of
 * maxliebscher/threejs-procedural-rocks-cliffs (MIT): world-space triplanar albedo + fine relief,
 * so cliffs never stretch the texture. Uses that project's granite albedo/normal/roughness maps.
 * Vertex/instance colours tint it. */
const TILES_PER_REPEAT = 0.9, BUMP = 1.35;

// Granite PBR maps from maxliebscher/threejs-procedural-rocks-cliffs (MIT, © 2026 Max Liebscher;
// licence beside the files in public/textures/rock/). Loaded once, shared by every granite material.
interface Maps { albedo: T.Texture; normal: T.Texture; rough: T.Texture }
let shared: Maps | null = null, users = 0;
function acquire(): Maps {
  if (!shared) {
    const loader = new T.TextureLoader(), base = `${import.meta.env.BASE_URL}textures/rock/granite-`;
    const load = (name: string, srgb: boolean) => { const t = loader.load(base + name + '.webp');
      t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; return t; };
    shared = { albedo: load('albedo', true), normal: load('normal-opengl', false), rough: load('roughness', false) };
  }
  users++; return shared;
}
function releaseTexture() { if (--users === 0 && shared) { shared.albedo.dispose(); shared.normal.dispose(); shared.rough.dispose(); shared = null; } }

/** MeshStandardMaterial with triplanar granite. dispose() also releases the shared texture. */
export function createGraniteMaterial(params: T.MeshStandardMaterialParameters): T.MeshStandardMaterial {
  const tex = acquire();
  const m = new T.MeshStandardMaterial(params);
  m.onBeforeCompile = shader => {
    shader.uniforms.uGranite = { value: tex.albedo }; shader.uniforms.uGraniteN = { value: tex.normal }; shader.uniforms.uGraniteR = { value: tex.rough };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTpPos;\nvarying vec3 vTpNor;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  vec4 tpW = vec4(transformed, 1.0); vec3 tpN = objectNormal;
  #ifdef USE_INSTANCING
  tpW = instanceMatrix * tpW; tpN = mat3(instanceMatrix) * tpN;
  #endif
  vTpPos = (modelMatrix * tpW).xyz; vTpNor = normalize(mat3(modelMatrix) * tpN);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uGranite;
uniform sampler2D uGraniteN;
uniform sampler2D uGraniteR;
varying vec3 vTpPos;
varying vec3 vTpNor;
vec3 tpW(vec3 n) { vec3 w = pow(abs(n), vec3(4.0)); return w / (w.x + w.y + w.z); }
vec4 tpSample(sampler2D t, vec3 p, vec3 w) {
  p /= ${TILES_PER_REPEAT.toFixed(2)};
  return texture2D(t, p.zy) * w.x + texture2D(t, p.xz) * w.y + texture2D(t, p.xy) * w.z;
}
/** Whiteout-blended triplanar normal map (Golus), world space. */
vec3 tpNormal(vec3 p, vec3 n, vec3 w) {
  p /= ${TILES_PER_REPEAT.toFixed(2)};
  vec3 tx = texture2D(uGraniteN, p.zy).xyz * 2.0 - 1.0, ty = texture2D(uGraniteN, p.xz).xyz * 2.0 - 1.0, tz = texture2D(uGraniteN, p.xy).xyz * 2.0 - 1.0;
  tx.xy *= ${BUMP.toFixed(2)}; ty.xy *= ${BUMP.toFixed(2)}; tz.xy *= ${BUMP.toFixed(2)};
  tx = vec3(tx.xy + n.zy, abs(tx.z) * n.x);
  ty = vec3(ty.xy + n.xz, abs(ty.z) * n.y);
  tz = vec3(tz.xy + n.xy, abs(tz.z) * n.z);
  return normalize(tx.zyx * w.x + ty.xzy * w.y + tz.xyz * w.z);
}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  // Flat (faceted) world normal from derivatives, oriented like the interpolated one.
  vec3 tpN = normalize(cross(dFdx(vTpPos), dFdy(vTpPos))); if (dot(tpN, vTpNor) < 0.0) tpN = -tpN;
  vec3 tpWt = tpW(tpN);
  diffuseColor.rgb *= tpSample(uGranite, vTpPos, tpWt).rgb * 1.7;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  normal = normalize((viewMatrix * vec4(tpNormal(vTpPos, tpN, tpWt), 0.0)).xyz);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = clamp(roughnessFactor * (0.6 + 0.5 * tpSample(uGraniteR, vTpPos, tpWt).g), 0.0, 1.0);`);
  };
  m.customProgramCacheKey = () => 'mig-granite-triplanar';
  const dispose = m.dispose.bind(m);
  m.dispose = () => { dispose(); releaseTexture(); };
  return m;
}
