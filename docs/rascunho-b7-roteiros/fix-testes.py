import sys; sys.path.insert(0,'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad')
from ed import ed
T='tests/sertao/K-ARTE-PAISAGEM-DAS-DEZ-FASES.test.ts'
ed(T,[
("import { criarPaisagem, PECAS } from '../../src/three/sertao/mundo/paisagem';\nimport type { Paisagem } from '../../src/three/sertao/mundo/paisagem';\n",
"""import { terrenoDeRender } from '../../src/render/mapa';
import { criarAlturas, POR_CELULA, RECUO_DA_AGUA } from '../../src/three/sertao/mundo/alturas';
import type { Alturas } from '../../src/three/sertao/mundo/alturas';
import { criarPaisagem, PECAS } from '../../src/three/sertao/mundo/paisagem';
import type { Paisagem } from '../../src/three/sertao/mundo/paisagem';
import { penhaDaCelula, PENHAS, SOMBRA_DA_VISTA } from '../../src/three/sertao/mundo/penhas';
import type { Penha } from '../../src/three/sertao/mundo/penhas';
import { projetar } from '../../src/three/sertao/visao/camera';
import { ateOPassoNaPagina } from '../../tools/sertao/espera.mjs';
"""),
("const JOAO_PESSOA = 'fase-09-joao-pessoa';\n","""const tipos: readonly string[] = terrenoDeRender.tipos;
/** O chao desenhado de uma fase, sem abrir o mundo dela. */
function chaoDe(id: string): Alturas {
  const d = dados.get(id)!; const { largura, altura } = d.mapa;
  const codigos = new Uint8Array(largura * altura);
  for (let z = 0; z < altura; z += 1) for (let x = 0; x < largura; x += 1) codigos[z * largura + x] = tipos.indexOf(tipoDoTile(x, z, d) ?? 'terra');
  return criarAlturas(id, codigos, largura, altura, (t) => tipos.indexOf(t));
}
const JOAO_PESSOA = 'fase-09-joao-pessoa';
"""),
("    expect(conferir((p) => { p.fases[JOAO_PESSOA].portao = false; })).toEqual([expect.stringContaining('portao')]);\n","    expect(conferir((p) => { p.fases[JOAO_PESSOA].portao = false; })).toEqual([expect.stringContaining('portao')]);\n    expect(conferir((p) => { p.fases['fase-06-areia'].vico = 1.4; })).toEqual([expect.stringContaining('vico')]);\n"),
("  it('rasteira some debaixo de rua,","""  it('o que boia se apoia no espelho da agua, e o alto do muro corre numa linha so por pano', async () => {
    const { pousos } = await import('../../src/three/sertao/mundo/cenario');
    const mar = chaoDe(CABEDELO); const p = deFase(CABEDELO); const pouso = pousos(p.pecas, mar);
    for (const nome of ['trapiche', 'barcaca']) {
      const s = p.pecas.find((q) => q.peca === nome)!;
      const espelho = mar.nivelDaAgua[Math.round(s.z * POR_CELULA) * mar.nx + Math.round(s.x * POR_CELULA)]! - RECUO_DA_AGUA;
      expect(espelho, nome).toBeGreaterThan(mar.em(s.x, s.z));
      expect(pouso.get(s), nome).toBeCloseTo(espelho, 5);
    }
    for (const id of [JOAO_PESSOA, CABEDELO]) {
      const chao = chaoDe(id); const q = deFase(id); const alto = pousos(q.pecas, chao);
      const panos = new Map<number, number[]>();
      for (const s of q.pecas) if (s.pano >= 0) {
        // o pe do muro desce 1,1 celula: nenhum pedaco do chao do pano fica sem parede
        for (const [x, z] of s.celulas) { const falta = alto.get(s)! - chao.em(x + 0.5, z + 0.5); expect(falta).toBeGreaterThanOrEqual(0); expect(falta).toBeLessThan(1); }
        panos.set(s.pano, [...(panos.get(s.pano) ?? []), alto.get(s)!]);
      }
      expect(panos.size, id).toBeGreaterThan(2);
      for (const alturasDoPano of panos.values()) { expect(new Set(alturasDoPano).size).toBe(1); expect(alturasDoPano.length).toBeLessThanOrEqual(4); }
    }
  });

  it.each(fases)('%s: a penha so nasce na serra sem veio e nao cobre celula de andar', (id) => {
    const d = dados.get(id)!; const { largura, altura } = d.mapa; const chao = chaoDe(id);
    const veios = new Set(Object.values(d.mapa.recursos).flatMap((l) => (l ?? []).map((c) => chave([c[0], c[1]]))));
    const tipo = (x: number, z: number): string => (x < 0 || z < 0 || x >= largura || z >= altura ? 'montanha' : tipoDoTile(x, z, d) ?? 'terra');
    const penhas: Penha[] = []; let serra = 0;
    for (let z = 0; z < altura; z += 1) for (let x = 0; x < largura; x += 1) {
      if (tipo(x, z) === 'montanha') serra += 1;
      const p = penhaDaCelula(x, z, { serra: (a, b) => tipo(a, b) === 'montanha', protegida: (a, b) => !['montanha', 'rocha'].includes(tipo(a, b)) || veios.has(chave([a, b])), em: chao.em });
      if (p === null) continue;
      expect(tipo(x, z)).toBe('montanha'); expect(veios.has(chave([x, z]))).toBe(false);
      penhas.push(p);
    }
    if (serra === 0) { expect(penhas).toEqual([]); return; }
    // a serra tem pedra em pe de verdade, e nao uma aqui e outra ali
    expect(penhas.length / serra).toBeGreaterThan(0.15);
    const vista = { x: largura / 2, z: altura / 2, pxPorCelula: 44, inclinacao: 52, largura: 1920, altura: 1080 };
    const cobertas: string[] = [];
    for (const p of penhas) {
      const { raio, alcance } = PENHAS[p.modelo]!;
      const topo = projetar(vista, p.x, chao.em(p.x, p.z) + (alcance * p.escala) / SOMBRA_DA_VISTA, p.z).y;
      for (let cz = Math.floor(p.z) - 9; cz < Math.floor(p.z); cz += 1) for (let cx = Math.floor(p.x - raio * p.escala); cx <= Math.floor(p.x + raio * p.escala); cx += 1) {
        if (cx < 0 || cz < 0 || cx >= largura || !ehTransponivel(cx, cz, d)) continue;
        if (projetar(vista, cx + 0.5, chao.em(cx + 0.5, cz + 0.92), cz + 0.92).y > topo + 0.5) cobertas.push(`${p.modelo} em ${chave([Math.floor(p.x), Math.floor(p.z)])} cobre ${chave([cx, cz])}`);
      }
    }
    expect(cobertas).toEqual([]);
  });

  it('o modelo da penha cabe na medida que a regra usa, nos tres niveis', async () => {
    const { acervoDoDisco } = await import('./apoio');
    for (const [nome, { raio, alcance }] of Object.entries(PENHAS)) for (const g of acervoDoDisco().plantas.get(nome)!.niveis) {
      const p = g.getAttribute('position'); let longe = 0; let topo = 0;
      for (let i = 0; i < p.count; i += 1) { const r = Math.hypot(p.getX(i), p.getZ(i)); longe = Math.max(longe, r); topo = Math.max(topo, r + SOMBRA_DA_VISTA * (p.getY(i) - 0.10)); }
      expect(longe, nome).toBeLessThanOrEqual(raio * 1.12);
      expect(topo, nome).toBeLessThanOrEqual(alcance);
    }
  });

  it('o brejo de Areia fica verde na estiagem, e a caatinga nao', async () => {
    expect(fases.filter((id) => deFase(id).vico >= 0.9)).toEqual(['fase-06-areia']);
    for (const id of ['fase-01-pianco', 'fase-02-patos', 'fase-03-soledade', 'fase-04-boqueirao', 'fase-05-campina-grande', 'fase-07-itabaiana']) expect(deFase(id).vico, id).toBe(0);
    const verdeNaSeca = async (id: string): Promise<number> => { const t = await abrirFase(id); const tela = t.abrirTela(0, 64, 64); tela.passo(t.estado); tela.mundo.fixarClima(0); tela.quadro(); return tela.mundo.ambiente.uVerde.value; };
    expect(await verdeNaSeca('fase-06-areia')).toBeGreaterThan(0.6);
    expect(await verdeNaSeca('fase-01-pianco')).toBeLessThan(0.2);
  }, 180_000);

  it('peca miuda usa o detalhe da celula: no zoom inicial a saca e saca e o muro tem parapeito', async () => {
    const { nivelDaPeca } = await import('../../src/three/sertao/mundo/cenario');
    const { acervoDoDisco } = await import('./apoio');
    for (const nome of ['saca', 'esteira-de-louca', 'esteira-de-fruta', 'cordao', 'muro', 'muro-gasto', 'muro-gigante', 'muro-fino']) expect([80, 44, 22].map((px) => nivelDaPeca(nome, px, 0)), nome).toEqual([0, 1, 2]);
    expect([80, 44, 22].map((px) => nivelDaPeca('sobrado', px, 0))).toEqual([0, 1, 2]);
    const { cenario } = acervoDoDisco();
    // tres caixas dariam 36 triangulos
    expect(cenario.get('saca')!.niveis[1]!.index!.count / 3).toBeGreaterThan(48);
    for (const nome of ['muro', 'muro-gasto', 'muro-gigante', 'muro-fino', 'quina']) cenario.get(nome)!.niveis.forEach((g, n) => {
      const p = g.getAttribute('position'); let passeio = -1; let beira = -1; const fundo = nome === 'muro-fino' ? 0.4 : 0.8;
      const x0 = nome === 'quina' ? 0.7 : 0.4;
      for (let i = 0; i < p.count; i += 1) {
        if (Math.abs(p.getX(i)) < x0) continue;
        if (Math.abs(p.getZ(i)) > fundo) beira = Math.max(beira, p.getY(i)); else if (Math.abs(p.getZ(i)) < fundo * 0.9) passeio = Math.max(passeio, p.getY(i));
      }
      expect(beira - 0.1, `${nome}, nivel ${String(n)}`).toBeGreaterThan(0.9);
      expect(passeio, `${nome}, nivel ${String(n)}`).toBeGreaterThan(0.8);
    });
  }, 60_000);

  it('o roteiro das fotos reprova quando a partida acaba antes da hora, em vez de esperar para sempre', async () => {
    let tick = 0; let fim: number | null = null;
    const partida = (): { fim: string; tick: number } | undefined => (fim !== null && tick >= fim ? { fim: 'derrota', tick } : undefined);
    vi.stubGlobal('window', {
      __sertao: { estado: () => ({ tick, partida: partida() }), laco: { avancar: (n: number) => { for (let i = 0; i < n && partida() === undefined; i += 1) tick += 1; } } },
      requestAnimationFrame: (f: () => void) => { queueMicrotask(f); },
    });
    try {
      await ateOPassoNaPagina(130);
      expect(tick).toBe(130);
      fim = 150;
      await expect(ateOPassoNaPagina(900)).rejects.toThrow(/passo 150, antes do 900.*derrota/);
    } finally { vi.unstubAllGlobals(); }
  });

  it('rasteira some debaixo de rua,"""),
])
