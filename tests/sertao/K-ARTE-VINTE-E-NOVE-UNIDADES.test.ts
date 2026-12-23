// K-ARTE-VINTE-E-NOVE-UNIDADES — o movimento medido no esqueleto que o jogo carrega: pe que nao escorrega, arma presa a mao,
// cavaleiro na sela e nenhuma pose que salte.
import { describe, expect, it } from 'vitest';
import unidades from '../../data/units.json';
import type { ComandoComLado } from '../../src/sim/commands';
import { step } from '../../src/sim/tick';
import type { Corpo } from '../../src/three/sertao/gente/corpo';
import type { Clipe } from '../../src/three/sertao/gente/poses';
import { camadaDe } from '../../src/three/sertao/materia/texturas';
import { gravarEvidencia } from '../helpers/evidence';
import { MISTURADA, tropasFrenteAFrente } from '../helpers/batalha-ate-o-fim';
import { abrirTela, acervoDoDisco } from './apoio';
import { abrirEsqueleto, distancia, OSSO } from './esqueleto';
import type { Esqueleto, Ponto } from './esqueleto';

const acervo = acervoDoDisco();
const FAMILIA = { pe: abrirEsqueleto(acervo.poses.pe), montado: abrirEsqueleto(acervo.poses.montado) } as const;
type Familia = keyof typeof FAMILIA;
const clipesDe = (f: Familia): [string, Clipe][] => Object.entries(acervo.poses[f].clipes);
/** A sela no cavalo em repouso (`SELA` de poses.py mais o quadril), nos eixos da tela. */
const SELA: Ponto = [0, 0.84, -0.02];

/** Os vertices da sola (ou do casco) da malha de perto: os que so aquele osso move, no nivel do chao. */
function sola(tipo: string, osso: number): Ponto[] {
  const g = acervo.gente.get(tipo)!.niveis[0]!;
  const [pos, ossos] = [g.attributes['position']!, g.attributes['aOssos']!];
  const pontos: Ponto[] = [];
  for (let i = 0; i < pos.count; i += 1) if (ossos.getX(i) === osso && ossos.getZ(i) > 0.99) pontos.push([pos.getX(i), pos.getY(i), pos.getZ(i)]);
  const baixo = Math.min(...pontos.map((p) => p[1]));
  return pontos.filter((p) => p[1] < baixo + 0.01);
}

/** Quanto o ponto mais parado do pe andou no chao em cada apoio, e que parte da volta o pe passou apoiado. */
function escorregao(e: Esqueleto, clipe: Clipe, osso: number, pontos: readonly Ponto[]): { readonly pior: number; readonly apoiado: number } {
  const n = clipe.quadros * 4;
  const onde = Array.from({ length: n + 1 }, (_, i) => pontos.map((p) => { const [x, y, z] = e.noClipe(clipe, i / n, osso, p); return [x, y, z + (i / n) * clipe.passada!] as const; }));
  const chao = Math.min(...onde.flat().map((p) => p[1])) + 0.012;
  let [pior, soma, apoiado] = [0, 0, 0];
  for (let i = 1; i <= n; i += 1) {
    const noChao = pontos.flatMap((_, k) => { const [a, b] = [onde[i - 1]![k]!, onde[i]![k]!]; return a[1] < chao && b[1] < chao ? [Math.hypot(b[0] - a[0], b[2] - a[2])] : []; });
    if (noChao.length === 0) { soma = 0; continue; }
    apoiado += 1 / n; soma += Math.min(...noChao); pior = Math.max(pior, soma);
  }
  return { pior, apoiado };
}

