// A ponte da vista: o que o lado desta maquina pode saber agora. Tudo o que desenha, seleciona, soa ou avisa passa por
// aqui; ninguem mais pergunta a simulacao se um inimigo existe.
import { gameData } from '../../../sim/data';
import { caixaDoPredio } from '../../../sim/footprint';
import { visaoDe } from '../../../sim/nevoa';
import type { GameState, RecursoNoTile } from '../../../sim/state';
import { criarConhecido } from './conhecido';
import type { Conhecido } from './conhecido';

export interface VisaoLocal {
  readonly lado: number;
  readonly largura: number;
  readonly altura: number;
  /** Anda quando a vista ou a descoberta mudam: e o que diz a nevoa e ao minimapa que ha o que refazer. */
  readonly geracao: number;
  /** 1 por celula vista agora. */
  readonly visivel: Uint8Array;
  /** 1 por celula ja descoberta. */
  readonly descoberto: Uint8Array;
  /** As ruas como o lado as viu por ultimo: a que o outro abre no escuro so entra aqui quando alguem nosso a ve. */
  readonly estradas: Readonly<Record<string, true>>;
  /** Arvore, pedra e roca como o lado as viu por ultimo, pela chave `gx,gy`. */
  readonly recursos: ReadonlyMap<string, RecursoNoTile>;
  /** Anda quando `recursos` muda: e o que diz a quem copia ou desenha que ha o que refazer. */
  readonly versaoDosRecursos: number;
  /** O estado sem o que este lado nao pode saber: e com ele que a tela pergunta a regra. */
  readonly conhecido: Conhecido;
  vejo(gx: number, gy: number): boolean;
  conheco(gx: number, gy: number): boolean;
  unidade(id: string): boolean;
  predio(id: string): boolean;
  filtrarUnidades(ids: readonly string[]): string[];
  sincronizar(estado: GameState): void;
  reiniciar(): void;
}

