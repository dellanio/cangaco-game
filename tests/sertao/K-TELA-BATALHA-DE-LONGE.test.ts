// K-TELA-BATALHA-DE-LONGE — com o mapa afastado, a batalha se le por bando; de perto, por homem.
import type { InstancedBufferGeometry, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { gameData } from '../../src/sim/data';
import type { GameState, Unidade } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { corDoBando } from '../../src/three/sertao/cores';
import { diametroNaTela, MIUDO_ENTRE, RECEITA } from '../../src/three/sertao/efeitos/receitas';
import { MARCA } from '../../src/three/sertao/materia/marcas';
import { cobrirAlcance } from '../../src/three/sertao/sinais/alcance';
import { bandosDeLonge, classeDaTropa, CLASSES, DE_LONGE_PX, MEIO_SIMBOLO_PX } from '../../src/three/sertao/sinais/bandos';
import { ameacasDaTropa } from '../../src/three/sertao/sinais/luta';
import { COR_DA_AMEACA } from '../../src/three/sertao/sinais/sinais';
import { campoAberto, campoVazio, com, LESTE, OESTE, soldado } from '../helpers/campo-de-batalha';
import { abrirTela } from './apoio';
import type { Tela } from './apoio';

const base = campoVazio();
const canto = campoAberto(base, 28, 14);
const homem = (id: string, tipo: string, lado: number, dx: number, dy: number, direcao: number = LESTE): Unidade => soldado(id, tipo, lado, canto.gx + dx, canto.gy + dy, direcao);
const fila = (p: string, tipos: readonly string[], lado: number, dx: number): Unidade[] => tipos.map((t, i) => homem(`${p}${i}`, t, lado, dx, 3 + i));
/** Junta cada lista num bando, do jeito que a regra guarda. */
function agrupado(s: GameState, ...bandos: readonly (readonly Unidade[])[]): GameState {
  const novo = step(com(s, ...bandos.flat()), []);
  const g0 = novo.grupos!;
  return { ...novo, grupos: { ...g0, lista: bandos.map((b, i) => ({ ...g0.lista[0]!, id: `teste-${i}`, lado: b[0]!.lado, membros: b.map((u) => u.id) })) } };
}

interface Marca { readonly x: number; readonly z: number; readonly meia: number; readonly cor: readonly number[]; readonly mais: number }
function marcas(t: Tela, tipo: number): Marca[] {
  const achadas: Marca[] = [];
  t.cena.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || !m.visible) return;
    const g = m.geometry as InstancedBufferGeometry;
    const [forma, de, cor, mais] = ['iForma', 'iDe', 'iCor', 'iMais'].map((n) => g.getAttribute(n));
    if (forma === undefined || de === undefined || cor === undefined || mais === undefined) return;
    for (let i = 0; i < g.instanceCount; i += 1) if (forma.getW(i) === tipo) achadas.push({ x: de.getZ(i), z: de.getW(i), meia: forma.getX(i), cor: [cor.getX(i), cor.getY(i), cor.getZ(i)], mais: mais.getX(i) });
  });
  return achadas;
}

describe('K-TELA-BATALHA-DE-LONGE a classe do bando', () => {
  it('cada tropa do jogo tem a sua, e quem nao luta nao tem', () => {
    const de = Object.fromEntries([...gameData.unidades.militares.tipos, ...gameData.unidades.mercenarios.tipos].map((t) => [t.id, classeDaTropa(t.id)]));
    expect(de).toEqual({
      militia: 'lamina', axe_fighter: 'lamina', sword_fighter: 'lamina', barbarian: 'lamina', warrior: 'lamina',
      lance_carrier: 'haste', pikeman: 'haste', rebel: 'haste', bowman: 'tiro', crossbowman: 'tiro', rogue: 'tiro',
      scout: 'cavalo', knight: 'cavalo', vagabond: 'cavalo', priest: null,
    });
    expect(classeDaTropa('serf')).toBeNull();
  });

  it('o bando leva a arma da maioria; com menos de quatro nao leva simbolo', () => {
    const quatro = fila('a', ['pikeman', 'pikeman', 'pikeman', 'militia'], 0, 4);
    const tres = fila('b', ['militia', 'militia', 'militia'], 1, 20);
    expect(bandosDeLonge(agrupado(base, quatro, tres), () => true)).toEqual([{ lado: 0, classe: 'haste', membros: quatro.map((u) => u.id) }]);
  });

  it('do bando meio escondido contam so os que se veem; do escondido, nada', () => {
    const s = agrupado(base, fila('a', ['pikeman', 'pikeman', 'pikeman', 'pikeman', 'pikeman', 'bowman', 'bowman', 'bowman', 'bowman'], 1, 4));
    // a vista: um piqueiro e os quatro do arco
    expect(bandosDeLonge(s, (id) => Number(id.slice(1)) >= 4)).toEqual([{ lado: 1, classe: 'tiro', membros: ['a4', 'a5', 'a6', 'a7', 'a8'] }]);
    expect(bandosDeLonge(s, (id) => Number(id.slice(1)) >= 6)).toEqual([]);
    expect(bandosDeLonge(s, () => false)).toEqual([]);
  });
});

