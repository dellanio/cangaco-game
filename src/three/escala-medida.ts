/** WP-009 — caminho de escala do runtime, extraido para um modulo so.
 *
 * Este modulo e a UNICA fonte da transformacao usada na medicao e na cena de
 * evidencia: ele reproduz `src/three/game.ts:111`, `game.ts:114` e `game.ts:153`.
 * Se o runtime mudar, e aqui que a medicao precisa mudar junto.
 *
 * MEDICAO DA MALHA DEFORMADA (REVISOR-01/05, 28/10/2026): no three 0.180,
 * `Box3.expandByObject` REUSA `object.boundingBox` quando ele ja existe, e o
 * motor NUNCA invalida esse cache. O instrumento do WP-009 media a caixa em
 * cache — a que a normalizacao mediu — em vez da malha POSADA: no commit do
 * gate (`ae19cd3`) reportava 0,8500 u enquanto a malha renderizava 84,5939 u
 * (99,52x de ponto cego). Aqui toda caixa e remedida sobre os vertices
 * DEFORMADOS: o cache do `SkinnedMesh` e invalidado antes de cada remedida.
 */
import * as T from 'three';
import { normalizarModelo } from './modelo';
import { prepareM4Unit, m4Clip } from './assets/m4';
import { RECOVERED_UNIT_FILES, RECOVERED_UNIT_CLIPS } from './assets/catalog';
import { iniciarPoseParada } from './apresentacao';

export type CaminhoEscala =
  | 'unidade-normalizada'
  | 'unidade-pivote'
  | 'unidade-proxy'
  | 'arvore'
  | 'predio-normalizado'
  | 'predio-proxy';

export interface MedidaEscala {
  tipo: string;
  caminho: CaminhoEscala;
  arquivo: string | null;
  /** Caixa ANTES da pose (estado de bind), remedida SEM cache: a base da normalizacao. */
  alturaCaixaU: number;
  larguraCaixaU: number;
  profundidadeCaixaU: number;
  minYCaixa: number;
  maxYCaixa: number;
  /** Caixa DEPOIS da pose de parada: a MALHA DEFORMADA que o renderizador desenha. */
  alturaPoseU: number;
  larguraPoseU: number;
  profundidadePoseU: number;
  minYPose: number;
  maxYPose: number;
  temEsqueleto: boolean;
  clipIdle: string | null;
  /** Havia animacao aplicada? Sem esqueleto e sem clip nao existe deformacao possivel. */
  poseAplicada: boolean;
  /** O que o instrumento ANTIGO (caixa em cache) reportaria — mede o ponto cego. */
  leituraComCacheU: number;
  /** Diferenca absoluta entre a caixa de bind e a caixa posada (0 = sem deformacao). */
  diferencaCaixaPoseU: number;
}

/** `game.ts:59` — a caixa do proxy. */
export const GEOMETRIA_PROXY = new T.BoxGeometry(1, 1, 1);

/** `game.ts:114` + `game.ts:111` — o proxy, sem asset 3D. */
export function criarProxy(caminho: 'unidade-proxy' | 'predio-proxy', larguraFootprint: number, profundidadeFootprint: number): T.Object3D {
  const objeto = new T.Group();
  const malha = new T.Mesh(GEOMETRIA_PROXY);
  malha.scale.set(caminho === 'unidade-proxy' ? 0.35 : 1, caminho === 'unidade-proxy' ? 0.75 : 1, caminho === 'unidade-proxy' ? 0.35 : 1);
  malha.position.y = malha.scale.y / 2;
  objeto.add(malha);
  // `game.ts:153` — predio sem asset e escalado no footprint; unidade mantem escala 1.
  if (caminho === 'predio-proxy') objeto.scale.set(larguraFootprint, 1, profundidadeFootprint);
  return objeto;
}

/** `game.ts:111` — a unica linha que escolhe o caminho de escala. */
export function aplicarCaminhoDeEscala(origem: T.Object3D, caminho: CaminhoEscala): T.Object3D {
  if (caminho === 'unidade-normalizada') return normalizarModelo(origem, 0.85, true);
  if (caminho === 'arvore') return normalizarModelo(origem, 1.8, true);
  if (caminho === 'predio-normalizado') {
    // `game.ts:111` (predio) + `game.ts:153` (predio completo: escala 1).
    const objeto = normalizarModelo(origem, 2.6, false);
    objeto.scale.setScalar(1);
    return objeto;
  }
  // `game.ts:111` — carpenter, militia, farmer, baker e bowman: so pivote, sem normalizacao.
  return prepareM4Unit(origem);
}