describe('K-ARTE-VINTE-E-NOVE-UNIDADES o elenco', () => {
  const todos = [...unidades.civis.tipos, ...unidades.militares.tipos, ...unidades.mercenarios.tipos].map((t) => t.id);
  it('as 29 tem modelo proprio, nos tres niveis, dentro do teto', () => {
    expect(todos).toHaveLength(29);
    for (const id of todos) {
      const m = acervo.gente.get(id);
      expect(m, id).toBeDefined();
      const tri = m!.niveis.map((g) => g.index!.count / 3);
      const teto = m!.familia === 'montado' ? [3200, 900, 450] : [1800, 600, 300];
      expect(tri, id).toHaveLength(3);
      tri.forEach((t, i) => { expect(t, `${id} nivel ${String(i)}`).toBeLessThanOrEqual(teto[i]!); });
    }
  });

  it('palha e chapeu de civil, couro de aba virada e de militar, em todo nivel de detalhe (GDD 9.5)', () => {
    /** Quantos vertices presos a cabeca usam a materia pedida. */
    const naCabeca = (id: string, nivel: number, camada: number): number => {
      const g = acervo.gente.get(id)!.niveis[nivel]!;
      const [dados, ossos] = [g.attributes['aDados']!, g.attributes['aOssos']!];
      let n = 0;
      for (let i = 0; i < dados.count; i += 1) if (ossos.getX(i) === OSSO.cabeca && Math.round(dados.getX(i)) === camada) n += 1;
      return n;
    };
    for (const nivel of [0, 1, 2]) {
      for (const { id } of unidades.civis.tipos) expect(naCabeca(id, nivel, camadaDe('palha')), `${id} nivel ${String(nivel)}`).toBeGreaterThan(0);
      for (const { id } of unidades.militares.tipos) expect(naCabeca(id, nivel, camadaDe('couro')), `${id} nivel ${String(nivel)}`).toBeGreaterThan(0);
      for (const { id } of [...unidades.militares.tipos, ...unidades.mercenarios.tipos]) expect(naCabeca(id, nivel, camadaDe('palha')), `${id} nivel ${String(nivel)}: parece civil`).toBe(0);
    }
  });
});

