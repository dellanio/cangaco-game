// Monta o mundo do sertao novo sem navegador: os mesmos arquivos que o jogo le, do disco, e um lapis que nao pinta.
import { readFileSync } from 'node:fs';
import { DataArrayTexture, DataTexture, OrthographicCamera, Scene } from 'three';
import manifesto from '../../public/sertao-novo/manifesto.json';
import { criarFerramenta } from '../../src/input/ferramenta';
import type { GameState } from '../../src/sim/state';
import type { Acervo } from '../../src/three/sertao/acervo';
import { juntarPoses, lerPoses } from '../../src/three/sertao/gente/poses';
import { lerGlb } from '../../src/three/sertao/materia/glb';
import type { Modelo } from '../../src/three/sertao/materia/glb';
import { criarMundo } from '../../src/three/sertao/mundo/mundo';
import type { Mundo } from '../../src/three/sertao/mundo/mundo';
import type { Mao, Quadro } from '../../src/three/sertao/nucleo/camada';
import { resumoDaCena } from '../../src/three/sertao/nucleo/resumo';
import { criarVisaoLocal } from '../../src/three/sertao/ponte/visao-local';
import type { VisaoLocal } from '../../src/three/sertao/ponte/visao-local';
import { SEM_DESVIO } from '../../src/three/sertao/sinais/luta';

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
    plantas: grupo('plantas'), predios: grupo('predios'), mercadorias: grupo('mercadorias'), gente: grupo('gente'), cenario: grupo('cenario'), icones: new Map(),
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
        mao: { ferramenta: criarFerramenta(), celula: null, trecho: null, caixa: null, tropa: [], predioAberto: null, destino: null, fileira: null, recibo: null, mira: null, desvios: SEM_DESVIO, ...mao },
      };
      mundo.desenhar(q);
    },
  };
}

/** O resumo do que iria para a placa: o mesmo que a pagina entrega aos roteiros. */
export const resumoDaTela = (t: Tela): Record<string, string> => resumoDaCena(t.cena, t.mundo.ambiente, t.mundo.chaoPintado());
