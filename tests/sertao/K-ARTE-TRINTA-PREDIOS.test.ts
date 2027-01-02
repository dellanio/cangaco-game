// As trinta casas, lidas do disco: o catalogo inteiro, a porta livre, as pecas que andam, e a silhueta de cada uma no tamanho em
// que o jogo a desenha. Duas casas do mesmo lote com o mesmo contorno sao a mesma casa para quem joga de longe.
import { describe, expect, it } from 'vitest';
import type { BufferAttribute, BufferGeometry } from 'three';
import { gameData } from '../../src/sim/data';
import type { PredioCompleto } from '../../src/sim/state';
import { ALTO_TIPICO } from '../../src/three/sertao/predios/camada';
import { ARMAS_DO_QUARTEL, BICHOS, encaixe, NO_ARMAZEM, pilhasDaCasa, pontoPadrao } from '../../src/three/sertao/predios/estoque';
import { ANDAR, andarDaParte } from '../../src/three/sertao/materia/familia-de-pecas';
import type { Modelo } from '../../src/three/sertao/materia/glb';
import { DEGRAUS, nivelDeDetalhe } from '../../src/three/sertao/nucleo/detalhe';
import { INCLINACAO_INICIAL } from '../../src/three/sertao/visao/camera';
import { gravarEvidencia } from '../helpers/evidence';
import { acervoDoDisco, recursos } from './apoio';

const acervo = acervoDoDisco();
const attr = (g: BufferGeometry, nome: string): BufferAttribute => g.getAttribute(nome) as BufferAttribute;
const loteDe = (id: string): readonly number[] => gameData.predios.find((p) => p.id === id)!.tamanho;
const casa = (id: string): Modelo => { const m = acervo.predios.get(id); if (m === undefined) throw new Error(`sem modelo de ${id}`); return m; };
/** Peca de casa pronta e inteira: fora o andaime, o marco da obra e o entulho. */
const dePe = (dados: BufferAttribute, i: number): boolean => dados.getY(i) > 0 && dados.getY(i) <= 1 && dados.getZ(i) >= 1 && dados.getW(i) > 0;

/** Quem tem peca que anda, qual e ela, e como anda. O numero e o da parte no modelo (`tools/sertao/blender`). */
const ANDA: Readonly<Record<string, readonly [number, string, number]>> = {
  mill: [1, 'roda', ANDAR.giraDeFrente], sawmill: [1, 'serra', ANDAR.giraDeFrente], wineyard: [2, 'moenda', ANDAR.giraDeitada],
  iron_smithy: [2, 'fole', ANDAR.fole], metallurgists: [2, 'fole', ANDAR.fole],
  gold_mine: [1, 'roldana', ANDAR.giraDeFrente], iron_mine: [1, 'roldana', ANDAR.giraDeFrente], coal_mine: [3, 'sarilho', ANDAR.giraDeLado],
};

/** O pano que o vento mexe, e nao o oficio: so a Feira tem. */
const PANO: Readonly<Record<string, Readonly<Record<string, string>>>> = { marketplace: { 1: 'toldo', 2: 'toldo', 3: 'toldo', 4: 'toldo', 5: 'pendura' } };

