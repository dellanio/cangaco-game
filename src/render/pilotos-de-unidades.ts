import type { SombraDoAsset } from './sombra-do-asset';
import type { EntradaDeCamada } from './manifesto';
import type { SpriteAnimado } from './animacao-de-unidade';
export interface PilotoDeUnidade {
  readonly entrada: EntradaDeCamada;
  readonly sombra?: SombraDoAsset;
  readonly exigirCiclosCompletos?: boolean;
  readonly atlas: { readonly chave: string; readonly url: string; readonly dados: object };
  readonly ciclos: Readonly<Record<string, { readonly quadros: number; readonly fps?: number; readonly tilesPorCiclo?: number; readonly laco?: boolean }>>;
}
let pilotos: readonly PilotoDeUnidade[] = [];
export function registrarPilotosDeUnidades(lista: readonly PilotoDeUnidade[]): void { pilotos = lista; }
export function pilotosDeUnidades(): readonly PilotoDeUnidade[] { return pilotos; }
/** Ausência de ação/vista/textura mantém exatamente o fallback atual. */
export function spriteDeUnidadePiloto(tipo: string, acao: string, direcao: string,
  distancia: number, segundos: number, temQuadro: (chave: string, quadro: string) => boolean): SpriteAnimado | null {
  const piloto = pilotos.find(p => p.entrada.id === tipo);
  if (!piloto) return null;
  const espelhos: Record<string, string> = { o: 'l', so: 'se', no: 'ne' };
  const vista = espelhos[direcao] ?? direcao;
  const ciclo = piloto.ciclos[acao + '/' + vista];
  if (!ciclo) return null;
  const indice = acao === 'andar'
    ? Math.floor(Math.max(0, distancia) * ciclo.quadros / (ciclo.tilesPorCiclo ?? 1))
    : Math.floor(Math.max(0, segundos) * (ciclo.fps ?? 1));
  if (ciclo.laco === false && indice >= ciclo.quadros) return null;
  if ((acao === 'morrer' || piloto.exigirCiclosCompletos) && !Array.from({ length: ciclo.quadros }, (_, i) =>
    temQuadro(piloto.atlas.chave, tipo + '/' + acao + '/' + vista + '/' + String(i).padStart(4, '0'))).every(Boolean)) return null;
  const q = indice % ciclo.quadros;
  const frame = tipo + '/' + acao + '/' + vista + '/' + String(q).padStart(4, '0');
  return temQuadro(piloto.atlas.chave, frame)
    ? { entrada: piloto.entrada, chave: piloto.atlas.chave, frame, espelhar: vista !== direcao } : null;
}

export function sombraDoPiloto(chave: string): SombraDoAsset | null { return pilotos.find(p => p.atlas.chave === chave)?.sombra ?? null; }
