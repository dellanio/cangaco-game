// K-ARTE-MIRA-NO-ALVO — a arma aponta para onde o tiro vai, e o fogo sai da boca dela. So desenho: a regra continua em oito direcoes.
import type { InstancedBufferGeometry, Mesh, Scene } from 'three';
import { describe, expect, it } from 'vitest';
import type { GameState } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { lerGolpes } from '../../src/three/sertao/efeitos/golpes';
import type { Golpe } from '../../src/three/sertao/efeitos/golpes';
import { JEITO } from '../../src/three/sertao/efeitos/particulas';
import { andar, nascer } from '../../src/three/sertao/gente/corpo';
import type { Corpo } from '../../src/three/sertao/gente/corpo';
import { giroDaDirecao, gestoDaUnidade } from '../../src/three/sertao/gente/gesto';
import { MISTURADA, tropasFrenteAFrente } from '../helpers/batalha-ate-o-fim';
import { gravarEvidencia } from '../helpers/evidence';
import { abrirTela, acervoDoDisco } from './apoio';
import { abrirEsqueleto, distancia, OSSO } from './esqueleto';
import type { Ponto } from './esqueleto';

const GRAUS = 180 / Math.PI;
const e = abrirEsqueleto(acervoDoDisco().poses.pe);
/** A boca do bacamarte na malha em repouso: o fim do cano, ao longo da arma. */
const BOCA_DO_CANO = 0.5;
const naArma = (osso: number, quanto: number): Ponto => { const [x, y, z] = e.pivo(osso); return [x, y + quanto, z]; };
/** O angulo entre dois rumos no chao, em graus, de 0 a 180. */
function entre(ax: number, az: number, bx: number, bz: number): number {
  return Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) * GRAUS;
}

interface Marca { readonly x: number; readonly y: number; readonly z: number; readonly nasceu: number; readonly jeito: number; readonly cor: readonly number[] }
function marcas(cena: Scene): Marca[] {
  const lista: Marca[] = [];
  cena.traverse((o) => {
    const g = (o as Mesh).geometry as InstancedBufferGeometry | undefined;
    const [onde, forma, cor] = [g?.getAttribute('iOnde'), g?.getAttribute('iForma'), g?.getAttribute('iCor')];
    if (g?.getAttribute('iRumo') === undefined || onde === undefined || forma === undefined || cor === undefined) return;
    for (let i = 0; i < onde.count; i += 1) if (onde.getW(i) > -1e5) lista.push({ x: onde.getX(i), y: onde.getY(i), z: onde.getZ(i), nasceu: onde.getW(i), jeito: forma.getZ(i), cor: [cor.getX(i), cor.getY(i), cor.getZ(i)] });
  });
  return lista;
}
/** De onde saem os projeteis que nasceram neste passo. */
function saidas(cena: Scene): Ponto[] {
  const lista: Ponto[] = [];
  cena.traverse((o) => {
    const g = (o as Mesh).geometry as InstancedBufferGeometry | undefined;
    const de = g?.getAttribute('iDe');
    if (g?.getAttribute('iRastro') === undefined || de === undefined) return;
    for (let i = 0; i < g.instanceCount; i += 1) if (de.getW(i) === 0) lista.push([de.getX(i), de.getY(i), de.getZ(i)]);
  });
  return lista;
}
const perto = (p: Ponto, lista: readonly Ponto[]): number => Math.min(Infinity, ...lista.map((q) => distancia(p, q)));

function lutar(passos: number, ver: (golpes: readonly Golpe[], tela: ReturnType<typeof abrirTela>, s: GameState) => void): void {
  let s: GameState = step(tropasFrenteAFrente(60, MISTURADA), []);
  const doLado = (l: number): string[] => s.unidades.ordem.filter((id) => s.unidades.porId[id]!.lado === l);
  s = step(s, [0, 1].map((l) => ({ type: 'AttackUnit' as const, unidades: doLado(l), alvo: doLado(1 - l)[0]!, lado: l })));
  const todos = s.unidades.ordem.map((id) => s.unidades.porId[id]!);
  const t = abrirTela(0, todos.reduce((n, u) => n + u.gx, 0) / todos.length, todos.reduce((n, u) => n + u.gy, 0) / todos.length);
  t.passo(s); t.quadro();
  for (let i = 0; i < passos; i += 1) { const antes = s; s = step(s, []); t.passo(s); ver(lerGolpes(antes, s), t, s); t.quadro(); }
}

