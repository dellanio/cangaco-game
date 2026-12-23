// Monta o mundo do sertao novo sem navegador: os mesmos arquivos que o jogo le, do disco, e um lapis que nao pinta.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DataArrayTexture, DataTexture, OrthographicCamera, Scene } from 'three';
import type { BufferAttribute, InstancedBufferGeometry, Mesh } from 'three';
import manifesto from '../../public/sertao-novo/manifesto.json';
import { criarFerramenta } from '../../src/input/ferramenta';
import type { GameState } from '../../src/sim/state';
import type { Acervo } from '../../src/three/sertao/acervo';
import { juntarPoses, lerPoses } from '../../src/three/sertao/gente/poses';
import { lerGlb } from '../../src/three/sertao/materia/glb';
import type { Modelo } from '../../src/three/sertao/materia/glb';
import type { Fileiras } from '../../src/three/sertao/materia/lote-unico';
import { criarMundo } from '../../src/three/sertao/mundo/mundo';
import type { Mundo } from '../../src/three/sertao/mundo/mundo';
import type { Mao, Quadro } from '../../src/three/sertao/nucleo/camada';
import { criarVisaoLocal } from '../../src/three/sertao/ponte/visao-local';
import type { VisaoLocal } from '../../src/three/sertao/ponte/visao-local';

export const bytes = (arquivo: string): Uint8Array => new Uint8Array(readFileSync(`public/sertao-novo/${arquivo}`));
export const recursos = manifesto.recursos;

/** O lapis de mentira: aceita qualquer ordem de desenho e nao pinta nada. A placa so precisa da posicao no papel. */
function papelDeMentira(): unknown {
  const lapis: unknown = new Proxy({}, { get: () => () => undefined, set: () => true });
  return { width: 0, height: 0, getContext: () => lapis };
}

let pronto: Acervo | null = null;
export function acervoDoDisco(): Acervo {
  if (pronto !== null) return pronto;
  const global = globalThis as { document?: unknown };
  global.document ??= { createElement: papelDeMentira };
  const grupo = (nome: string): Map<string, Modelo> => new Map(recursos.filter((r) => r.grupo === nome && r.arquivo.endsWith('.glb'))
    .map((r) => [r.nome, lerGlb(bytes(r.arquivo).buffer as ArrayBuffer, r.id)]));
  const camadas = (): DataArrayTexture => new DataArrayTexture(new Uint8Array(4), 1, 1, 1);
  pronto = {
    texturas: { cor: camadas(), relevo: camadas(), ruido: new DataTexture(new Uint8Array(4), 1, 1), descartar() { /* nada na placa */ } },
    plantas: grupo('plantas'), predios: grupo('predios'), mercadorias: grupo('mercadorias'), gente: grupo('gente'), icones: new Map(),
    poses: juntarPoses(lerPoses(bytes('gente/pe.poses').buffer as ArrayBuffer, 'pe'), lerPoses(bytes('gente/montado.poses').buffer as ArrayBuffer, 'montado')),
    descartar() { /* fica para o proximo teste */ },
  };
  return pronto;
}

export interface Tela { readonly cena: Scene; readonly mundo: Mundo; readonly visao: VisaoLocal; passo(estado: GameState): void; quadro(mao?: Partial<Mao>): void }

/** O mundo de um lado, com a vista no centro dado. */
export function abrirTela(lado: number, x: number, z: number, pxPorCelula = 44): Tela {
  const cena = new Scene();
  const mundo = criarMundo(cena, acervoDoDisco());
  const visao = criarVisaoLocal(lado);
  let antes: GameState | null = null;
  let agoraMs = 0;
  return {
    cena, mundo, visao,
    passo(estado) { visao.sincronizar(estado); mundo.sincronizar(antes, estado, visao); antes = estado; },
    quadro(mao = {}) {
      agoraMs += 100;
      const q: Quadro = {
        agoraMs, deltaMs: 100, deltaDoJogoMs: 100, fracao: 1, camera: new OrthographicCamera(),
        vista: { x, z, pxPorCelula, inclinacao: 52, largura: 1920, altura: 1080 },
        mao: { ferramenta: criarFerramenta(), celula: null, trecho: null, caixa: null, tropa: [], predioAberto: null, destino: null, fileira: null, recibo: null, ...mao },
      };
      mundo.desenhar(q);
    },
  };
}

/** Um resumo de tudo o que iria para a placa: malhas a mostra, os numeros de cada copia e as texturas que o estado pinta.
 *  A ordem em que cada lote nasceu nao conta: so o que ele mostra. */
export function resumoDaTela(t: Tela): Record<string, string> {
  const partes: Record<string, string> = {};
  const malhas: string[] = [];
  const de = (a: ArrayBufferView): string => createHash('sha256').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 12);
  t.cena.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || !m.visible) return;
    const unico = m.userData['copias'] as Fileiras | undefined;
    if (unico !== undefined) {
      unico.dados.forEach((d, i) => { const n = unico.quantas[i]!; if (n > 0) malhas.push(`lote unico, malha ${String(i)} x ${String(n)}: ${de(d.subarray(0, n * unico.passo))}`); });
      return;
    }
    const g = m.geometry as InstancedBufferGeometry;
    const copias = g.isInstancedBufferGeometry ? g.instanceCount : 1;
    const numeros = Object.entries(g.attributes).filter(([, a]) => (a as { isInstancedBufferAttribute?: boolean }).isInstancedBufferAttribute === true)
      .map(([nome, a]) => { const b = a as BufferAttribute; return `${nome}:${de((b.array as Float32Array).subarray(0, Math.min(copias, b.count) * b.itemSize))}`; });
    malhas.push(`${String(g.index?.count ?? 0)} indices x ${String(copias)}: ${numeros.join(' ')}`);
  });
  malhas.sort().forEach((m, i) => { partes[`malha ${String(i)}`] = m; });
  for (const [nome, u] of Object.entries(t.mundo.ambiente)) {
    const textura = (u as { value?: unknown }).value as DataTexture | undefined;
    if (textura?.isTexture && nome !== 'uCor' && nome !== 'uRelevo') partes[`textura ${nome}`] = de(textura.image.data as Uint8Array);
  }
  partes['chao'] = t.mundo.chaoPintado().map((c) => de(c.image.data as Uint8Array)).join(' ');
  return partes;
}
