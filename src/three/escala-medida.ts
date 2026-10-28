/** WP-009 — caminho de escala do runtime, extraido para um modulo so.
 *
 * Este modulo e a UNICA fonte da transformacao usada na medicao e na cena de
 * evidencia: ele reproduz `src/three/game.ts:111`, `game.ts:114` e `game.ts:153`.
 * Se o runtime mudar, e aqui que a medicao precisa mudar junto.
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
  /** Caixa ANTES da pose: e a base da normalizacao (o que `normalizarModelo` mede). */
  alturaCaixaU: number;
  larguraCaixaU: number;
  profundidadeCaixaU: number;
  minYCaixa: number;
  maxYCaixa: number;
  /** Caixa DEPOIS da pose de parada: e o que o jogador ve. */
  alturaPoseU: number;
  larguraPoseU: number;
  profundidadePoseU: number;
  minYPose: number;
  maxYPose: number;
  temEsqueleto: boolean;
  clipIdle: string | null;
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

/** Mede o objeto nas duas caixas: antes da pose (base da normalizacao) e depois (o que se ve). */
export function medirObjeto(objeto: T.Object3D, tipo: string, caminho: CaminhoEscala, arquivo: string | null, clips: readonly T.AnimationClip[]): MedidaEscala {
  objeto.updateMatrixWorld(true);
  const dCaixa = dimensoes(new T.Box3().setFromObject(objeto));
  const clipIdle = aplicarPoseParada(objeto, tipo, clips);
  objeto.updateMatrixWorld(true);
  atualizarEsqueletos(objeto);
  objeto.updateMatrixWorld(true);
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
  };
}