describe('K-ARTE-MIRA-NO-ALVO', () => {
  it('60 contra 60: todo tiro sai no rumo da arma, e o fogo e a bala saem da boca dela', () => {
    const erro: Record<string, number[]> = { virote: [], flecha: [] };
    const longe = { clarao: [] as number[], bala: [] as number[] };
    lutar(400, (golpes, t, s) => {
      const novas = marcas(t.cena).filter((m) => m.jeito === JEITO.estrela && Math.abs(m.nasceu - t.mundo.ambiente.uTempo.value) < 1e-3).map((m): Ponto => [m.x, m.y, m.z]);
      const balas = saidas(t.cena);
      for (const g of golpes) {
        const c = t.mundo.gente.vivos.get(g.de);
        const alvo = s.unidades.porId[g.de]?.fsmData.alvoUnidade;
        if (g.tipo !== 'disparo' || c === undefined || alvo === undefined || !t.visao.unidade(alvo)) continue;
        if (g.arma === 'virote') {
          const [mao, boca] = [e.noCorpo(c, 1, OSSO.arma, naArma(OSSO.arma, 0)), e.noCorpo(c, 1, OSSO.arma, naArma(OSSO.arma, BOCA_DO_CANO))];
          const chao = t.mundo.alturas.em(g.x, g.z); const naBoca: Ponto = [boca[0], boca[1] + chao, boca[2]];
          erro['virote']!.push(entre(boca[0] - mao[0], boca[2] - mao[2], g.dx, g.dz));
          longe.clarao.push(perto(naBoca, novas)); longe.bala.push(perto(naBoca, balas));
        } else if (g.arma === 'flecha') {
          const mao = e.noCorpo(c, 1, OSSO.arma2, naArma(OSSO.arma2, 0));
          erro['flecha']!.push(entre(mao[0] - c.x1, mao[2] - c.z1, g.dx, g.dz));
        }
      }
    });
    const maior = (l: readonly number[]): number => Number(Math.max(...l).toFixed(3));
    gravarEvidencia('K-ARTE-MIRA-NO-ALVO', { tiros: { virote: erro['virote']!.length, flecha: erro['flecha']!.length }, piorErroEmGraus: { virote: maior(erro['virote']!), flecha: maior(erro['flecha']!) }, piorDistanciaDaBoca: { clarao: maior(longe.clarao), bala: maior(longe.bala) } });
    expect(erro['virote']!.length).toBeGreaterThan(100);
    expect(erro['flecha']!.length).toBeGreaterThan(100);
    expect(maior(erro['virote']!)).toBeLessThanOrEqual(10);
    expect(maior(erro['flecha']!)).toBeLessThanOrEqual(15);
    expect(maior(longe.clarao)).toBeLessThanOrEqual(0.08);
    expect(maior(longe.bala)).toBeLessThanOrEqual(0.08);
  }, 60_000);

  it('o alvo no escuro nao vira o corpo, e sem alvo ele olha para onde a regra manda', () => {
    const s = step(tropasFrenteAFrente(20, MISTURADA), []);
    const id = s.unidades.ordem.find((i) => s.unidades.porId[i]!.tipo === 'crossbowman')!;
    const u = s.unidades.porId[id]!;
    const alvo = s.unidades.ordem.map((i) => s.unidades.porId[i]!).find((o) => o.lado !== u.lado && o.gx !== u.gx && o.gy !== u.gy && Math.abs(o.gx - u.gx) !== Math.abs(o.gy - u.gy))!;
    const mirando = { ...u, fsm: 'atirando', fsmData: { alvoUnidade: alvo.id, recarga: 5 } };
    const regra = giroDaDirecao(u.direcao ?? 4);
    expect(gestoDaUnidade(s, mirando, true, () => true).giro).toBeCloseTo(Math.atan2(alvo.gx - u.gx, alvo.gy - u.gy), 6);
    expect(gestoDaUnidade(s, mirando, true, () => false).giro).toBe(regra);
    expect(gestoDaUnidade(s, { ...u, fsm: 'ocioso', fsmData: {} }, true, () => true).giro).toBe(regra);
  });

  it('erro e acerto de arma de mao nao se confundem: o erro fica junto de quem bateu, em cor fria', () => {
    let erros = 0;
    lutar(400, (golpes, t) => {
      const novas = marcas(t.cena).filter((m) => Math.abs(m.nasceu - t.mundo.ambiente.uTempo.value) < 1e-3);
      for (const g of golpes) {
        if (g.tipo !== 'erro' || g.arma !== 'corpo') continue;
        const c = t.mundo.gente.vivos.get(g.de);
        if (c === undefined) continue;
        const arcos = novas.filter((m) => m.jeito === JEITO.arco);
        const meu = arcos.filter((m) => Math.hypot(m.x - c.x1, m.z - c.z1) <= 0.5);
        expect(meu.length).toBeGreaterThan(0);
        expect(Math.max(...meu.map((m) => Math.hypot(m.x - g.x, m.z - g.z)))).toBeGreaterThanOrEqual(0.4);
        for (const m of arcos) expect(m.cor[2]! / m.cor[0]!).toBeGreaterThan(0.8);
        erros += 1;
      }
      for (const m of novas) if (m.jeito === JEITO.talho || m.jeito === JEITO.estocada) expect(m.cor[2]! / m.cor[0]!).toBeLessThan(0.5);
    });
    expect(erros).toBeGreaterThan(20);
  }, 60_000);

  it('o galope levanta poeira em todo passo, sem buraco na trilha', () => {
    const s = step(tropasFrenteAFrente(20, MISTURADA), []);
    const id = s.unidades.ordem.find((i) => s.unidades.porId[i]!.tipo === 'scout')!;
    const u = s.unidades.porId[id]!;
    const t = abrirTela(0, u.gx, u.gy);
    t.mundo.efeitos.poeiraDePasso = false;
    const clipes = acervoDoDisco().poses.montado.clipes;
    t.passo(s); t.quadro();
    const c = t.mundo.gente.vivos.get(id) as Corpo;
    let semPoeira = 0;
    for (let i = 0; i < 20; i += 1) {
      // o corpo corre no desenho, sem mandar na regra: so a trilha interessa
      const x = u.gx + 0.5 + i * 0.4;
      Object.assign(c, nascer(id, 'scout', u.lado, 'montado', 'monta', { clipe: null, recarga: null, x, z: u.gy + 0.5, giro: Math.PI / 2, carga: null, ferramenta: true }, clipes));
      andar(c, { clipe: null, recarga: null, x: x + 0.4, z: u.gy + 0.5, giro: Math.PI / 2, carga: null, ferramenta: true }, clipes, 10, false);
      const antes = t.mundo.efeitos.particulas.nascidas;
      t.mundo.efeitos.sincronizar(s, { ...s, events: [] }, t.visao, []);
      if (t.mundo.efeitos.particulas.nascidas === antes) semPoeira += 1;
    }
    expect(semPoeira).toBe(0);
  });
});
