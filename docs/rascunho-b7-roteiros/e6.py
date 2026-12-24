import sys; sys.path.insert(0,'..'); from ed import ed
ed('tests/sertao/K-TELA-LADO-LOCAL.test.ts',[
 ("events: [{ type: 'quota-completed', predio: p.id, mercadoria: 'loaves' } as unknown as GameEvent] };\n    expect(textoDaEncomendaCumprida(cumprida, '{predio}', (t) => t, 0)).toBeNull();",
  "events: [{ type: 'production-order-completed', predio: p.id }] };\n    expect(textoDaEncomendaCumprida(cumprida, '{predio}', (t) => t, 1)).toBe('bakery');\n    expect(textoDaEncomendaCumprida(cumprida, '{predio}', (t) => t, 0)).toBeNull();"),
 ("    const condicao = { tipo: 'predio', predios: ['bakery'] } as unknown as Parameters<typeof condicaoCumprida>[0];\n    expect(condicaoCumprida(condicao, trocada, gameData, 1)).not.toBe(condicaoCumprida(condicao, trocada, gameData, 0));",
  "    const condicao = { tipo: 'completo', predio: 'bakery' } as const;\n    expect([0, 1].map((lado) => condicaoCumprida(condicao, trocada, gameData, lado))).toEqual([false, true]);"),
 ("\n/** O tipo garante que a fixture so mexe no dono. */\nexport type _SoODono = Unidade['lado'];\n",""),
 ("import type { GameEvent, GameState, PredioCompleto, Unidade } from","import type { GameEvent, GameState, PredioCompleto } from")])
