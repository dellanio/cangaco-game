import sys,os; sys.path.insert(0,'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad')
from ed import ed
os.chdir(sys.argv[1])
ed('src/sim/jobs.ts',[("""/** O primeiro posto livre da obra para `quem`, fora de `evitar`. O posto nao e reserva a parte: vive
 *  no `fsmData` de quem o tem, e sai com ele em todo ramo (ocioso, morto, tarefa liberada). */
""","""/** `quem` chega a pe ao tile? Pelo indice de alcance, sem busca; so quem esta debaixo de um lote (fora do grafo) paga o A*. */
function chegaAoTile(state: GameState, quem: string, dados: GameData): (t: TileDeGrid) => boolean {
  const u = state.unidades.porId[quem];
  if (u === undefined) return () => true;
  const aqui = componenteAPe(state, u, dados);
  return aqui === -1 ? (t) => caminhoAteOPosto(state, quem, t, dados) !== null : (t) => componenteAPe(state, t, dados) === aqui;
}

/**
 * O primeiro posto livre da obra para `quem`, fora de `evitar`. O posto nao e reserva a parte: vive
 * no `fsmData` de quem o tem, e sai com ele em todo ramo (ocioso, morto, tarefa liberada).
 *
 * K-OBRA-POSTO-ONDE-SE-CHEGA — so conta o posto aonde ele chega: a ordem e fixa, e um bolso entre arvores
 * no comeco dela era tentado de novo a cada passo, para sempre. Sem nenhum posto na volta, a porta serve,
 * primeiro fora da rua, que e por onde o material passa.
 */
"""),
("""  const tomados = postosTomados(state, predioId, quem);
  return postosDaObra(state, predio, dados).find((t) => !tomados.has(chaveDeTile(t)) && !evitar(t));
""","""  const tomados = postosTomados(state, predioId, quem);
  const chega = chegaAoTile(state, quem, dados);
  const naVolta = postosDaObra(state, predio, dados).filter(chega);
  const porta = naVolta.length > 0 ? [] : tilesDaPorta(predio, dados).filter(chega);
  const naRua = (t: TileDeGrid): boolean => ehEstrada(state.estradas, t) || ehPlanejada(state.estradasPlanejadas, t);
  const postos = naVolta.length > 0 ? naVolta : [...porta.filter((t) => !naRua(t)), ...porta.filter(naRua)];
  return postos.find((t) => !tomados.has(chaveDeTile(t)) && !evitar(t));
"""),
("import { alcancavelAPe } from './alcance';","import { alcancavelAPe, componenteAPe } from './alcance';")])
