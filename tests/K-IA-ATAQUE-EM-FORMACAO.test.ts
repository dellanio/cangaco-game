/**
 * K-IA-ATAQUE-EM-FORMACAO — a tropa da IA e das ondas junta-se, avanca em formacao e so entao luta. Aceite no BUILD_PLAN.md
 * (Fase K, bloco B2). As tres dificuldades estao em K-IA-DIFICULDADES-LADO-A-LADO.longo.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { passoDaDirecao, distanciaEmTiles } from '../src/sim/combate';
import type { GameData } from '../src/sim/data/types';
import { criarFase, dadosDaFase } from '../src/sim/fase';
import { classeDeTropa, disposicao } from '../src/sim/grupos';
import { carregar, salvar } from '../src/sim/save';
import type { AtaqueEmFormacao, GameState, GrupoMilitar, Unidade } from '../src/sim/state';
import { FSM_ATACANDO, mandarAtacarPredio } from '../src/sim/systems/cerco';
import { FSM_LUTANDO } from '../src/sim/systems/combate';
import { step } from '../src/sim/tick';
import { gravarEvidencia } from './helpers/evidence';

const FASE = 'fase-04-boqueirao';
const dados: GameData = dadosDaFase(FASE);
const ondas = dados.campanha.fases.find((f) => f.id === FASE)?.ondas ?? [];
const numeros = dados.combate.ataqueDaIA;

/** A fase no passo em que a onda `n` nasce, sem as outras e sem tropa do jogador no caminho. */
function naOnda(n: number): { readonly s: GameState; readonly tropa: readonly string[] } {
  const s0 = criarFase(FASE, dados);
  const fase = s0.fase as NonNullable<GameState['fase']>;
  const s = step({ ...s0, fase: { ...fase, ondasDisparadas: n, inicio: s0.tick + 1 - (ondas[n]?.tick ?? 0) } }, [], dados);
  return { s, tropa: s.fase?.tropasDasOndas ?? [] };
}
type Tile = { readonly gx: number; readonly gy: number };
const ataqueDe = (s: GameState): AtaqueEmFormacao | undefined => s.grupos?.ataques?.[0];
const vivos = (s: GameState, ids: readonly string[]): Unidade[] => ids.flatMap((id) => s.unidades.porId[id] ?? []);
const encosta = (u: Unidade): boolean => u.fsm === FSM_LUTANDO || u.fsm === FSM_ATACANDO;
const daFrente = (u: Unidade): boolean => ['corpoACorpo', 'antiCavalo'].includes(classeDeTropa(u.tipo, dados));
/** Quem luta de corpo, a pe ou montado: no ataque solto e a cavalaria que chega primeiro, e sozinha. */
const deCorpo = (u: Unidade): boolean => daFrente(u) || classeDeTropa(u.tipo, dados) === 'montado';
const espalhados = (us: readonly Unidade[]): number => Math.max(0, ...us.flatMap((a) => us.map((b) => distanciaEmTiles(a, b))));

/** Anda ate o primeiro homem da tropa encostar em alguem (ou num predio). */
function ateEncostar(s0: GameState, tropa: readonly string[], teto = 3000): { readonly s: GameState; readonly direcao: number; readonly aVista: GameState; readonly parados: readonly { readonly s: GameState; readonly direcao: number }[] } {
  let s = s0;
  let aVista = s0;
  let direcao = 0;
  const parados: { readonly s: GameState; readonly direcao: number }[] = [];
  for (let i = 0; i < teto; i += 1) {
    const solto = ataqueDe(s)?.solto;
    if (solto === undefined) {
      aVista = s;
      direcao = s.grupos?.lista.find((g) => g.membros.includes(tropa[0] ?? ''))?.direcao ?? direcao;
      if (ataqueDe(s) !== undefined && vivos(s, tropa).every((u) => u.fsm === 'ocioso')) parados.push({ s, direcao });
    }
    s = step(s, [], dados);
    if (vivos(s, tropa).some(encosta)) return { s, direcao, aVista, parados };
  }
  throw new Error('a tropa nunca encostou');
}

