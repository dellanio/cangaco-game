import sys,os; sys.path.insert(0,'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad')
from ed import ed
os.chdir(sys.argv[1])
ed('src/sim/systems/marcha.ts',[
("""    const chega = (x: Unidade): Unidade => {
      const destino = x.fsmData.caminho?.[0] as TileDeGrid;
      const { bloqueado: _b, ...semEspera } = x.fsmData;
      void _b;
      const movida = viradaPeloPasso(noTile(x), {
        ...x, gx: destino.gx, gy: destino.gy, fsmData: { ...semEspera, caminho: (x.fsmData.caminho ?? []).slice(1), progresso: 0 },
      });
      if (!chegou(movida)) return movida;
      // C-MOVIMENTO-02 — a ordem que pegou a troca no meio: planeja no proximo tick, como o passo
      // normal logo abaixo (achado do avaliador, emenda 2)
      if (movida.fsmData.replanejar === true) {
        const { replanejar: _r, ...resto } = movida.fsmData;
        void _r;
        return { ...movida, fsmData: resto };
      }
      const fim = movida.fsmData.direcaoFinal;
      return fim === undefined ? ocioso(movida) : { ...ocioso(movida), direcao: fim };
    };
    feitos.add(parceiro.id);
    return { state: comUnidade(comUnidade(state, chega(atual)), chega(parceiro)), events: [] };
""","""    feitos.add(parceiro.id);
    return { state: comUnidade(comUnidade(state, chegaJunto(atual)), chegaJunto(parceiro)), events: [] };
"""),
("""function passoMarchando(state: GameState, u: Unidade, dados: GameData, tick: TickDaMarcha): ResultadoDeSistema {
""","""/** O fim do passo de quem troca de tile junto com outro (a troca mutua) ou com outros (a roda fechada). */
function chegaJunto(x: Unidade): Unidade {
  const destino = x.fsmData.caminho?.[0] as TileDeGrid;
  const { bloqueado: _b, ...semEspera } = x.fsmData;
  void _b;
  const movida = viradaPeloPasso(noTile(x), {
    ...x, gx: destino.gx, gy: destino.gy, fsmData: { ...semEspera, caminho: (x.fsmData.caminho ?? []).slice(1), progresso: 0 },
  });
  // quem vai lutar, atacar ou rezar decide sozinho no proximo tick, do tile novo
  if (!chegou(movida) || movida.fsm !== FSM_MARCHANDO) return movida;
  // C-MOVIMENTO-02 — a ordem que pegou a troca no meio: planeja no proximo tick, como o passo
  // normal da marcha (achado do avaliador, emenda 2)
  if (movida.fsmData.replanejar === true) {
    const { replanejar: _r, ...resto } = movida.fsmData;
    void _r;
    return { ...movida, fsmData: resto };
  }
  const fim = movida.fsmData.direcaoFinal;
  return fim === undefined ? ocioso(movida) : { ...ocioso(movida), direcao: fim };
}

/** O tile em que `u` devia ter entrado neste tick e nao entrou: ele ja estava no fim do passo (`custo - 1`) quando o tick comecou, e segue
 *  la. `null` para quem ainda anda, espera a largada ou nao e militar. */
function seguradoNoFimDoPasso(antes: GameState, state: GameState, u: Unidade, dados: GameData): TileDeGrid | null {
  const proximo = u.fsmData.caminho?.[0];
  const progresso = u.fsmData.progresso ?? 0;
  if (proximo === undefined || progresso === 0) return null;
  const era = antes.unidades.porId[u.id];
  const ia = era?.fsmData.caminho?.[0];
  if (era === undefined || ia === undefined || era.gx !== u.gx || era.gy !== u.gy || ia.gx !== proximo.gx || ia.gy !== proximo.gy) return null;
  if (era.fsmData.progresso !== progresso || classeDaUnidade(u.tipo, dados) !== 'militar') return null;
  return progresso === custoDoPassoDaUnidade(state, u, proximo, dados) - 1 ? proximo : null;
}

/** A roda que comeca e termina em `inicio`: cada um segurado no fim do passo para o tile do seguinte, todos do mesmo lado. Vazia se a cadeia
 *  acaba em tile livre, em quem anda, em quem esta parado ou em inimigo, ou se ela so passa por uma roda de que `inicio` nao faz parte. */
function rodaDe(antes: GameState, state: GameState, inicio: Unidade, dados: GameData): readonly Unidade[] {
  const roda: Unidade[] = [];
  let atual = inicio;
  for (;;) {
    const proximo = seguradoNoFimDoPasso(antes, state, atual, dados);
    if (proximo === null) return [];
    roda.push(atual);
    const quem = atual.id;
    const ocupante = primeiroNoTile(state, proximo.gx, proximo.gy, (o) => o.id !== quem && classeDaUnidade(o.tipo, dados) === 'militar');
    if (ocupante === null || ocupante.lado !== inicio.lado) return [];
    if (ocupante.id === inicio.id) return roda;
    if (roda.some((o) => o.id === ocupante.id)) return [];
    atual = ocupante;
  }
}

/**
 * K-MOVIMENTO-RODA-FECHADA — tres ou mais militares, cada um no fim do passo para o tile do outro, entram juntos. A `andar` segura quem chega a
 * um tile ocupado e, se o ocupante esta saindo, espera sem contar: numa roda todos estao saindo, e a espera nunca acabava. A roda se forma
 * quando alguem larga o passo no meio (o alvo morreu) e volta ao tile que outro ja vinha ocupar. Roda depois de todos os que movem militar, com
 * `antes` = o estado do comeco do tick: so gira quem devia ter entrado neste tick, entao ninguem ganha tempo. E a generalizacao da troca mutua
 * (BUG-T) e o par militar da largada em ciclo dos civis (`sistemaDaLargadaEmCiclo`).
 */
export function sistemaDaRodaFechada(antes: GameState, state: GameState, dados: GameData): GameState {
  let atual = state;
  for (const id of state.unidades.ordem) {
    const u = atual.unidades.porId[id];
    if (u === undefined || (u.fsmData.progresso ?? 0) === 0) continue;
    for (const v of rodaDe(antes, atual, u, dados)) atual = comUnidade(atual, chegaJunto(v));
  }
  return atual;
}

function passoMarchando(state: GameState, u: Unidade, dados: GameData, tick: TickDaMarcha): ResultadoDeSistema {
"""),
])
t=open('src/sim/tick.ts',encoding='utf8').read()
import re
print(re.findall(r".*sistemaDaMarcha.*from.*",t))
imp=re.findall(r"import \{[^}]*sistemaDaMarcha[^}]*\} from '[^']*';",t)[0]
ed('src/sim/tick.ts',[
(imp,imp.replace('sistemaDaMarcha','sistemaDaMarcha, sistemaDaRodaFechada')),
("  const missao = etapa(sistemaDaFase)(cerco.state, dados, tick);\n","  // K-MOVIMENTO-RODA-FECHADA: depois de todos os que movem militar, a roda que se prendeu gira junta\n  const missao = etapa(sistemaDaFase)(etapa(sistemaDaRodaFechada)(state, cerco.state, dados), dados, tick);\n"),
])
ed('tests/K-MOVIMENTO-RODA-FECHADA.test.ts',[("import { hpMaximoDoTipo } from '../src/sim/condicao';\n",""),("    expect(hpMaximoDoTipo('bowman', gameData)).not.toBeNull();\n","")]) if len(sys.argv)<3 else None
