// A feira e a capital se mexem sem inventar gente: bicho que baixa a cabeca, galinha que cisca, pano no vento e fumaca de fogao. So
// enfeite: nao pisa em nada, nao entra em conta nenhuma, e o lado local so ve o que esta vendo agora.
import { describe, expect, it, vi } from 'vitest';
import { hashDoEstado } from '../../src/sim/hash-do-estado';
import { dadosDaFase } from '../../src/sim/fase';
import { ehTransponivel, tipoDoTile } from '../../src/sim/mapa';
import { ANDAR, andarDaParte } from '../../src/three/sertao/materia/familia-de-pecas';
import { criarPaisagem, PECAS } from '../../src/three/sertao/mundo/paisagem';
import { andarDoBicho, BICHOS } from '../../src/three/sertao/mundo/bichos';
import { comCalma, ENFEITE } from '../../src/three/sertao/nucleo/perfil';
import { recursos } from './apoio';

const K = Number(process.env['CANGACO_TRANSLADO_K'] ?? 0);
const FEIRA = 'fase-05-campina-grande';
const CAPITAL = 'fase-09-joao-pessoa';
/** As duas cenas da regua: centro e pontos por celula. */
const CENAS = { [FEIRA]: [64 + K, 63 + K, 60], [CAPITAL]: [78 + K, 70 + K, 22] } as const;
const deFase = (id: string) => { const d = dadosDaFase(id); return criarPaisagem(id, (x, z) => tipoDoTile(x, z, d) === 'rocha'); };

async function abrirFase(id: string) {
  vi.resetModules();
  const sim = await import('../../src/sim/data');
  const fase = await import('../../src/sim/fase');
  sim.usarDadosDaFase(id, fase.dadosDaFase(id));
  const apoio = await import('./apoio');
  const estado = fase.criarFase(id, sim.gameData);
  const { descoberto: _nevoa, ...aberto } = estado;
  return { ...apoio, estado, aberto: aberto as typeof estado };
}