interface Vulto { readonly w: number; readonly h: number; readonly cheio: Uint8Array }
const SENO = Math.sin((INCLINACAO_INICIAL * Math.PI) / 180);
const COSSENO = Math.cos((INCLINACAO_INICIAL * Math.PI) / 180);
/** O contorno preenchido do modelo na camera do jogo, com o lote sempre no mesmo lugar do papel. */
function vulto(m: Modelo, px: number): Vulto {
  const g = m.niveis[nivelDeDetalhe(ALTO_TIPICO * px, 0, DEGRAUS.predio)]!;
  const [largo, fundo] = m.lote!;
  const w = Math.ceil((largo + 2) * px); const h = Math.ceil((fundo * SENO + 4) * px);
  const cheio = new Uint8Array(w * h);
  const p = attr(g, 'position'); const d = attr(g, 'aDados'); const ix = g.index!;
  const tela = (i: number): [number, number] => [(p.getX(i) + largo / 2 + 1) * px, (p.getZ(i) * SENO - p.getY(i) * COSSENO + fundo * SENO * 0.5 + 3) * px];
  for (let k = 0; k < ix.count; k += 3) {
    if (!dePe(d, ix.getX(k))) continue;
    const [a, b, c] = [tela(ix.getX(k)), tela(ix.getX(k + 1)), tela(ix.getX(k + 2))];
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-6) continue;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y < Math.min(h, Math.ceil(Math.max(a[1], b[1], c[1]))); y += 1) {
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x < Math.min(w, Math.ceil(Math.max(a[0], b[0], c[0]))); x += 1) {
        const [qx, qy] = [x + 0.5, y + 0.5];
        const u = ((b[0] - qx) * (c[1] - qy) - (b[1] - qy) * (c[0] - qx)) / area;
        const v = ((c[0] - qx) * (a[1] - qy) - (c[1] - qy) * (a[0] - qx)) / area;
        if (u >= 0 && v >= 0 && u + v <= 1) cheio[y * w + x] = 1;
      }
    }
  }
  return { w, h, cheio };
}
/** Area em comum sobre area somada. */
function parecidas(a: Vulto, b: Vulto): number {
  let comum = 0; let soma = 0;
  for (let i = 0; i < a.cheio.length; i += 1) { if (a.cheio[i] === 1 && b.cheio[i] === 1) comum += 1; if (a.cheio[i] === 1 || b.cheio[i] === 1) soma += 1; }
  return comum / soma;
}

/** Cada mercadoria que o jogo pode por em cada ponto da casa, lida da propria regra das pilhas com a gaveta cheia. */
function oQueCabeVer(id: string): (readonly [string, string])[] {
  const tudo = gameData.economia.mercadorias;
  const pares: (readonly [string, string])[] = [['obra0', 'timber'], ['obra1', 'stone']];
  // o armazem guarda de tudo em qualquer vaga, e a feira troca de tudo em qualquer banca
  if (id === 'storehouse') return [...pares, ...[0, 1, 2, 3].flatMap((i) => tudo.map((m) => [`estoque${String(i)}`, m] as const))];
  if (id === 'marketplace') return [...pares, ...['entrada', 'saida'].flatMap((l) => [0, 1, 2].flatMap((i) => tudo.map((m) => [`${l}${String(i)}`, m] as const)))];
  const guarda: Readonly<Record<string, readonly string[]>> = { schoolhouse: ['gold'], town_hall: ['gold'], watchtower: ['stone'], church: [], reservoir: [] };
  const cheia = Object.fromEntries((guarda[id] ?? tudo).map((m) => [m, 5]));
  const p = { id: 'x', lado: 0, tipo: id, gx: 0, gy: 0, estado: 'completo', hp: 1, estoque: { entrada: cheia, saida: guarda[id] === undefined ? cheia : {} } } as unknown as PredioCompleto;
  return [...pares, ...pilhasDaCasa(p, []).map((q) => [q.onde, q.mercadoria] as const)];
}