describe('K-ARTE-VINTE-E-NOVE-UNIDADES o movimento', () => {
  it('o pe de apoio nao escorrega, em nenhuma andadura', () => {
    const medidas: Record<string, { pior: number; apoiado: number }> = {};
    for (const f of ['pe', 'montado'] as const) for (const [nome, clipe] of clipesDe(f)) {
      if (clipe.passada === undefined) continue;
      for (const osso of f === 'pe' ? [OSSO.peD, OSSO.peE] : OSSO.cascos) {
        const m = escorregao(FAMILIA[f], clipe, osso, sola(f === 'pe' ? 'militia' : 'knight', osso));
        medidas[`${nome} osso ${String(osso)}`] = { pior: Number(m.pior.toFixed(4)), apoiado: Number(m.apoiado.toFixed(3)) };
      }
    }
    gravarEvidencia('K-ARTE-VINTE-E-NOVE-UNIDADES', { escorregaoPorApoio: medidas });
    expect(Object.keys(medidas).length).toBeGreaterThan(20);
    for (const [nome, m] of Object.entries(medidas)) {
      expect(m.pior, nome).toBeLessThan(0.06);
      expect(m.apoiado, `${nome}: o pe tem de tocar o chao`).toBeGreaterThan(0.12);
    }
  });

  it('a arma fica na mao e o cavaleiro na sela, em todo quadro de todo clipe', () => {
    for (const f of ['pe', 'montado'] as const) {
      const e = FAMILIA[f];
      for (const [nome, clipe] of clipesDe(f)) for (let i = 0; i <= clipe.quadros * 2; i += 1) {
        const t = Math.min(i / (clipe.quadros * 2), 0.99999);
        const em = (osso: number, p: Ponto = e.pivo(osso)): Ponto => e.noClipe(clipe, t, osso, p);
        expect(distancia(em(OSSO.arma), em(OSSO.maoD)), `${nome} ${t.toFixed(2)}: arma`).toBeLessThan(0.006);
        expect(distancia(em(OSSO.arma2), em(OSSO.maoE)), `${nome} ${t.toFixed(2)}: arma da esquerda`).toBeLessThan(0.006);
        if (f === 'montado') expect(distancia(em(OSSO.quadril), em(OSSO.lombo, SELA)), `${nome} ${t.toFixed(2)}: sela`).toBeLessThan(nome === 'monta.cair' ? 0.12 : 0.06);
      }
    }
  });

  it('nenhum osso salta entre dois quadros vizinhos, nem na emenda do laco', () => {
    /** Graus por segundo: o braco no golpe mais seco, e a ponta da arma. */
    const LIMITE = { corpo: 1100, arma: 2200 };
    for (const f of ['pe', 'montado'] as const) {
      const e = FAMILIA[f];
      for (const [nome, clipe] of clipesDe(f)) for (let osso = 0; osso < acervo.poses[f].ossos; osso += 1) {
        const linhas = Array.from({ length: clipe.quadros + 1 }, (_, i) => e.linha(clipe.de + i, osso));
        if (clipe.laco) expect(Math.max(...linhas[0]!.map((v, k) => Math.abs(v - linhas.at(-1)![k]!))), `${nome} osso ${String(osso)}: a volta nao fecha`).toBeLessThan(2e-3);
        let maior = 0;
        for (let i = 1; i < linhas.length; i += 1) {
          const [a, b] = [linhas[i - 1]!, linhas[i]!];
          const traco = [0, 1, 2, 4, 5, 6, 8, 9, 10].reduce((s, k) => s + a[k]! * b[k]!, 0);
          maior = Math.max(maior, Math.acos(Math.min(1, Math.max(-1, (traco - 1) / 2))) * (180 / Math.PI));
        }
        const limite = osso === OSSO.arma || osso === OSSO.arma2 ? LIMITE.arma : LIMITE.corpo;
        expect(maior / (clipe.segundos / clipe.quadros), `${nome} osso ${String(osso)}`).toBeLessThan(limite);
      }
    }
  });

  it('numa batalha inteira, o fim de um passo e o comeco do outro: nem golpe, nem pancada, nem queda faz o corpo pular', () => {
    let s = step(tropasFrenteAFrente(18, MISTURADA), []);
    const doLado = (lado: number): string[] => s.unidades.ordem.filter((id) => s.unidades.porId[id]!.lado === lado);
    const meio = s.unidades.porId[doLado(0)[0]!]!;
    const tela = abrirTela(0, meio.gx, meio.gy);
    tela.passo(s);
    const { gente } = tela.mundo;
    const olhar: readonly (readonly [string, number, Ponto])[] = [['mao', OSSO.maoD, [-0.176, 0.405, 0]], ['cabeca', OSSO.cabeca, [0, 0.85, 0]], ['pe', OSSO.peD, [-0.062, 0, 0]], ['arma', OSSO.arma, [-0.176, 0.8, 0]]];
    const lugares = (c: Corpo, fracao: number): Ponto[] => olhar.map(([, osso, p]) => FAMILIA[c.familia].noCorpo(c, fracao, osso, p));
    const nomes = new Set<string>();
    let conferidos = 0; let queda = 0;
    let pior = { quanto: 0, quem: '' };
    let golpes = 0;
    for (let t = 0; t < 360; t += 1) {
      const antes = new Map<Corpo, { fim: Ponto[]; nome: string }>();
      for (const c of [...gente.vivos.values(), ...gente.mortos.map((m) => m.corpo)]) antes.set(c, { fim: lugares(c, 1), nome: c.nome });
      const ordens: ComandoComLado[] = t > 0 ? [] : [0, 1].map((lado) => ({ type: 'AttackUnit', unidades: doLado(lado), alvo: doLado(1 - lado)[0]!, lado }));
      s = step(s, ordens);
      tela.passo(s);
      const mortos = new Set(gente.mortos.map((m) => m.corpo));
      for (const c of [...gente.vivos.values(), ...mortos]) {
        const a = antes.get(c);
        if (a === undefined) continue;
        nomes.add(c.nome); conferidos += 1; if (mortos.has(c)) queda += 1;
        // no passo em que a regra bate, a arma da malha chega ao golpe do clipe
        if (c.nome.endsWith('.atacar') && c.desdeOGolpe === 0 && c.peso0 >= 1 && !mortos.has(c)) {
          golpes += 1;
          const n = c.clipe.golpes ?? 1;
          const fora = ((c.fase1 - c.clipe.golpe!) * n) % 1;
          expect(Math.min(Math.abs(fora), 1 - Math.abs(fora)), `passo ${String(s.tick)}: ${c.tipo} bate fora do golpe`).toBeLessThan(1e-6);
        }
        lugares(c, 0).forEach((p, i) => {
          const d = distancia(p, a.fim[i]!);
          if (d > pior.quanto) pior = { quanto: d, quem: `passo ${String(s.tick)}: ${c.tipo} ${olhar[i]![0]}, de ${a.nome} para ${c.nome} (reacao ${String(c.reacao)})` };
        });
      }
    }
    expect(conferidos).toBeGreaterThan(5000);
    expect(queda).toBeGreaterThan(200);
    expect(golpes).toBeGreaterThan(200);
    for (const acao of ['atacar', 'cair', 'parado']) expect([...nomes].some((n) => n.endsWith(`.${acao}`)), acao).toBe(true);
    expect(pior.quanto, pior.quem).toBeLessThan(0.03);
  }, 60_000);
});
