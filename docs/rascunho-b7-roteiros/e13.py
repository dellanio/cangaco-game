import sys; sys.path.insert(0,'..'); from ed import ed
ed('tests/helpers/jogador-da-vila.ts', [
("  /** O passo em que sai com o que tiver. */\n  readonly atacarAte: number | null;\n", "  /** O passo em que sai com o que tiver. */\n  readonly atacarAte: number | null;\n  /** Quantas obras ficam abertas ao mesmo tempo. Sem isto, duas. */\n  readonly obrasDeUmaVez?: number;\n  /** Com quantos tiles ao alcance um veio ja vale a mina. Sem isto, tres. */\n  readonly veioMinimo?: number;\n"),
("export function lugarPara(s: GameState, tipo: string, dados: GameData, semGente = false):", "export function lugarPara(s: GameState, tipo: string, dados: GameData, semGente = false, veioMinimo = 3):"),
("    // tres tiles que ja dao trabalho bastam: o lenhador planta o resto\n    if (colheita !== null && !aravel && colheitaAoAlcanceDaCaixa(s, caixa, colheita, dados).tiles < 3) continue;\n",
 "    // poucos tiles que ja dao trabalho bastam: o lenhador planta o resto\n    if (colheita !== null && !aravel && colheitaAoAlcanceDaCaixa(s, caixa, colheita, dados).tiles < veioMinimo) continue;\n"),
("  if (meus.filter((p) => p.estado !== 'completo').length >= OBRAS_AO_MESMO_TEMPO) return [];\n", "  if (meus.filter((p) => p.estado !== 'completo').length >= (plano.obrasDeUmaVez ?? OBRAS_AO_MESMO_TEMPO)) return [];\n"),
("lugarPara(s, tipo, dados, plano.semGente?.includes(tipo) === true);", "lugarPara(s, tipo, dados, plano.semGente?.includes(tipo) === true, plano.veioMinimo);"),
])
ed('tools/sertao/foto.mjs', [
("/** A foto e, ao lado, o estado observado: nada do que se pediu entra aqui sem ser lido do jogo. */\n", """/** O que o jogo diz de si neste quadro. */
export const observar = (aba) => aba.evaluate(() => {
  const j = window.__sertao; const { palco } = j; const s = j.estado(); const verde = palco.mundo.ambiente.uVerde.value;
  return {
    camera: { pxPorCelula: palco.vista.pxPorCelula, centro: [palco.vista.x, palco.vista.z] }, lado: j.lado, semente: s.rng.seed, tick: s.tick, hash: j.hash(),
    clima: verde > 0.9 ? 'chuva' : verde < 0.1 ? 'seca' : 'passagem', resolucao: [window.innerWidth * window.devicePixelRatio, window.innerHeight * window.devicePixelRatio],
    perfil: palco.perfil, placa: palco.gpu, semModelo: [...palco.mundo.gente.semModelo, ...palco.mundo.predios.semModelo],
  };
});

/** A foto e, ao lado, o estado observado: nada do que se pediu entra aqui sem ser lido do jogo. */
"""),
("""  const visto = await aba.evaluate(() => {
    const j = window.__sertao; const { palco } = j; const s = j.estado(); const verde = palco.mundo.ambiente.uVerde.value;
    return {
      camera: { pxPorCelula: palco.vista.pxPorCelula, centro: [palco.vista.x, palco.vista.z] }, lado: j.lado, semente: s.rng.seed, tick: s.tick, hash: j.hash(),
      clima: verde > 0.9 ? 'chuva' : verde < 0.1 ? 'seca' : 'passagem', resolucao: [window.innerWidth * window.devicePixelRatio, window.innerHeight * window.devicePixelRatio],
      perfil: palco.perfil, placa: palco.gpu, semModelo: [...palco.mundo.gente.semModelo, ...palco.mundo.predios.semModelo],
    };
  });
""", "  const visto = await observar(aba);\n"),
])