export function criarVisaoLocal(lado: number): VisaoLocal {
  const { largura, altura } = gameData.mapa;
  const visivel = new Uint8Array(largura * altura);
  const descoberto = new Uint8Array(largura * altura);
  const unidades = new Set<string>();
  const predios = new Set<string>();
  let geracao = 0;
  let estradas: Record<string, true> = {};
  let estradasLidas: GameState['estradas'] | null = null;
  /** Celulas em que a rua de verdade e a lembrada discordam, a espera de um olho. */
  let duvidas: { readonly chave: string; readonly onde: number }[] = [];
  let bitsLidos: readonly number[] | null | undefined = null;
  let pronta = false;
  const recursos = new Map<string, RecursoNoTile>();
  let recursosLidos: GameState['recursos'] | null = null;
  let geracaoDosRecursos = -1;
  let versaoDosRecursos = 0;
  /** 1 por celula descoberta cujo recurso ja foi lido uma vez: dai em diante, so um olho nela traz novidade. */
  const lidas = new Uint8Array(largura * altura);
  const lugares = new Map<string, number>();
  function lugarDe(chave: string): number {
    let onde = lugares.get(chave);
    if (onde === undefined) { const [x, y] = chave.split(',').map(Number) as [number, number]; onde = celula(x, y); lugares.set(chave, onde); }
    return onde;
  }

  function celula(gx: number, gy: number): number {
    const x = Math.floor(gx);
    const y = Math.floor(gy);
    return x >= 0 && y >= 0 && x < largura && y < altura ? y * largura + x : -1;
  }

  function lerRuas(estado: GameState): void {
    if (estado.estradas !== estradasLidas) {
      const primeira = estradasLidas === null;
      estradasLidas = estado.estradas;
      duvidas = [];
      for (const chave of new Set([...Object.keys(estado.estradas), ...Object.keys(estradas)])) {
        if ((chave in estado.estradas) === (chave in estradas)) continue;
        const [x, y] = chave.split(',').map(Number) as [number, number];
        const onde = celula(x, y);
        // partida recem-aberta: do que ja foi descoberto, vale o que o save conta
        if (primeira && descoberto[onde] === 1) estradas = { ...estradas, [chave]: true };
        else duvidas.push({ chave, onde });
      }
    }
    if (!duvidas.some((d) => visivel[d.onde] === 1)) return;
    const novas = { ...estradas };
    duvidas = duvidas.filter((d) => {
      if (visivel[d.onde] !== 1) return true;
      if (d.chave in estado.estradas) novas[d.chave] = true; else delete novas[d.chave];
      return false;
    });
    estradas = novas;
  }

  function lerRecursos(estado: GameState): void {
    if (estado.recursos === recursosLidos && geracao === geracaoDosRecursos) return;
    recursosLidos = estado.recursos; geracaoDosRecursos = geracao;
    let mudou = false;
    for (const chave of Object.keys(estado.recursos)) {
      const onde = lugarDe(chave);
      const r = estado.recursos[chave]!;
      if (recursos.get(chave) === r) continue;
      if (visivel[onde] === 1 || (descoberto[onde] === 1 && lidas[onde] === 0)) { recursos.set(chave, r); mudou = true; }
    }
    for (const chave of recursos.keys()) if (!(chave in estado.recursos) && visivel[lugarDe(chave)] === 1) { recursos.delete(chave); mudou = true; }
    lidas.set(descoberto);
    if (mudou) versaoDosRecursos += 1;
  }

  function lerMapa(estado: GameState): void {
    const bits = estado.descoberto?.[String(lado)];
    if (bits === undefined) {
      // partida sem nevoa: tudo a vista
      if (bitsLidos !== undefined || !pronta) { visivel.fill(1); descoberto.fill(1); geracao += 1; }
      bitsLidos = undefined;
      return;
    }
    const v = visaoDe(estado, undefined, lado);
    // `carimbados` conta o que mudou no ultimo passo: sem olho andando, a vista e a mesma e nada se copia
    if (pronta && bitsLidos === bits && v.carimbados === 0) return;
    if (bitsLidos !== bits || !pronta) {
      for (let i = 0; i < descoberto.length; i += 1) descoberto[i] = ((bits[i >>> 5] ?? 0) >>> (i & 31)) & 1;
      bitsLidos = bits;
    }
    for (let i = 0; i < visivel.length; i += 1) visivel[i] = (v.contagem[i] ?? 0) > 0 ? 1 : 0;
    geracao += 1;
  }

  const visao: Omit<VisaoLocal, 'conhecido'> = {
    lado, largura, altura, visivel, descoberto, recursos,
    get versaoDosRecursos() { return versaoDosRecursos; },
    get geracao() { return geracao; },
    get estradas() { return estradas; },
    vejo: (gx, gy) => visivel[celula(gx, gy)] === 1,
    conheco: (gx, gy) => descoberto[celula(gx, gy)] === 1,
    unidade: (id) => unidades.has(id),
    predio: (id) => predios.has(id),
    filtrarUnidades: (ids) => ids.filter((id) => unidades.has(id)),
    sincronizar(estado) {
      lerMapa(estado);
      lerRuas(estado);
      lerRecursos(estado);
      pronta = true;
      unidades.clear();
      for (const id of estado.unidades.ordem) {
        const u = estado.unidades.porId[id];
        if (u !== undefined && (u.lado === lado || visivel[u.gy * largura + u.gx] === 1)) unidades.add(id);
      }
      predios.clear();
      for (const id of estado.predios.ordem) {
        const p = estado.predios.porId[id];
        if (p === undefined) continue;
        if (p.lado === lado) { predios.add(id); continue; }
        const caixa = caixaDoPredio(p, gameData);
        if (caixa === null) continue;
        // um canto a vista ja mostra a casa inteira, como na simulacao (sim/nevoa.ts, predioNaVista)
        busca: for (let y = caixa.y0; y < caixa.y1; y += 1) for (let x = caixa.x0; x < caixa.x1; x += 1) if (visivel[celula(x, y)] === 1) { predios.add(id); break busca; }
      }
    },
    reiniciar() {
      pronta = false;
      bitsLidos = null;
      visivel.fill(0);
      descoberto.fill(0);
      unidades.clear();
      predios.clear();
      estradas = {}; estradasLidas = null; duvidas = [];
      recursos.clear(); recursosLidos = null; lidas.fill(0); versaoDosRecursos += 1;
      geracao += 1;
      conhecido.reiniciar();
    },
  };
  const conhecido = criarConhecido(visao);
  // os numeros que andam ficam nos `get`: copiar o objeto os congelaria
  return Object.defineProperty(visao, 'conhecido', { value: conhecido, enumerable: true }) as VisaoLocal;
}
