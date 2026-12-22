// Urubu em roda no alto, com a sombra correndo no chao: enfeite puro, sorteado pelo lugar do mapa. Nada aqui le a partida, e
// por isso nao denuncia ninguem; so voa onde o lado local esta vendo. E a primeira coisa a sair quando falta quadro.
import { BufferAttribute, BufferGeometry, ShaderMaterial } from 'three';
import type { Scene } from 'three';
import { GLSL_AMBIENTE } from '../materia/ambiente';
import type { Ambiente } from '../materia/ambiente';
import { Lote } from '../materia/lote';
import { daCelula } from '../mundo/vegetacao';
import type { Vista } from '../visao/camera';
import { retanguloVisto } from '../visao/camera';

/** Lado do quadro de mapa que pode ter um bando em roda, em celulas. */
const QUADRO = 12;
const TETO = 240;

const VERTICE = /* glsl */`
${GLSL_AMBIENTE}
attribute vec4 iRoda; attribute vec2 iJeito;
varying float vSombra; varying float vAsa;
void main() {
  // iRoda: centro x e z, raio e fase. iJeito: altura do voo e se e a sombra
  float volta = uTela * (0.85 / iRoda.z) + iRoda.w; float c = cos(volta); float s = sin(volta);
  float bate = sin(uTela * 7.0 + iRoda.w * 9.0) * smoothstep(0.55, 0.9, sin(uTela * 0.45 + iRoda.w * 5.0));
  vec3 p = position * (1.0 + 0.5 * deLonge());
  p.y += abs(position.x) * (0.30 + 0.55 * bate);
  // plana inclinado para dentro da roda
  p.y += position.x * 0.28;
  vec2 onde = iRoda.xy + vec2(c, s) * iRoda.z;
  vec2 q = vec2(-c * p.x - s * p.z, -s * p.x + c * p.z);
  float chao = alturaDoChao(onde);
  vMundo = iJeito.y > 0.5 ? vec3(onde.x + q.x, chao + 0.04, onde.y + q.y - iJeito.x * 0.45) : vec3(onde.x + q.x, chao + iJeito.x + p.y, onde.y + q.y);
  vSombra = iJeito.y; vAsa = abs(position.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(vMundo, 1.0);
}`;
const FRAGMENTO = /* glsl */`
${GLSL_AMBIENTE}
varying float vSombra; varying float vAsa;
void main() {
  float visto = smoothstep(0.55, 0.9, texture2D(uNevoa, vMundo.xz / uMapa).r);
  // a ponta da asa e clara: e o que faz dele um urubu e nao um risco
  vec3 cor = mix(vec3(0.020, 0.018, 0.018), vec3(0.22, 0.20, 0.18), smoothstep(0.24, 0.40, vAsa));
  gl_FragColor = vSombra > 0.5 ? vec4(0.03, 0.02, 0.015, 0.26 * visto) : vec4(cor, visto);
  if (gl_FragColor.a < 0.01) discard;
  #include <colorspace_fragment>
}`;

/** Corpo, rabo e duas asas de dois lances, com a cabeca para -z. */
function malhaDoUrubu(): BufferGeometry {
  const p = [
    -0.035, 0, 0.12, 0.035, 0, 0.12, 0, 0.01, -0.20, -0.055, 0, 0.24, 0.055, 0, 0.24, 0, 0, 0.08,
    0.02, 0, -0.10, 0.02, 0, 0.09, 0.26, 0, -0.07, 0.24, 0, 0.09, 0.47, 0, 0.05,
    -0.02, 0, -0.10, -0.02, 0, 0.09, -0.26, 0, -0.07, -0.24, 0, 0.09, -0.47, 0, 0.05,
  ];
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setIndex([0, 1, 2, 3, 4, 5, 6, 8, 7, 8, 9, 7, 8, 10, 9, 11, 12, 13, 13, 12, 14, 13, 14, 15]);
  return g;
}

export interface Passaros { enquadrar(v: Vista): void; ligar(sim: boolean): void; readonly quantos: number; descartar(): void }

export function criarPassaros(cena: Scene, a: Ambiente): Passaros {
  const material = new ShaderMaterial({ uniforms: { ...a }, vertexShader: VERTICE, fragmentShader: FRAGMENTO, transparent: true, depthWrite: false, side: 2 });
  const malha = malhaDoUrubu();
  const lote = new Lote(cena, malha, material, null, { iRoda: 4, iJeito: 2 }, TETO);
  lote.malha.renderOrder = 6;
  let ultima = '';
  let ligados = true;
  return {
    ligar(sim) { if (sim === ligados) return; ligados = sim; ultima = ''; if (!sim) { lote.limpar(); lote.enviar(); } },
    enquadrar(v) {
      if (!ligados) return;
      const r = retanguloVisto(v);
      const x0 = Math.floor((r.x0 - 4) / QUADRO); const x1 = Math.floor((r.x1 + 4) / QUADRO);
      const z0 = Math.floor((r.z0 - 4) / QUADRO); const z1 = Math.floor((r.z1 + 8) / QUADRO);
      const chave = `${x0},${z0},${x1},${z1}`;
      if (chave === ultima) return;
      ultima = chave;
      lote.limpar();
      for (let qz = z0; qz <= z1; qz += 1) for (let qx = x0; qx <= x1; qx += 1) {
        if (daCelula(qx, qz, 200) > 0.42) continue;
        const quantos = 1 + Math.floor(daCelula(qx, qz, 201) * 3);
        for (let k = 0; k < quantos; k += 1) for (const sombra of [1, 0]) {
          const i = lote.proximo();
          if (i < 0) break;
          const roda = lote.dados['iRoda']!; const jeito = lote.dados['iJeito']!;
          roda[i * 4] = (qx + daCelula(qx, qz, 202)) * QUADRO; roda[i * 4 + 1] = (qz + daCelula(qx, qz, 203)) * QUADRO;
          roda[i * 4 + 2] = 1.6 + k * 0.7 + daCelula(qx, qz, 204 + k); roda[i * 4 + 3] = daCelula(qx, qz, 210 + k) * 6.283;
          jeito[i * 2] = 3.2 + k * 0.5; jeito[i * 2 + 1] = sombra;
        }
      }
      lote.enviar();
    },
    get quantos() { return lote.quantos / 2; },
    descartar() { lote.descartar(); malha.dispose(); material.dispose(); },
  };
}
