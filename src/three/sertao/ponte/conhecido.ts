// O estado como um lado o conhece: a mesma forma do `GameState`, sem o que esta escondido dele. Serve para tudo o que a tela
// promete ANTES da regra decidir (previa, fileira, som do gesto): perguntar a regra com o estado inteiro contaria, pela cor da
// planta, onde fica a casa que ninguem viu. A regra continua decidindo com o estado de verdade.
import type { GameState } from '../../../sim/state';
import { ladoDoTile } from '../../../sim/state';
import { dividemANevoa } from '../../../sim/times';
import type { VisaoLocal } from './visao-local';

type SemEscondidos = Pick<VisaoLocal, 'lado' | 'geracao' | 'estradas' | 'recursos' | 'versaoDosRecursos' | 'unidade' | 'predio'>;

/** As marcacoes de rua e de roca que o lado conhece: as dele e as de quem divide a vista com ele. */
function soAsDaqui<T>(estado: GameState, lado: number, marcadas: Readonly<Record<string, T>>): Readonly<Record<string, T>> {
  const chaves = Object.keys(marcadas);
  const ficam = chaves.filter((c) => dividemANevoa(estado, lado, ladoDoTile(estado, c)));
  return ficam.length === chaves.length ? marcadas : Object.fromEntries(ficam.map((c) => [c, marcadas[c]!]));
}

/** Tira da tabela quem o lado nao ve; devolve a propria tabela quando nao ha o que tirar. */
function semEscondidos<T>(tabela: { readonly ordem: readonly string[]; readonly porId: Readonly<Record<string, T>> }, vejo: (id: string) => boolean, anterior: readonly string[]): { ordem: readonly string[]; porId: Readonly<Record<string, T>> } {
  const ordem = tabela.ordem.filter(vejo);
  if (ordem.length === tabela.ordem.length) return tabela;
  const porId: Record<string, T> = {};
  for (const id of ordem) { const x = tabela.porId[id]; if (x !== undefined) porId[id] = x; }
  // a simulacao guarda indices pela referencia da lista: a mesma lista tem de ser o mesmo objeto
  const igual = anterior.length === ordem.length && ordem.every((id, i) => anterior[i] === id);
  return { ordem: igual ? anterior : ordem, porId };
}

export interface Conhecido {
  /** Vale para o estado da ultima `sincronizar` da visao. */
  ler(estado: GameState): GameState;
  planos(estado: GameState): Pick<GameState, 'estradasPlanejadas' | 'camposPlanejados'>;
  reiniciar(): void;
}

export function criarConhecido(v: SemEscondidos): Conhecido {
  let lido: GameState | null = null;
  let geracao = -1;
  let pronto: GameState | null = null;
  let predios: readonly string[] = [];
  let recursos: GameState['recursos'] = {};
  let versao = -1;
  let planosLidos: readonly unknown[] = [];
  let planos: Pick<GameState, 'estradasPlanejadas' | 'camposPlanejados'> = { estradasPlanejadas: {}, camposPlanejados: {} };
  function lerPlanos(estado: GameState): typeof planos {
    const agora = [estado.estradasPlanejadas, estado.camposPlanejados, estado.donoDoTile, estado.times, estado.nevoaSeparada];
    if (planosLidos.length === agora.length && agora.every((x, i) => x === planosLidos[i])) return planos;
    planosLidos = agora;
    planos = { estradasPlanejadas: soAsDaqui(estado, v.lado, estado.estradasPlanejadas), camposPlanejados: soAsDaqui(estado, v.lado, estado.camposPlanejados) };
    return planos;
  }
  return {
    planos: lerPlanos,
    ler(estado) {
      if (pronto !== null && estado === lido && geracao === v.geracao) return pronto;
      lido = estado; geracao = v.geracao;
      if (versao !== v.versaoDosRecursos) { versao = v.versaoDosRecursos; recursos = Object.fromEntries(v.recursos); }
      const casas = semEscondidos(estado.predios, (id) => v.predio(id), predios);
      if (casas !== estado.predios) predios = casas.ordem;
      pronto = {
        ...estado, ...lerPlanos(estado), estradas: v.estradas, recursos,
        predios: casas as GameState['predios'],
        unidades: semEscondidos(estado.unidades, (id) => v.unidade(id), []) as GameState['unidades'],
      };
      return pronto;
    },
    reiniciar() { lido = pronto = null; geracao = versao = -1; predios = []; recursos = {}; planosLidos = []; },
  };
}
