import * as T from 'three';

/** Fish shoal marker for water tiles: five dark, translucent fish shadows just under the surface,
 * circling slowly. Each tile gets its own phase, direction and pace from its world position (in the
 * shader), so a pond reads as fish moving, not a grid of stickers. Time comes from `shoalTime`. */
export const shoalTime = { value: 0 };

function fishGeometry() {
  // Body: flattened spindle; tail: a small fork. Built along +X, lying flat (XZ plane).
  const body = new T.SphereGeometry(1, 8, 4).scale(0.07, 0.012, 0.022);
  const tail = new T.BufferGeometry();
  tail.setAttribute('position', new T.Float32BufferAttribute([-0.06, 0, 0, -0.11, 0, 0.03, -0.11, 0, -0.03], 3));
  tail.computeVertexNormals();
  return [body.toNonIndexed(), tail];
}

export function createShoal(): T.Group {
  const parts: T.BufferGeometry[] = [];
  const [body, tail] = fishGeometry();
  const fish = [[0.2, 0.0, 1.0], [0.16, 1.3, 0.85], [0.24, 2.5, 1.1], [0.12, 3.9, 0.8], [0.19, 5.0, 0.95]];
  for (const [r, a, s] of fish) {
    for (const g of [body!, tail!]) {
      // Tangent to the circle, so the school swims round its centre.
      parts.push(g.clone().scale(s!, s!, s!).rotateY(-a! - Math.PI / 2).translate(Math.cos(a!) * r!, 0, Math.sin(a!) * r!));
    }
  }
  const pos: number[] = [];
  for (const p of parts) pos.push(...(p.attributes.position!.array as Float32Array));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new T.MeshBasicMaterial({ color: '#0d2a30', transparent: true, opacity: 0.45, depthWrite: false });
  m.onBeforeCompile = shader => {
    shader.uniforms.uShoalTime = shoalTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uShoalTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING
  vec2 sp = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
  #else
  vec2 sp = vec2(0.0);
  #endif
  float h = fract(sin(dot(sp, vec2(12.9898, 78.233))) * 43758.5453);
  float dirSign = h > 0.5 ? 1.0 : -1.0;
  float ang = dirSign * uShoalTime * (0.35 + 0.3 * h) + h * 6.2831;
  // Small wobble: the school breathes in and out and drifts a little.
  float breathe = 1.0 + 0.12 * sin(uShoalTime * 0.8 + h * 20.0);
  transformed.xz *= breathe;
  transformed.xz = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * transformed.xz;
  transformed.xz += 0.08 * vec2(sin(uShoalTime * 0.3 + h * 9.0), cos(uShoalTime * 0.25 + h * 7.0));`);
  };
  m.customProgramCacheKey = () => 'mig-shoal';
  const mesh = new T.Mesh(g, m);
  // Just under the surface: drawn after the water, darkening it like a shadow seen through it.
  mesh.position.y = 0.01; mesh.renderOrder = 5;
  const group = new T.Group(); group.add(mesh);
  return group;
}
