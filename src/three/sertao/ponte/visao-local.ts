// A ponte da vista: o que o lado desta maquina pode saber agora. Tudo o que desenha, seleciona, soa ou avisa passa por
// aqui; ninguem mais pergunta a simulacao se um inimigo existe.
import { gameData } from '../../../sim/data';
import { caixaDoPredio } from '../../../sim/footprint';
import { visaoDe } from '../../../sim/nevoa';
import type { GameState } from '../../../sim/state';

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

  return {
    lado, largura, altura, visivel, descoberto,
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
      geracao += 1;
    },
  };
}
