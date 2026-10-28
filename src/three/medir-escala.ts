/** WP-009 — pagina de medicao de escala: mede o alvo, nao o jogo. */
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import {
  aplicarCaminhoDeEscala,
  criarProxy,
  medirObjeto,
  type CaminhoEscala,
  type MedidaEscala,
} from './escala-medida';

declare global {
  interface Window {
    __migEscala?: MedidaEscala;
    __migEscalaErro?: string;
  }
}

async function medir(): Promise<MedidaEscala> {
  const p = new URLSearchParams(location.search);
  const tipo = p.get('tipo') ?? '';
  const arquivo = p.get('arquivo');
  const caminho = (p.get('caminho') ?? 'unidade-normalizada') as CaminhoEscala;
  const larguraFootprint = Number(p.get('w') ?? '0');
  const profundidadeFootprint = Number(p.get('d') ?? '0');

  let objeto: T.Object3D;
  let clips: readonly T.AnimationClip[] = [];
  if (caminho === 'unidade-proxy' || caminho === 'predio-proxy') {
    objeto = criarProxy(caminho, larguraFootprint, profundidadeFootprint);
  } else {
    if (!arquivo) throw new Error('arquivo ausente');
    const gltf = await new GLTFLoader().loadAsync(`/meshy/${arquivo}`);
    clips = gltf.animations;
    const origem = clone(gltf.scene);
    origem.traverse(o => { if (o instanceof T.Light) o.removeFromParent(); });
    objeto = aplicarCaminhoDeEscala(origem, caminho);
  }
  return medirObjeto(objeto, tipo, caminho, arquivo ?? null, clips);
}

void medir()
  .then(medida => { window.__migEscala = medida; })
  .catch((erro: unknown) => { window.__migEscalaErro = String(erro); });