/** `game.ts:112-113` — walk em t=0 e, se houver, idle em t=0 por cima. */
export function aplicarPoseParada(objeto: T.Object3D, tipo: string, clips: readonly T.AnimationClip[]): string | null {
  const primeiro = clips[0];
  if (!primeiro) return null;
  const mixer = new T.AnimationMixer(objeto);
  const clipFor = (role: 'idle' | 'walk'): T.AnimationClip | undefined => {
    if (RECOVERED_UNIT_FILES[tipo]) {
      const nome = RECOVERED_UNIT_CLIPS[role];
      return nome ? clips.find(c => c.name === nome) : undefined;
    }
    return m4Clip(tipo, clips, role);
  };
  const walk = clipFor('walk') ?? primeiro;
  const acao = mixer.clipAction(walk);
  iniciarPoseParada(mixer, acao);
  const idle = clipFor('idle');
  if (!idle) return null;
  const acaoIdle = mixer.clipAction(idle);
  acao.stop();
  iniciarPoseParada(mixer, acaoIdle);
  return idle.name;
}

export function temEsqueleto(objeto: T.Object3D): boolean {
  let encontrado = false;
  objeto.traverse(o => { if (o instanceof T.SkinnedMesh) encontrado = true; });
  return encontrado;
}

export function atualizarEsqueletos(objeto: T.Object3D): void {
  objeto.traverse(o => { if (o instanceof T.SkinnedMesh) o.skeleton.update(); });
}

export interface Dimensoes { altura: number; largura: number; profundidade: number; minY: number; maxY: number }

export function dimensoes(caixa: T.Box3): Dimensoes {
  const tamanho = caixa.getSize(new T.Vector3());
  return { altura: tamanho.y, largura: tamanho.x, profundidade: tamanho.z, minY: caixa.min.y, maxY: caixa.max.y };
}

/**
 * Invalida o cache de `boundingBox` das malhas com esqueleto e remede sobre os
 * vertices DEFORMADOS — o que o renderizador desenha.
 *
 * O three 0.180 nunca faz isto por conta propria: `Box3.expandByObject` reusa
 * `object.boundingBox` quando ele ja existe, e `SkinnedMesh.computeBoundingBox()`
 * so roda se o cache for `null`. Sem esta invalidacao, a "caixa depois da pose"
 * e a "caixa antes da pose" sao bit a bit iguais (assinatura de reuso de cache).
 */
export function remedirMalhaDeformada(objeto: T.Object3D): void {
  objeto.updateMatrixWorld(true);
  objeto.traverse(o => {
    if (!(o instanceof T.SkinnedMesh)) return;
    o.skeleton.update();   // a pose vai para os vertices
    // O cache morre. No runtime do three 0.180 `boundingBox` e `null` (o
    // `@types/three` declara `Box3`, mas o motor usa `null` — e
    // `Box3.expandByObject` so recalcula quando o valor e `null`).
    (o as { boundingBox: T.Box3 | null }).boundingBox = null;
    o.computeBoundingBox();// a caixa e calculada sobre os vertices DEFORMADOS
  });
  objeto.updateMatrixWorld(true);
}

/**
 * Mede o objeto nas duas caixas: antes da pose (estado de bind, a base da
 * normalizacao) e depois da pose (a MALHA DEFORMADA, o que o jogador ve).
 *
 * As duas caixas sao sempre remedidas sem reuso de cache. A leitura com cache
 * — o que o instrumento anterior reportava — fica registrada em
 * `leituraComCacheU` para que o ponto cego seja medido, nao estimado.
 */
export function medirObjeto(objeto: T.Object3D, tipo: string, caminho: CaminhoEscala, arquivo: string | null, clips: readonly T.AnimationClip[]): MedidaEscala {
  objeto.updateMatrixWorld(true);
  // O QUE O INSTRUMENTO ANTERIOR LIA: a caixa em cache. Medido ANTES de invalidar
  // o cache, para que o ponto cego do instrumento fique no proprio JSON.
  const dCache = dimensoes(new T.Box3().setFromObject(objeto));
  // Caixa ANTES da pose (estado de bind), sem reuso de cache.
  remedirMalhaDeformada(objeto);
  const dCaixa = dimensoes(new T.Box3().setFromObject(objeto));
  const clipIdle = aplicarPoseParada(objeto, tipo, clips);
  objeto.updateMatrixWorld(true);
  atualizarEsqueletos(objeto);
  objeto.updateMatrixWorld(true);
  // Caixa DEPOIS da pose: a MALHA DEFORMADA.
  remedirMalhaDeformada(objeto);
  const dPose = dimensoes(new T.Box3().setFromObject(objeto));
  return {
    tipo,
    caminho,
    arquivo,
    alturaCaixaU: dCaixa.altura,
    larguraCaixaU: dCaixa.largura,
    profundidadeCaixaU: dCaixa.profundidade,
    minYCaixa: dCaixa.minY,
    maxYCaixa: dCaixa.maxY,
    alturaPoseU: dPose.altura,
    larguraPoseU: dPose.largura,
    profundidadePoseU: dPose.profundidade,
    minYPose: dPose.minY,
    maxYPose: dPose.maxY,
    temEsqueleto: temEsqueleto(objeto),
    clipIdle,
    poseAplicada: temEsqueleto(objeto) && clips.length > 0,
    leituraComCacheU: dCache.altura,
    diferencaCaixaPoseU: Math.abs(dPose.altura - dCaixa.altura),
  };
}