describe('K-ARTE-FEIRA-EM-MOVIMENTO', () => {
  it('o bicho baixa a cabeca e levanta, a galinha anda aos pulos perto de onde mora, e tudo se repete igual', () => {
    for (const nome of Object.keys(BICHOS)) {
      const serie = Array.from({ length: 400 }, (_, i) => andarDoBicho(nome, 10.5, 20.5, i * 0.1));
      expect(serie, nome).toEqual(Array.from({ length: 400 }, (_, i) => andarDoBicho(nome, 10.5, 20.5, i * 0.1)));
      expect(Math.min(...serie.map((s) => s.cabeca)), nome).toBeLessThan(0.15);
      expect(Math.max(...serie.map((s) => s.cabeca)), nome).toBeGreaterThan(0.85);
      // zero e o bicho parado: quem se mexe nunca passa por ele, senao o rabo para no meio
      expect(Math.min(...serie.map((s) => s.cabeca)), nome).toBeGreaterThan(0);
      // nada de salto: entre dois quadros a cabeca nao pula, e o corpo tambem nao
      for (let i = 1; i < serie.length; i += 1) {
        expect(Math.abs(serie[i]!.cabeca - serie[i - 1]!.cabeca), nome).toBeLessThan(0.7);
        expect(Math.hypot(serie[i]!.dx - serie[i - 1]!.dx, serie[i]!.dz - serie[i - 1]!.dz), nome).toBeLessThan(0.2);
      }
    }
    const g = Array.from({ length: 600 }, (_, i) => andarDoBicho('galinha', 10.5, 20.5, i * 0.1));
    expect(Math.max(...g.map((s) => Math.hypot(s.dx, s.dz)))).toBeGreaterThan(0.15);
    // a casa dela e a celula: nunca sai
    for (const s of g) { expect(Math.abs(s.dx)).toBeLessThan(0.5); expect(Math.abs(s.dz)).toBeLessThan(0.5); expect(s.dy).toBeGreaterThanOrEqual(0); }
    expect(Math.max(...g.map((s) => s.dy))).toBeGreaterThan(0.02);
    // cada um no seu tempo
    expect(andarDoBicho('jumento', 10.5, 20.5, 3).cabeca).not.toBeCloseTo(andarDoBicho('jumento', 14.5, 22.5, 3).cabeca, 2);
  });

  it('cabeca, rabo e pano sao partes que o vertice mexe, em todo nivel de detalhe em que aparecem', async () => {
    const { acervoDoDisco } = await import('./apoio');
    const { cenario, predios } = acervoDoDisco();
    const andares = (m: { partes: Readonly<Record<string, Parameters<typeof andarDaParte>[0]>> }): number[] => Object.values(m.partes).map(andarDaParte);
    for (const nome of Object.keys(BICHOS)) expect(andares(cenario.get(nome)!), nome).toContain(ANDAR.cabeca);
    expect(andares(cenario.get('jumento')!)).toContain(ANDAR.rabo);
    expect(andares(cenario.get('cabras-de-feira')!).filter((a) => a === ANDAR.cabeca || a === ANDAR.outraCabeca)).toHaveLength(2);
    expect(andares(cenario.get('meia-morada')!)).toContain(ANDAR.pendura);
    expect(andares(predios.get('marketplace')!).filter((a) => a === ANDAR.toldo)).toHaveLength(4);
    expect(andares(predios.get('marketplace')!)).toContain(ANDAR.pendura);
    const temParte = (m: { niveis: readonly { getAttribute(n: string): { count: number; getX(i: number): number } }[] }, nivel: number, parte: number): boolean => {
      const a = m.niveis[nivel]!.getAttribute('aMarca'); for (let i = 0; i < a.count; i += 1) if (Math.round(a.getX(i)) === parte) return true; return false;
    };
    for (const nivel of [0, 1, 2]) {
      expect(temParte(cenario.get('jumento')! as never, nivel, 1), `jumento ${String(nivel)}`).toBe(true);
      expect(temParte(cenario.get('meia-morada')! as never, nivel, 1), `varal ${String(nivel)}`).toBe(true);
      expect(temParte(predios.get('marketplace')! as never, nivel, 1), `toldo ${String(nivel)}`).toBe(true);
    }
    expect(cenario.get('tacho-no-fogo')!.ancoras['fumaca']).toBeDefined();
  });

  it('as duas fases tem bicho solto que nao pisa em nada, sempre no mesmo lugar', () => {
    for (const id of [FEIRA, CAPITAL]) {
      const p = deFase(id); const d = dadosDaFase(id);
      expect(p.pecas).toEqual(deFase(id).pecas);
      const bichos = p.pecas.filter((s) => s.peca in BICHOS);
      expect(bichos.filter((s) => s.peca === 'galinha').length, id).toBeGreaterThanOrEqual(6);
      expect(new Set(bichos.map((s) => s.peca)).size, id).toBeGreaterThanOrEqual(3);
      for (const s of bichos) {
        expect(PECAS[s.peca]!.rasteira, s.peca).toBe(true);
        for (const [x, z] of s.celulas) { expect(ehTransponivel(x, z, d), `${s.peca} em ${String(x)},${String(z)}`).toBe(true); expect(['agua', 'rocha']).not.toContain(tipoDoTile(x, z, d)); }
      }
    }
    expect(deFase(FEIRA).pecas.filter((s) => s.peca === 'tacho-no-fogo').length).toBeGreaterThanOrEqual(1);
    const casas = deFase(CAPITAL).pecas.filter((s) => PECAS[s.peca]!.fogao === true);
    const acesas = casas.filter((s) => s.acesa === true).length;
    expect(acesas).toBeGreaterThan(casas.length * 0.2); expect(acesas).toBeLessThan(casas.length * 0.6);
  });

  it.each([FEIRA, CAPITAL])('%s: a cena tem vida a vista, so onde se ve agora, e nenhum corpo que o estado nao tenha', async (id) => {
    const { abrirTela, aberto, estado } = await abrirFase(id);
    const antes = hashDoEstado(aberto); const [x, z, px] = CENAS[id as keyof typeof CENAS];
    const t = abrirTela(0, x, z, px);
    t.passo(aberto); t.mundo.enfeitar(ENFEITE.alto); t.quadro();
    const v = { ...t.mundo.cenario.vida };
    expect(v.bichos).toBeGreaterThanOrEqual(6); expect(v.fumacas).toBeGreaterThanOrEqual(1);
    if (id === CAPITAL) { expect(v.varais).toBeGreaterThanOrEqual(2); expect(v.fumacas).toBeGreaterThanOrEqual(3); expect(v.bichos + v.fumacas + v.varais).toBeGreaterThanOrEqual(12); }
    // a fumaca sai mesmo: a camada de efeitos recebe particula
    const nascidas = t.mundo.efeitos.particulas.nascidas;
    for (let i = 0; i < 20; i += 1) t.quadro();
    expect(t.mundo.efeitos.particulas.nascidas).toBeGreaterThan(nascidas);
    // corpos desenhados = unidades do estado
    expect(new Set(t.mundo.gente.vivos.keys())).toEqual(new Set(Object.keys(aberto.unidades.porId)));
    expect(hashDoEstado(aberto)).toBe(antes);
    // calma e perfil leve: a peca fica, o movimento e a fumaca saem
    for (const e of [ENFEITE.leve, comCalma(ENFEITE.alto, true)]) {
      t.mundo.enfeitar(e); t.quadro();
      expect(t.mundo.cenario.vida.bichos).toBe(v.bichos); expect(t.mundo.cenario.vida.andando).toBe(0); expect(t.mundo.cenario.vida.fumacas).toBe(0);
    }
    // com nevoa, bicho e fumaca so onde ha olho agora
    const n = abrirTela(0, x, z, px); n.passo(estado); n.mundo.enfeitar(ENFEITE.alto); n.quadro();
    for (const s of n.mundo.cenario.aVista()) expect(s.celulas.some(([a, b]) => n.visao.vejo(a, b)), s.peca).toBe(true);
    if (id === CAPITAL) expect(n.mundo.cenario.vida.bichos).toBeLessThan(v.bichos);
  }, 60_000);

  it('a banca da Feira tem monte com volume nos tres niveis, dentro do limite', () => {
    const r = recursos.find((q) => q.id === 'predios/marketplace') as unknown as { triangulos: number[] };
    expect(r.triangulos[0]).toBeLessThanOrEqual(5000); expect(r.triangulos[1]).toBeLessThanOrEqual(1200); expect(r.triangulos[2]).toBeLessThanOrEqual(200);
  });
});
