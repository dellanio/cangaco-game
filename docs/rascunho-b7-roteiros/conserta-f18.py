import sys; sys.path.insert(0,'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad')
from ed import ed
ed('tests/F18-rocado.test.ts',[
("""/** A serie que o aceite mede: tick -> milho entregue desde o tick 0. */
""","""/** A serie que o aceite mede: tick -> milho entregue desde o tick 0. A partida anda UMA vez e e lida em cada
 *  marco: com o passo deterministico, recomecar do tick 0 a cada marco da os mesmos numeros e custa sete vezes mais. */
"""),
("""  const base = entregue(inicial);
  return Object.fromEntries(
    ticks.map((t) => [t, entregue(avancar(inicial, t, dados)) - base]),
  );
""","""  const base = entregue(inicial);
  let [estado, tick] = [inicial, 0];
  return Object.fromEntries([...ticks].sort((a, b) => a - b).map((t) => {
    estado = avancar(estado, t - tick, dados); tick = t;
    return [t, entregue(estado) - base];
  }));
"""),
("""    const semCampo = cenarioDeFazendaSemCampo();
    const comCampo = cenarioDeFazendaDeUmTile();
    gravarEvidencia(""","""    const semCampo = cenarioDeFazendaSemCampo();
    const semCampoNoFim = avancar(semCampo, VOLTOU);
    const comCampo = cenarioDeFazendaDeUmTile();
    gravarEvidencia("""),
("entregue: entregue(avancar(semCampo, VOLTOU)) - entregue(semCampo),","entregue: entregue(semCampoNoFim) - entregue(semCampo),"),
("        alertas: alertasDoEstado(avancar(semCampo, VOLTOU), gameData),","        alertas: alertasDoEstado(semCampoNoFim, gameData),"),
])