describe('K-TELA-BATALHA-DE-LONGE o simbolo no chao', () => {
  const nossos = fila('a', ['militia', 'militia', 'militia', 'militia'], 0, 4);
  const deles = fila('b', ['knight', 'knight', 'knight', 'knight'], 1, 12).map((u) => ({ ...u, direcao: OESTE }));
  const s = agrupado(base, nossos, deles);
  const abrir = (px: number): Tela => { const t = abrirTela(0, canto.gx + 8, canto.gy + 5, px); t.passo(s); t.quadro(); return t; };

  it('um por bando, no meio dele, na cor do lado e com a forma da classe', () => {
    const t = abrir(22);
    const vistas = marcas(t, MARCA.classe);
    expect(vistas).toHaveLength(2);
    for (const [bando, classe] of [[nossos, 'lamina'], [deles, 'cavalo']] as const) {
      const corpos = bando.map((u) => t.mundo.gente.vivos.get(u.id)!);
      const x = corpos.reduce((n, c) => n + c.x1, 0) / 4; const z = corpos.reduce((n, c) => n + c.z1, 0) / 4;
      const m = vistas.find((v) => Math.abs(v.x - x) < 1e-3 && Math.abs(v.z - z) < 1e-3);
      expect(m, classe).toBeDefined();
      expect(CLASSES[m!.mais]).toBe(classe);
      const cor = corDoBando(bando[0]!.lado);
      [cor.r, cor.g, cor.b].forEach((c, i) => { expect(m!.cor[i]).toBeCloseTo(c, 4); });
    }
  });

  it('tem o mesmo tamanho na tela em qualquer zoom de longe, e no de trabalho nao aparece', () => {
    for (const px of [16, 22, 29]) expect(marcas(abrir(px), MARCA.classe).map((m) => Math.round(m.meia * px))).toEqual([MEIO_SIMBOLO_PX, MEIO_SIMBOLO_PX]);
    for (const px of [DE_LONGE_PX, 44, 80]) expect(marcas(abrir(px), MARCA.classe)).toEqual([]);
  }, 20_000);
});

describe('K-TELA-BATALHA-DE-LONGE o golpe', () => {
  it('de longe o traco miudo some e ficam a fumaca, a poeira e a queda; no trabalho tudo se ve', () => {
    const miudas = ['pancada', 'talho', 'estocada', 'pedrada', 'erro', 'lasca', 'fagulha', 'clarao'] as const;
    for (const n of miudas) { expect(diametroNaTela(RECEITA[n], 22), n).toBe(0); expect(diametroNaTela(RECEITA[n], 44), n).toBeGreaterThan(2); }
    for (const n of ['fumacaDoTiro', 'poeiraDaCarreira', 'poeiraDaQueda'] as const) expect(diametroNaTela(RECEITA[n], 22), n).toBeGreaterThan(12);
    expect(MIUDO_ENTRE[0]).toBe(DE_LONGE_PX);
  });
});

describe('K-TELA-BATALHA-DE-LONGE a ameaca', () => {
  const nosso = homem('bom', 'militia', 0, 10, 7);
  const ler = (quem: Unidade, agressores: readonly string[]): string | null =>
    ameacasDaTropa(com(base, nosso, quem), ['bom'], { unidade: () => true }, new Set(agressores))[0]?.classe ?? null;

  it.each([
    ['o de mao encostado', homem('x', 'militia', 1, 11, 8, OESTE), 'mao'],
    ['o de mao que ja bateu e ficou para tras', homem('x', 'militia', 1, 13, 7, OESTE), null],
    ['o atirador que ja atirou e ainda alcanca', homem('x', 'bowman', 1, 16, 7, LESTE), 'tiro'],
    ['o atirador que ja atirou e saiu do alcance', homem('x', 'bowman', 1, 27, 7, OESTE), null],
    ['o padre, que nao fere', homem('x', 'priest', 1, 11, 7, OESTE), null],
  ] as const)('%s', (_nome, quem, classe) => { expect(ler(quem, ['x'])).toBe(classe); });

  it('a cor nao e a de nenhum bando, nem parente do vermelho', () => {
    const matiz = (c: readonly number[]): number => { const [r, g, b] = c as [number, number, number]; const M = Math.max(r, g, b); const d = M - Math.min(r, g, b); return ((M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360; };
    const longe = (a: number, b: number): number => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
    for (const lado of [0, 1, 2, 3]) { const c = corDoBando(lado); expect(longe(matiz(COR_DA_AMEACA), matiz([c.r, c.g, c.b])), String(lado)).toBeGreaterThan(40); }
    const s = step(com(base, nosso, homem('t', 'bowman', 1, 16, 7, OESTE), homem('m', 'militia', 1, 11, 7, OESTE)), []);
    const t = abrirTela(0, canto.gx + 12, canto.gy + 8);
    t.passo(s); t.quadro({ tropa: ['bom'] });
    const vistas = [...marcas(t, MARCA.atirador), ...marcas(t, MARCA.ferro)];
    expect(vistas).toHaveLength(2);
    for (const m of vistas) COR_DA_AMEACA.forEach((c, i) => { expect(m.cor[i]).toBeCloseTo(c, 4); });
  });
});

describe('K-TELA-BATALHA-DE-LONGE o alcance', () => {
  it('nao passa do que o lado ja descobriu', () => {
    const { largura, altura } = gameData.mapa;
    const quem = [homem('t', 'bowman', 0, 6, 7)]; const beira = canto.gx + 12;
    const [tudo, meio] = [new Uint8Array(largura * altura), new Uint8Array(largura * altura)];
    cobrirAlcance(quem, largura, altura, tudo);
    const caixa = cobrirAlcance(quem, largura, altura, meio, (gx) => gx < beira);
    expect(caixa?.x1).toBe(beira);
    for (let i = 0; i < tudo.length; i += 1) expect(meio[i]).toBe(i % largura < beira ? tudo[i] : 0);
  });
});