describe('K-IA-ATAQUE-EM-FORMACAO', () => {
  it('a onda nasce com o ataque marcado: os bandos por classe, a reuniao antes do alvo, e a marcha ate ela', () => {
    const { s, tropa } = naOnda(5);
    const ataque = ataqueDe(s) as AtaqueEmFormacao;
    const bandos = ataque.bandos.map((id) => s.grupos?.lista.find((g) => g.id === id) as GrupoMilitar);
    expect(bandos.flatMap((g) => g.membros).sort()).toEqual([...tropa].sort());
    expect(new Set(bandos.map((g) => g.classe)).size).toBe(bandos.length);
    expect(s.predios.porId[ataque.predio ?? '']?.lado).not.toBe(ataque.lado);
    expect(ataque.paradas.length).toBeGreaterThan(1);
    expect(vivos(s, tropa).every((u) => u.fsm === 'marchando' || u.fsm === 'ocioso')).toBe(true);
    const lugares = disposicao(bandos);
    bandos.forEach((g, i) => {
      if (g.classe === 'distancia') expect(lugares[i]?.atras).toBeGreaterThan(0);
      if (g.classe === 'montado') expect(lugares[i]).toMatchObject({ atras: 0 });
    });
  });

  it('no passo em que o primeiro encosta: a frente junta, quem atira atras dela, a cavalaria de lado', () => {
    const tabela = [4, 5].map((n) => {
      const { s: s0, tropa } = naOnda(n);
      const { s, direcao, aVista, parados } = ateEncostar(s0, tropa);
      const eixo = (d: number): { adiante: (t: Tile) => number; deLado: (t: Tile) => number } => {
        const [fx, fy] = passoDaDirecao(d);
        return { adiante: (t) => t.gx * fx + t.gy * fy, deLado: (t) => t.gx * -fy + t.gy * fx };
      };
      const { adiante, deLado } = eixo(direcao);
      /** O lugar de cada um na formacao: onde esta parado, ou para onde marcha. Entre duas paradas quem contorna uma arvore sai da fila. */
      const lugar = (u: Unidade): Tile => u.fsmData.caminho?.at(-1) ?? u;
      const frente = vivos(s, tropa).filter(daFrente);
      const atiradores = vivos(s, tropa).filter((u) => classeDeTropa(u.tipo, dados) === 'distancia');
      // antes: a mesma onda, com a ordem direta ao predio
      const antes = { ...s0, grupos: { ...(s0.grupos as NonNullable<GameState['grupos']>), ataques: [] } };
      const direto = ateEncostar(mandarAtacarPredio(antes, tropa, ataqueDe(s0)?.predio ?? '', dados), tropa);
      const [agora, solta] = [s, direto.s].map((x) => espalhados(vivos(x, tropa).filter(deCorpo))) as [number, number];
      expect(agora, `onda ${String(n)}`).toBeLessThan(solta);
      const primeiraLinha = Math.max(...frente.map(adiante));
      for (const u of atiradores) expect(adiante(u), `${u.id} na onda ${String(n)}`).toBeLessThan(primeiraLinha);
      // a cavalaria: fora da largura da infantaria, no ultimo passo em formacao
      const emFormacao = vivos(aVista, tropa);
      const largura = emFormacao.filter(daFrente).map((u) => deLado(lugar(u)));
      for (const u of emFormacao.filter((x) => classeDeTropa(x.tipo, dados) === 'montado')) {
        expect(deLado(lugar(u)) > Math.max(...largura) || deLado(lugar(u)) < Math.min(...largura), `${u.id} na onda ${String(n)}`).toBe(true);
      }
      // e com todos parados no lugar, onde cada um esta de fato: a frente, quem atira atras dela, a cavalaria de lado e na linha da frente
      expect(parados.length, `onda ${String(n)}`).toBeGreaterThan(0);
      for (const p of parados) {
        const e = eixo(p.direcao);
        const daqui = vivos(p.s, tropa);
        const linha = Math.max(...daqui.filter(daFrente).map(e.adiante));
        const lados = daqui.filter(daFrente).map(e.deLado);
        for (const u of daqui.filter((x) => !daFrente(x))) {
          const montado = classeDeTropa(u.tipo, dados) === 'montado';
          expect(montado ? e.deLado(u) > Math.max(...lados) || e.deLado(u) < Math.min(...lados) : e.adiante(u) < linha, `${u.id} no passo ${String(p.s.tick)}, onda ${String(n)}`).toBe(true);
          if (montado) expect(e.adiante(u), `${u.id} no passo ${String(p.s.tick)}`).toBeLessThanOrEqual(linha);
        }
      }
      return { onda: n, emFormacao: agora, solta, soInfantaria: { emFormacao: espalhados(frente), solta: espalhados(vivos(direto.s, tropa).filter(daFrente)) } };
    });
    gravarEvidencia('K-IA-ATAQUE-EM-FORMACAO', { fase: FASE, tabela });
  });

  it('a parada seguinte so sai com todos no lugar, ou depois do prazo', () => {
    const { s: s0, tropa } = naOnda(4);
    let s = s0;
    const saidas: { readonly juntos: boolean; readonly espera: number }[] = [];
    let chegou: number | null = null;
    for (let i = 0; i < 2500 && ataqueDe(s) !== undefined && ataqueDe(s)?.solto === undefined; i += 1) {
      const antes = s;
      s = step(s, [], dados);
      if ((ataqueDe(antes)?.parada ?? 0) !== (ataqueDe(s)?.parada ?? 0)) {
        saidas.push({ juntos: vivos(antes, tropa).every((u) => u.fsm !== 'marchando'), espera: chegou === null ? 0 : s.tick - chegou });
        chegou = null;
      } else {
        chegou = ataqueDe(s)?.chegou ?? null;
      }
    }
    expect(saidas.length).toBeGreaterThan(0);
    for (const x of saidas) expect(x.juntos || x.espera >= numeros.ticksDePrazo).toBe(true);
  });

  it('atacada no caminho, a tropa se solta e luta; quem espera para atacar nao volta a guarnecer', () => {
    const { s: s0, tropa } = naOnda(4);
    let s = s0;
    for (let i = 0; i < 40; i += 1) s = step(s, [], dados);
    const lider = s.unidades.porId[tropa[0] ?? ''] as Unidade;
    const intruso: Unidade = { ...lider, id: 'intruso', lado: 0, gx: lider.gx + 1, gy: lider.gy, fsm: 'ocioso', fsmData: {}, hp: 9999 } as Unidade;
    s = { ...s, unidades: { porId: { ...s.unidades.porId, intruso }, ordem: [...s.unidades.ordem, 'intruso'] } };
    let soltou = false;
    for (let i = 0; i < 60 && !soltou; i += 1) {
      s = step(s, [], dados);
      soltou = ataqueDe(s)?.solto !== undefined;
    }
    expect(soltou).toBe(true);
    const guarnecidos = new Set(Object.values(s.ia ?? {}).flatMap((ia) => ia.posicoes.flatMap((p) => p.membros)));
    expect(tropa.filter((id) => guarnecidos.has(id))).toEqual([]);
  });

  it('salvar e carregar no meio do avanco nao muda o ataque', () => {
    const { s: s0 } = naOnda(5);
    const andar = (s: GameState, n: number): GameState => { let a = s; for (let i = 0; i < n; i += 1) a = step(a, [], dados); return a; };
    const meio = andar(s0, 60);
    expect(ataqueDe(meio)).toBeDefined();
    expect(salvar(andar(carregar(salvar(meio)), 200))).toBe(salvar(andar(meio, 200)));
  });

  it('morto o ultimo homem, o ataque acaba', () => {
    const { s, tropa } = naOnda(4);
    const mortos = new Set(tropa);
    const sem = { ...s, unidades: { porId: Object.fromEntries(Object.entries(s.unidades.porId).filter(([id]) => !mortos.has(id))), ordem: s.unidades.ordem.filter((id) => !mortos.has(id)) } };
    let a: GameState = sem;
    for (let i = 0; i < 20; i += 1) a = step(a, [], dados);
    expect(a.grupos?.ataques).toBeUndefined();
  });
});