describe('K-ARTE-TRINTA-PREDIOS', () => {
  it('o catalogo inteiro tem casa propria, com script e hash; nada sobra', () => {
    const ids = gameData.predios.map((p) => p.id).sort();
    expect(ids).toHaveLength(30);
    expect([...acervo.predios.keys()].sort()).toEqual(ids);
    const doManifesto = recursos.filter((r) => r.grupo === 'predios' && r.arquivo.endsWith('.glb'));
    expect(doManifesto.map((r) => r.nome).sort()).toEqual(ids);
    expect(new Set(doManifesto.map((r) => r.sha256)).size).toBe(30);
    for (const r of doManifesto) expect((r as { script?: string }).script, r.nome).toMatch(/^tools\/sertao\/blender\//);
  });

  it('da porta para fora nada tapa a passagem, na altura de quem entra', () => {
    const tapadas: string[] = [];
    for (const [id, m] of acervo.predios) {
      const porta = m.ancoras['porta']!;
      const sul = m.lote![1] / 2;
      const g = m.niveis[0]!; const p = attr(g, 'position'); const d = attr(g, 'aDados'); const ix = g.index!;
      // soleira e degrau passam por baixo; a verga e o alpendre, por cima
      const naPassagem = (x: number, y: number, z: number): boolean => Math.abs(x - porta.x) < 0.17 && z > porta.z + 0.12 && z < sul && y > 0.16 && y < 0.85;
      busca: for (let k = 0; k < ix.count; k += 3) {
        const [a, b, c] = [ix.getX(k), ix.getX(k + 1), ix.getX(k + 2)] as const;
        if (!dePe(d, a)) continue;
        const lado = (i: number, j: number): number => Math.hypot(p.getX(i) - p.getX(j), p.getY(i) - p.getY(j), p.getZ(i) - p.getZ(j));
        const n = Math.max(1, Math.ceil(Math.max(lado(a, b), lado(b, c), lado(c, a)) / 0.06));
        for (let i = 0; i <= n; i += 1) for (let j = 0; j <= n - i; j += 1) {
          const [u, v] = [i / n, j / n]; const w = 1 - u - v;
          const em = (f: (q: number) => number): number => f(a) * u + f(b) * v + f(c) * w;
          const [x, y, z] = [em((q) => p.getX(q)), em((q) => p.getY(q)), em((q) => p.getZ(q))];
          if (naPassagem(x, y, z)) { tapadas.push(`${id}: ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`); break busca; }
        }
      }
    }
    expect(tapadas).toEqual([]);
  });

  it('as pilhas ficam dentro do lote e deixam a porta livre, com qualquer mercadoria da casa', () => {
    const medida = new Map([...acervo.mercadorias].map(([id, m]) => { const g = m.niveis[0]!; g.computeBoundingBox(); const b = g.boundingBox!; return [id, { largo: b.max.x - b.min.x, fundo: b.max.z - b.min.z }] as const; }));
    const erros: string[] = [];
    let conferidas = 0;
    for (const [id, m] of acervo.predios) {
      const [largo, fundo] = loteDe(id) as [number, number];
      const porta = m.ancoras['porta']!;
      for (const [nome, q] of oQueCabeVer(id)) {
        const c = m.ancoras[nome] ?? pontoPadrao(nome, largo, fundo);
        const peca = medida.get(q)!; const bicho = BICHOS.has(q);
        const naObra = nome.startsWith('obra');
        const inteira = id === 'storehouse' ? NO_ARMAZEM : 1;
        const e = encaixe(c, peca, bicho, inteira, [largo, fundo], naObra ? undefined : porta);
        const meia = (e.fileira * peca.largo * e.escala * 1.04) / 2;
        conferidas += 1;
        if (Math.abs(e.x) + meia > largo / 2 + 0.121 || Math.abs(e.z) + (peca.fundo * e.escala) / 2 > fundo / 2 + 0.061) erros.push(`${id} ${nome} ${q} sai do lote`);
        // a pilha da obra some quando a casa fica pronta: a porta ainda nem existe
        if (!naObra && c.y < 0.5 && e.z > porta.z && Math.abs(e.x - porta.x) < meia + 0.129) erros.push(`${id} ${nome} ${q} na frente da porta`);
        // encolhida demais ela deixa de ser a mesma peca
        if (e.escala < inteira * 0.6) erros.push(`${id} ${nome} ${q} encolhida a ${e.escala.toFixed(2)}`);
        if (Math.hypot(e.x - c.x, e.z - c.z) > 0.3) erros.push(`${id} ${nome} ${q} longe do ponto dela`);
      }
    }
    expect(conferidas).toBeGreaterThan(100);
    expect(erros).toEqual([]);
  });

  it('quem guarda sem produzir mostra o que guarda, cada pilha num ponto do modelo', () => {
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
    for (const [id, [parte, nome, andar]] of Object.entries(ANDA)) {
      const p = casa(id).partes[String(parte)]!;
      expect(p.nome, id).toBe(nome);
      expect(andarDaParte(p), `${id}: ${nome}`).toBe(andar);
      casa(id).niveis.forEach((g, n) => {
        const marca = attr(g, 'aMarca');
        let pontos = 0;
        for (let i = 0; i < marca.count; i += 1) if (marca.getX(i) === parte) pontos += 1;
        expect(pontos, `${id}: ${nome} no nivel ${String(n)}`).toBeGreaterThan(5);
      });
    }
  });

  it('nenhuma parte fica sem jeito de andar, e so a bandeira ondula', () => {
    const civis: Readonly<Record<string, keyof typeof ANDAR>> = {
      barracks: 'alvo',
      storehouse: 'caixa',
      schoolhouse: 'livro',
      inn: 'bandeja',
      marketplace: 'cesto',
      church: 'sino',
      town_hall: 'selo',
      reservoir: 'balde',
    };
    for (const [id, nome] of Object.entries(civis)) {
      const parte = casa(id).partes['6']!;
      expect(parte?.nome, id).toBe(nome);
      expect(andarDaParte(parte), id).toBe(ANDAR[nome]);
    }
    const postos: Readonly<Record<string, readonly [string, number]>> = {
      tannery: ['pele', ANDAR.pele],
      armory_workshop: ['tira', ANDAR.tira],
      weapons_workshop: ['haste', ANDAR.haste],
      metallurgists: ['cadinho', ANDAR.cadinho],
      iron_smithy: ['barra', ANDAR.barra],
      weapon_smithy: ['gume', ANDAR.gume],
      armor_smithy: ['peito', ANDAR.peito],
      farm: ['espiga', ANDAR.espiga], mill: ['mo', ANDAR.giraDeitada], butchers: ['corte', ANDAR.corte],
      swine_farm: ['racao', ANDAR.racao], fishermans: ['rede', ANDAR.rede], wineyard: ['cana', ANDAR.cana],
    };
    for (const [id, [nome, andar]] of Object.entries(postos)) {
      const parte = casa(id).partes['4']!;
      expect(parte?.nome, id).toBe(nome);
      expect(andarDaParte(parte), id).toBe(andar);
    }
    expect(casa('bakery').partes['4']?.nome).toBe('massa');
    expect(casa('stables').partes['5']?.nome).toBe('feixe');
    expect(casa('stables').partes['6']?.nome).toBe('cabeca');
    expect(casa('stables').partes['7']?.nome).toBe('rabo');
    for (const [id, m] of acervo.predios) for (const [n, p] of Object.entries(m.partes)) {
      expect(andarDaParte(p), `${id}: ${p.nome}`).not.toBe(ANDAR.parada);
      expect(andarDaParte(p) === ANDAR.bandeira, `${id}: ${p.nome}`).toBe(p.nome === 'bandeira');
      if (n === '6' && civis[id]) continue;
      if (n === '4' && postos[id]) continue;
      if (n === '4' && ['woodcutters', 'sawmill', 'quarry', 'coal_mine', 'iron_mine', 'gold_mine'].includes(id)) {
        const nome = id === 'sawmill' ? 'tora' : id === 'gold_mine' ? 'bateia' : 'lasca';
        expect(p.nome).toBe(nome);
        expect(andarDaParte(p)).toBe(ANDAR[nome]);
        continue;
      }
      if (id === 'bakery' && n === '4') { expect(andarDaParte(p)).toBe(ANDAR.massa); continue; }
      if (id === 'stables' && n === '5') { expect(andarDaParte(p)).toBe(ANDAR.feixe); continue; }
      if (id === 'stables' && (n === '6' || n === '7')) {
        expect(p.nome).toBe(n === '6' ? 'cabeca' : 'rabo');
        expect(andarDaParte(p)).toBe(n === '6' ? ANDAR.cabeca : ANDAR.rabo);
        continue;
      }
      if (p.nome === 'toldo' || p.nome === 'pendura') expect(PANO[id]?.[n], `${id}: pano ${n} fora da lista`).toBe(p.nome);
      else if (p.nome !== 'bandeira') expect(ANDA[id]?.[0], `${id}: ${p.nome} fora da lista`).toBe(Number(n));
    }
  });

  it('casas do mesmo lote tem contornos diferentes nos tres zooms', () => {
    const tamanhos = new Map<string, string[]>();
    for (const p of gameData.predios) tamanhos.set(p.tamanho.join('x'), [...(tamanhos.get(p.tamanho.join('x')) ?? []), p.id]);
    const pares: { zoom: number; lote: string; a: string; b: string; comum: number }[] = [];
    for (const zoom of [80, 44, 22]) {
      const vultos = new Map([...acervo.predios].map(([id, m]) => [id, vulto(m, zoom)]));
      for (const v of vultos.values()) expect(v.cheio.some((x) => x === 1)).toBe(true);
      for (const [lote, ids] of tamanhos) ids.forEach((a, i) => { for (const b of ids.slice(i + 1)) pares.push({ zoom, lote, a, b, comum: Number(parecidas(vultos.get(a)!, vultos.get(b)!).toFixed(3)) }); });
    }
    pares.sort((x, y) => y.comum - x.comum);
    gravarEvidencia('K-ARTE-TRINTA-PREDIOS', { teto: 0.88, pares: pares.length, maisParecidos: pares.slice(0, 40) });
    expect(pares.filter((p) => p.comum > 0.88)).toEqual([]);
  });
});
