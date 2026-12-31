// A ponte de diagnostico (`window.__cangaco`): o que os roteiros e as medicoes leem. So tem o que a pagina de fato
// preenche; nenhuma peca do jogo depende daqui. A gravacao e o hash entram por `src/ponte-de-gravacao.ts`.
import { ATALHOS, GESTOS } from '../input/atalhos';

/** O relogio (`src/laco.ts`) visto por uma interface estreita: ler e, para o roteiro, mandar. */
export interface RelogioVisivel {
  readonly pausado: boolean;
  readonly velocidade: number;
  alfa(): number;
  pausar(): void;
  retomar(): void;
  avancar(passos: number): void;
}

export interface EstadoDebug {
  pronto: boolean;
  tileSobMouse: { readonly gx: number; readonly gy: number } | null;
  camera: { readonly scrollX: number; readonly scrollY: number; readonly zoom: number };
  /** As unidades selecionadas pelo jogador. */
  selecaoMilitar: readonly string[];
  /** O predio ou o modo que a ferramenta carrega, ou `null`. */
  ferramentaAtiva: string | null;
  /** A celula do destino marcado, ou `null` quando a marca sumiu. */
  marcadorDeDestino: { readonly gx: number; readonly gy: number } | null;
  /** O inventario de atalhos, publicado cru. */
  readonly atalhos: {
    readonly teclado: readonly { readonly id: string; readonly teclas: readonly string[] }[];
    readonly gestos: readonly string[];
  };
  tick: number;
  readonly pausado: boolean;
  readonly velocidade: number;
  readonly alfaDeInterpolacao: number;
  pausar(): void;
  retomar(): void;
  avancar(passos: number): void;
  /** Ligados por `src/ponte-de-gravacao.ts`. */
  gravacao?: () => string;
  hashDoEstado?: () => string;
  registrarHashesPorTick?: () => void;
  hashesPorTick?: () => Record<number, string>;
  tickEHash?: () => { tick: number; hash: string };
}

declare global {
  interface Window {
    __cangaco?: EstadoDebug;
  }
}

/** Cria o objeto e o publica em `window.__cangaco`. Devolve a MESMA referencia: quem escreve muda os campos ao vivo. */
export function publicarEstadoDebug(relogio: RelogioVisivel): EstadoDebug {
  const estado: EstadoDebug = {
    pronto: false,
    tileSobMouse: null,
    camera: { scrollX: 0, scrollY: 0, zoom: 1 },
    selecaoMilitar: [],
    ferramentaAtiva: null,
    marcadorDeDestino: null,
    atalhos: { teclado: ATALHOS.map((a) => ({ id: a.id, teclas: a.teclas })), gestos: GESTOS.map((g) => g.id) },
    tick: 0,
    // getters: sempre o valor vivo do relogio
    get pausado() { return relogio.pausado; },
    get velocidade() { return relogio.velocidade; },
    get alfaDeInterpolacao() { return relogio.alfa(); },
    pausar: () => { relogio.pausar(); },
    retomar: () => { relogio.retomar(); },
    avancar: (passos) => { relogio.avancar(passos); },
  };
  window.__cangaco = estado;
  return estado;
}
