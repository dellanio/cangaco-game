import sys; sys.path.insert(0,'..'); from ed import ed
ed('src/three/sertao/predios/estoque.ts', [
("const CUSTOS = new Map(gameData.predios.map((p) => [p.id, custoDoPredio(p)]));\n", """const CUSTOS = new Map(gameData.predios.map((p) => [p.id, custoDoPredio(p)]));
/** Tudo o que o quartel pede, cada arma sempre no mesmo canto do terreiro. */
export const ARMAS_DO_QUARTEL: readonly string[] = [...new Set(gameData.unidades.militares.tipos.flatMap((t) => t.requisitos ?? []))];
/** Quantos pontos de cada lado tem a casa que guarda sem produzir (a feira e a maior). */
const PONTOS_SEM_RECEITA = 3;
"""),
("  const { entrada, saida } = mercadoriasDoEstoque(p, CONTEXTO);\n", """  if (p.tipo === ID_DO_QUARTEL) {
    ARMAS_DO_QUARTEL.forEach((m, i) => { por(m, p.estoque.entrada[m] ?? 0, `entrada${i}`); });
    return pilhas;
  }
  // a escola guarda ouro, a torre guarda pedra e a feira guarda o que troca: sem receita, vale o que esta na gaveta
  if (p.tipo !== ID_DA_BODEGA && gameData.producao.receitas[p.tipo] === undefined) {
    for (const lado of ['entrada', 'saida'] as const) {
      gameData.economia.mercadorias.filter((m) => (p.estoque[lado][m] ?? 0) > 0).slice(0, PONTOS_SEM_RECEITA).forEach((m, i) => { por(m, p.estoque[lado][m] ?? 0, `${lado}${i}`); });
    }
    return pilhas;
  }
  const { entrada, saida } = mercadoriasDoEstoque(p, CONTEXTO);
"""),
("import { ID_DA_BODEGA, ID_DO_ARMAZEM } from '../../../sim/state';\n", "import { ID_DA_BODEGA, ID_DO_ARMAZEM, ID_DO_QUARTEL } from '../../../sim/state';\n"),
])
ed('tests/sertao/K-ARTE-TRINTA-PREDIOS.test.ts', [
("import { BICHOS, NO_ARMAZEM, pontoPadrao, porFileira } from", "import { ARMAS_DO_QUARTEL, BICHOS, NO_ARMAZEM, pilhasDaCasa, pontoPadrao, porFileira } from"),
("  it('roda, serra, moenda, fole e sarilho sao parte movel em todos os niveis', () => {\n", """  it('quem guarda sem produzir mostra o que guarda, cada pilha num ponto do modelo', () => {
    const com = (tipo: string, estoque: { entrada: Record<string, number>; saida: Record<string, number> }): PredioCompleto =>
      ({ id: 'x', lado: 0, tipo, gx: 0, gy: 0, estado: 'completo', hp: 1, estoque }) as unknown as PredioCompleto;
    const visto = (p: PredioCompleto): string[] => pilhasDaCasa(p, []).map((q) => `${q.onde}:${q.mercadoria}x${String(q.n)}`);
    expect(visto(com('schoolhouse', { entrada: { gold: 3 }, saida: {} }))).toEqual(['entrada0:goldx3']);
    expect(visto(com('town_hall', { entrada: { gold: 2 }, saida: {} }))).toEqual(['entrada0:goldx2']);
    expect(visto(com('watchtower', { entrada: { stone: 1 }, saida: {} }))).toEqual(['entrada0:stonex1']);
    expect(visto(com('marketplace', { entrada: { timber: 2 }, saida: { gold: 1 } }))).toEqual(['entrada0:timberx2', 'saida0:goldx1']);
    // a arma nao troca de canto quando a de antes acaba
    const cheio = Object.fromEntries(ARMAS_DO_QUARTEL.map((m) => [m, 1]));
    const lugar = (p: PredioCompleto, m: string): string | undefined => pilhasDaCasa(p, []).find((q) => q.mercadoria === m)?.onde;
    const [primeira, ...resto] = ARMAS_DO_QUARTEL as [string, ...string[]];
    for (const m of resto) expect(lugar(com('barracks', { entrada: { ...cheio, [primeira]: 0 }, saida: {} }), m)).toBe(lugar(com('barracks', { entrada: cheio, saida: {} }), m));
    expect(ARMAS_DO_QUARTEL).toHaveLength(11);
    for (const tipo of ['schoolhouse', 'town_hall', 'watchtower', 'marketplace', 'barracks']) {
      const p = com(tipo, { entrada: tipo === 'barracks' ? cheio : { gold: 1 }, saida: {} });
      for (const q of pilhasDaCasa(p, [])) expect(casa(tipo).ancoras[q.onde], `${tipo} ${q.onde}`).toBeDefined();
    }
  });

  it('roda, serra, moenda, fole e sarilho sao parte movel em todos os niveis', () => {
"""),
])
