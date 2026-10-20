import cfg from '../../data/toco-pintado-piloto.json';
export const configDoToco = cfg;
export interface RecursoDoToco { readonly tipo: string; readonly quantidade: number }
export function mostrarToco(recurso: RecursoDoToco | undefined, corte: string | undefined): boolean {
  return recurso?.tipo === 'tree' && (recurso.quantidade <= 0 || corte === 'toco');
}
interface EstadoDosTocos {
  readonly tick: number;
  readonly recursos: Readonly<Record<string, RecursoDoToco>>;
}
/** Memoria exclusivamente visual: nunca altera os recursos recebidos. */
export class MemoriaDosTocos {
  readonly chaves = new Set<string>();
  recalculos = 0;
  private estado: EstadoDosTocos | null = null;
  private tick = -1;
  private habilitado = false;
  atualizar(estado: EstadoDosTocos | null, cortes: Readonly<Record<string,string>>, habilitado: boolean): {
    readonly adicionar: readonly string[]; readonly remover: readonly string[];
  } {
    if (estado === this.estado && (estado?.tick ?? -1) === this.tick && habilitado === this.habilitado) return { adicionar: [], remover: [] };
    const reiniciar = estado !== this.estado && estado !== null && estado.tick <= this.tick;
    const desejadas = new Set(habilitado && estado ? Object.keys(estado.recursos).filter(k => mostrarToco(estado.recursos[k], cortes[k])) : []);
    const remover = [...this.chaves].filter(k => reiniciar || !desejadas.has(k));
    const adicionar = [...desejadas].filter(k => reiniciar || !this.chaves.has(k));
    this.chaves.clear();
    for (const k of desejadas) this.chaves.add(k);
    this.estado = estado; this.tick = estado?.tick ?? -1; this.habilitado = habilitado; this.recalculos++;
    return { adicionar, remover };
  }
}
