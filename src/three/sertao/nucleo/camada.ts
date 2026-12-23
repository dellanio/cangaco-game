// O contrato de tudo o que desenha: le o estado uma vez por passo da simulacao e anima no quadro. Nunca decide nada.
import type { OrthographicCamera } from 'three';
import type { Ferramenta } from '../../../input/ferramenta';
import type { PontoNoMundo, TileClicado } from '../../../input/colocar';
import type { GameState } from '../../../sim/state';
import type { VisaoLocal } from '../ponte/visao-local';
import type { DesviosDaMarcha } from '../sinais/luta';
import type { Vista } from '../visao/camera';

/** O sinal de que a ordem saiu da mao: aparece no quadro do gesto, antes de a regra decidir no proximo passo. */
export interface Recibo {
  readonly tipo: 'marchar' | 'atacar' | 'parar' | 'dividir' | 'juntar' | 'investir' | 'comer' | 'converter' | 'plantar';
  readonly tropa: readonly string[];
  /** A unidade ou a casa mirada, quando a ordem tem alvo. */
  readonly alvo: string | null;
  /** O lote da planta que saiu da mao, e se pela conta da tela ele cabe. Quem decide e a regra, no passo seguinte. */
  readonly lote: { readonly gx: number; readonly gy: number; readonly largo: number; readonly fundo: number; readonly cabe: boolean } | null;
  readonly desdeMs: number;
}

/** O que o jogador tem na mao agora. Estado de interface: nunca entra na simulacao. */
export interface Mao {
  readonly ferramenta: Ferramenta;
  /** As celulas do arrasto de estrada ou rocado em curso. */
  readonly trecho: readonly TileClicado[] | null;
  /** A caixa de selecao, em pixels do mapa. */
  readonly caixa: { readonly a: PontoNoMundo; readonly b: PontoNoMundo } | null;
  readonly celula: TileClicado | null;
  readonly tropa: readonly string[];
  readonly predioAberto: string | null;
  readonly destino: { readonly gx: number; readonly gy: number; readonly desdeMs: number } | null;
  /** Os lugares que a tropa tomaria se o botao direito fosse solto agora, e a frente dela (0 a 7). */
  readonly fileira: { readonly direcao: number; readonly lugares: readonly (TileClicado & { readonly id: string })[] } | null;
  /** Quem o botao direito mandaria atacar ou converter agora: unidade ou predio inimigo sob o ponteiro. */
  readonly mira: string | null;
  readonly recibo: Recibo | null;
  /** O que a marca do destino desconta para nao denunciar a casa que o lado nao ve. */
  readonly desvios: DesviosDaMarcha;
}

export interface Quadro {
  readonly agoraMs: number;
  /** Tempo de tela desde o quadro anterior, em ms. Anda tambem com o jogo pausado. */
  readonly deltaMs: number;
  /** Tempo de jogo desde o quadro anterior, em ms: 0 com o jogo pausado, o triplo a 3x. */
  readonly deltaDoJogoMs: number;
  /** Quanto do passo atual da simulacao ja correu, de 0 a 1. */
  readonly fracao: number;
  readonly vista: Vista;
  readonly camera: OrthographicCamera;
  readonly mao: Mao;
}

export interface Camada {
  /** `antes` e `null` na primeira vez e depois de toda troca de partida: a camada nao pode guardar nada da anterior. */
  sincronizar(antes: GameState | null, agora: GameState, visao: VisaoLocal): void;
  desenhar(quadro: Quadro): void;
  reiniciar(): void;
  descartar(): void;
}
