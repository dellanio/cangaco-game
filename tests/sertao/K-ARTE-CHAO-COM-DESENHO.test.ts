// O chao aberto tem coisa para ver em qualquer lugar dos dez mapas, e nada disso parece obstaculo.
import { readdirSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { FORMAS, criarBeiras } from '../../src/three/sertao/mundo/formas';
import type { FormasDoChao, NomeDaForma } from '../../src/three/sertao/mundo/formas';
import { gravarEvidencia } from '../helpers/evidence';

const fases = readdirSync('data/campanha').filter((f) => /^fase-\d\d-.*\.json$/.test(f)).map((f) => f.replace('.json', ''));
/** O que cabe na tela no zoom de trabalho, em celulas. */
const JANELA = { x: 40, z: 24 } as const;
/** Area que uma forma precisa ter dentro da janela para se ver: a trilha e fina, e conta pelo comprimento. */
const MINIMO: Readonly<Record<NomeDaForma, number>> = { lajedo: 1.5, greta: 1.5, leito: 2, trilha: 1 };

async function abrirFase(id: string) {
  vi.resetModules();
  const sim = await import('../../src/sim/data');
  const fase = await import('../../src/sim/fase');
  sim.usarDadosDaFase(id, fase.dadosDaFase(id));
  const apoio = await import('./apoio');
  const { terrenoDeRender } = await import('../../src/render/mapa');
  const { criarPaisagem } = await import('../../src/three/sertao/mundo/paisagem');
  const { codigos, tipos } = terrenoDeRender; const { largura, altura } = sim.gameData.mapa;
  const codigo = (t: string): number => (tipos as readonly string[]).indexOf(t);
  const em = (x: number, z: number): number => codigos[z * largura + x]!;
  const paisagem = criarPaisagem(id, (x, z) => x >= 0 && z >= 0 && x < largura && z < altura && em(x, z) === codigo('rocha'));
  const { origemDoSorteio } = await import('../../src/sim/caatinga');
  return { ...apoio, origem: origemDoSorteio('tree'), estado: fase.criarFase(id, sim.gameData), dados: sim.gameData, codigos, codigo, em, paisagem, largura, altura };
}

/** Soma acumulada: a area de uma janela em quatro leituras. */
function acumular(largura: number, altura: number, valor: (x: number, z: number) => number): (x: number, z: number) => number {
  const s = new Float64Array((largura + 1) * (altura + 1)); const l = largura + 1;
  for (let z = 0; z < altura; z += 1) for (let x = 0; x < largura; x += 1) s[(z + 1) * l + x + 1] = valor(x, z) + s[z * l + x + 1]! + s[(z + 1) * l + x]! - s[z * l + x]!;
  return (x, z) => s[(z + JANELA.z) * l + x + JANELA.x]! - s[z * l + x + JANELA.x]! - s[(z + JANELA.z) * l + x]! + s[z * l + x]!;
}
const areaNaCelula = (f: FormasDoChao, tipo: NomeDaForma, gx: number, gz: number): number => {
  let n = 0;
  for (let j = 0; j < 6; j += 1) for (let i = 0; i < 6; i += 1) if (f.distancia(tipo, gx + (i + 0.5) / 6, gz + (j + 0.5) / 6) < 0) n += 1;
  return n / 36;
};

describe('K-ARTE-CHAO-COM-DESENHO', () => {
  it.each(fases)('%s: tres formas ou mais em toda tela de chao aberto, e nenhuma em cima do que a regra desenha', async (id) => {
    const t = await abrirFase(id); const { largura, altura } = t;
    const tela = t.abrirTela(1, 40, 40);
    const formas = tela.mundo.formas;
    const recurso = new Set(Object.keys(t.estado.recursos ?? {}));
    const peca = new Set(t.paisagem.pecas.flatMap((p) => p.celulas.map(([x, z]) => z * largura + x)));
    const batida = (x: number, z: number): boolean => t.paisagem.batidos.some((b) => x + 1 > b.x0 && x < b.x1 && z + 1 > b.z0 && z < b.z1);
    const aberta = (x: number, z: number): boolean => [t.codigo('grama'), t.codigo('areia')].includes(t.em(x, z)) && !peca.has(z * largura + x) && !batida(x, z) && !recurso.has(`${String(x)},${String(z)}`);
    const livres = acumular(largura, altura, (x, z) => (aberta(x, z) ? 1 : 0));
    const areas = FORMAS.map((tipo) => acumular(largura, altura, (x, z) => (recurso.has(`${String(x)},${String(z)}`) ? 0 : areaNaCelula(formas, tipo, x, z))));
    let janelas = 0; let pior = 4; const pobres: string[] = [];
    // o mapa da fase comeca na origem: no mundo deslocado, o capim que vem antes nao e de fase nenhuma
    for (let z = t.origem.gy; z + JANELA.z <= altura; z += 2) for (let x = t.origem.gx; x + JANELA.x <= largura; x += 2) {
      if (livres(x, z) < 0.6 * JANELA.x * JANELA.z) continue;
      janelas += 1;
      const n = FORMAS.filter((tipo, i) => areas[i]!(x, z) >= MINIMO[tipo]).length;
      pior = Math.min(pior, n);
      if (n < 3) pobres.push(`${String(x)},${String(z)}: ${String(n)}`);
    }
    gravarEvidencia(`K-ARTE-CHAO-COM-DESENHO-${id}`, { janelas, pior, formas: formas.lista.length });
    expect(janelas).toBeGreaterThan(20);
    expect(pobres).toEqual([]);
    // rocha, serra, agua e terra boa ficam como a regra as pinta
    const porCima: string[] = [];
    for (let z = 0; z < altura; z += 1) for (let x = 0; x < largura; x += 1) if (![t.codigo('grama'), t.codigo('areia')].includes(t.em(x, z)) || peca.has(z * largura + x)) for (const tipo of FORMAS) if (areaNaCelula(formas, tipo, x, z) > 0.15) porCima.push(`${tipo} em ${String(x)},${String(z)}`);
    expect(porCima).toEqual([]);
  });

  it('o lugar manda, e nao o estado: duas partidas em horas diferentes tem o mesmo chao, sem peca nova na tela', async () => {
    const t = await abrirFase('fase-05-campina-grande');
    const a = t.abrirTela(1, 40, 40); const b = t.abrirTela(2, 90, 90);
    b.passo({ ...t.estado, tick: 9000 }); b.quadro();
    const pontos = (x: typeof a): Buffer => Buffer.from(x.mundo.formas.textura.image.data as unknown as Uint8Array);
    expect(pontos(a).equals(pontos(b))).toBe(true);
    expect(b.mundo.formas.lista).toEqual(a.mundo.formas.lista);
  });

  it('o capim nao nasce no lajedo, no barro gretado, no leito nem na trilha', async () => {
    const t = await abrirFase('fase-05-campina-grande');
    const { criarFormas } = await import('../../src/three/sertao/mundo/formas');
    const f = criarFormas(40, 24, () => 2);
    for (const forma of f.lista) { const [x, z] = forma.nos[Math.floor(forma.nos.length / 2)]!; expect(f.pelado(x, z), `${forma.tipo} em ${String(x)},${String(z)}`).toBe(true); }
    expect(new Set(f.lista.map((x) => x.tipo)).size).toBe(4);
    const { visao, mundo, passo, quadro } = t.abrirTela(1, 64, 63, 60);
    passo(t.estado); quadro();
    expect(visao.descoberto.some((x) => x === 1)).toBe(true);
    const fora = mundo.vegetacao.capins().filter(([x, z]) => mundo.formas.pelado(x, z));
    expect(mundo.vegetacao.capins().length).toBeGreaterThan(50);
    expect(fora).toEqual([]);
  });

  it.each(['fase-01-pianco', 'fase-02-patos', 'fase-05-campina-grande', 'fase-08-santa-rita', 'fase-10-cabedelo'])('%s: a areia e a terra boa ficam onde a regra manda, sem quina nem beira reta', async (id) => {
    const t = await abrirFase(id); const { largura, altura } = t;
    const b = criarBeiras(t.codigos, largura, altura, t.codigo, [], t.origem);
    for (const [qual, terreno] of [['areia', 'areia'], ['barro', 'campoArado']] as const) {
      let dentro = 0; let total = 0; let invade = 0;
      for (let z = 1; z + 1 < altura; z += 1) for (let x = 1; x + 1 < largura; x += 1) {
        const aqui = b.distancia(qual, x + 0.5, z + 0.5) < 0.1;
        if (t.em(x, z) === t.codigo(terreno)) { total += 1; if (aqui) dentro += 1; }
        else if (aqui && t.em(x, z) !== t.codigo('agua') && [-1, 0, 1].every((dz) => [-1, 0, 1].every((dx) => t.em(x + dx, z + dz) !== t.codigo(terreno)))) invade += 1;
      }
      if (total < 100) continue;
      expect(dentro / total, qual).toBeGreaterThan(0.85);
      expect(invade / total, qual).toBeLessThan(0.02);
      // a beira anda: nenhum trecho corre reto por tres celulas, e quase nenhum por duas. Pelo quadrado da regra seria a beira toda
      let reta = 0; let onde = ''; let beira = 0; let retos = 0;
      const beiraEm = (x: number, z: number, deitada: boolean): number => {
        const d = (n: number): number => (deitada ? b.distancia(qual, x, z + n) : b.distancia(qual, x + n, z));
        for (let n = -0.75; n < 0.75; n += 0.25) if ((d(n) < 0) !== (d(n + 0.25) < 0)) return n;
        return Number.NaN;
      };
      for (const deitada of [true, false]) for (let l = 2; l + 2 < (deitada ? altura : largura); l += 1) {
        let igual = 0; let antes = Number.NaN;
        for (let k = 1; k < (deitada ? largura : altura) - 1; k += 0.25) {
          // debaixo da agua ninguem ve a beira da areia
          const molhada = t.em(Math.floor(deitada ? k : l), Math.floor(deitada ? l : k)) === t.codigo('agua');
          const n = molhada ? Number.NaN : deitada ? beiraEm(k, l, true) : beiraEm(l, k, false);
          if (!Number.isNaN(n)) beira += 0.25;
          igual = n === antes ? igual + 0.25 : 0; antes = n;
          if (igual >= 2) retos += igual === 2 ? 2 : 0.25;
          if (igual > reta) { reta = igual; onde = `${deitada ? 'linha' : 'coluna'} ${String(l)} em ${String(k)}`; }
        }
      }
      expect(reta, `${qual} reta na ${onde}`).toBeLessThan(3);
      expect(retos / beira, qual).toBeLessThan(0.02);
    }
  });
});
