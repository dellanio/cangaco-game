import sys,os; sys.path.insert(0,'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad')
from ed import ed
os.chdir(sys.argv[1])
ed('tools/shots/K-TELA-ROTEIRO-DA-CAMPANHA.js',[
("""  await capturar('ancoradouro');
""","""  // aceite 11: a placa do lugar, por cima da nevoa, com o jogo parado; troca de lugar e some sozinha
  const placa = () => ver(() => { const p = window.document.querySelector('[data-placa-do-lugar]'); if (p === null || p.hidden) return null; const r = p.getBoundingClientRect(); return { nome: p.textContent, x: r.left + r.width / 2, pe: r.bottom }; });
  const fincada = await placa();
  afirmar(fincada?.nome === 'Ancoradouro' && Math.abs(fincada.x - naTela.x) < 4 && Math.abs(fincada.pe - naTela.y) < 4, `a placa do ancoradouro finca no ponto dele: ${JSON.stringify(fincada)} em ${JSON.stringify(naTela)}`);
  await capturar('ancoradouro');
  await apertar('#objetivos-da-fase [title*="Forte"]');
  await espera(100);
  afirmar((await placa())?.nome === 'Forte', 'outro lugar troca a placa');
  await espera(6500);
  afirmar(await placa() === null, 'a placa some sozinha');
  await apertar('#objetivos-da-fase [title*="Ancoradouro"]');
"""),
("""  const derrota = await texto('#fim-de-partida');
""","""  const derrota = await texto('#fim-de-partida');
  afirmar(await texto('#fala-no-canto') === null, 'aceite 12: com a partida acabada, a fala do canto some');
""")])
ed('tests/sertao/K-TELA-ROTEIRO-DA-CAMPANHA.test.ts',[
("import { describe, expect, it } from 'vitest';","import { describe, expect, it, vi } from 'vitest';"),
("import { textoDoFim } from '../../src/ui/fim-de-partida';\n","import { montarPlacaDoLugar, PLACA_DO_LUGAR_MS } from '../../src/three/sertao/interface/etiqueta';\nimport { textoDoFim } from '../../src/ui/fim-de-partida';\n"),
("  it('aceite 9: a linha de texto","""  it('aceite 11: a placa do lugar fica o tempo de ler, troca com o lugar e sai com a partida', () => {
    const folha = (): Record<string, unknown> => ({ style: {}, dataset: {}, hidden: false, textContent: '', offsetWidth: 100, offsetHeight: 40, append: () => undefined, appendChild: (f: unknown) => f, setAttribute: () => undefined });
    vi.stubGlobal('document', { createElement: folha });
    try {
      const placa = montarPlacaDoLugar(folha() as unknown as HTMLElement);
      const onde = (x: number, z: number): { x: number; y: number } => ({ x: x * 10, y: z * 10 });
      expect(placa.nome).toBeNull();
      placa.fincar({ nome: 'Forte', gx: 4, gy: 5 }, 1000);
      placa.quadro(1000 + PLACA_DO_LUGAR_MS, onde);
      expect(placa.nome).toBe('Forte');
      placa.fincar({ nome: 'Ancoradouro', gx: 9, gy: 9 }, 5000);
      placa.quadro(1001 + PLACA_DO_LUGAR_MS, onde);
      expect(placa.nome).toBe('Ancoradouro');
      placa.quadro(5001 + PLACA_DO_LUGAR_MS, onde);
      expect(placa.nome).toBeNull();
      placa.fincar({ nome: 'Forte', gx: 4, gy: 5 }, 9000);
      placa.apagar();
      expect(placa.nome).toBeNull();
    } finally { vi.unstubAllGlobals(); }
  });

  it('aceite 9: a linha de texto""")])
