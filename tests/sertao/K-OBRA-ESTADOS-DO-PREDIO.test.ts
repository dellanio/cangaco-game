// A vida inteira de uma casa, lida do estado: planta riscada, chao nivelado, obra, pronta, avariada, em chamas e ruina.
import { describe, expect, it } from 'vitest';
import type { BufferAttribute } from 'three';
import { gameData } from '../../src/sim/data';
import { chaveDeTile } from '../../src/sim/estradas';
import { caixaDeTipo } from '../../src/sim/footprint';
import { alvoDeNivelamento, custoDoPredio } from '../../src/sim/obra';
import { completarObra } from '../../src/sim/state';
import type { GameState, Predio, PredioCompleto, PredioEmObra } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { danoDoPredio, estadoNaTela, hpTotal, oficioDoPredio, progressoDaObra } from '../../src/three/sertao/predios/estado';
import { focosDaCasa } from '../../src/three/sertao/efeitos/focos';
import { RUINA } from '../../src/three/sertao/predios/camada';
import { campoAberto, campoVazio, com, soldado } from '../helpers/campo-de-batalha';
import { abrirTela, acervoDoDisco, resumoDaTela } from './apoio';

const acervo = acervoDoDisco();
const base = campoVazio();
const canto = campoAberto(base, 16, 14);
const lugar = { gx: canto.gx + 6, gy: canto.gy + 6 };
const TIPOS = gameData.predios.map((p) => p.id);
const def = (tipo: string): (typeof gameData.predios)[number] => gameData.predios.find((p) => p.id === tipo)!;

const obra = (tipo: string, o: { nivelado?: number; hp?: number; ferida?: number; entregue?: boolean } = {}): PredioEmObra => ({
  id: 'casa', lado: 0, tipo, ...lugar, estado: 'obra', hp: o.hp ?? 0,
  obra: {
    faltam: o.entregue === true ? { timber: 0, stone: 0 } : { ...custoDoPredio(def(tipo)) }, nivelamento: Math.round((o.nivelado ?? 0) * alvoDeNivelamento(tipo)),
    ...(o.ferida === undefined ? {} : { ferida: o.ferida }),
  },
});
const pronta = (tipo: string, vida = 1, lado = 0): PredioCompleto => ({ ...completarObra({ ...obra(tipo), hp: def(tipo).hp }), hp: Math.max(1, Math.round(def(tipo).hp * vida)), lado });
const cena = (p: Predio | null, tick: number, s: GameState = base): GameState => ({
  ...s, tick, events: [], predios: p === null ? { porId: {}, ordem: [] } : { porId: { [p.id]: p }, ordem: [p.id] },
});

/** Quantas faces do modelo a placa desenharia: a mesma conta do vertice (`materia/peca.ts`). `daObra` sao os marcos e o andaime,
 *  que somem antes do fim; `de` sao as que ficam. */
function faces(tipo: string, comoEsta: number, dano: number): { de: number; daObra: number; entulho: number } {
  const g = acervo.predios.get(tipo)!.niveis[0]!; const d = g.getAttribute('aDados') as BufferAttribute; const ix = g.index!;
  const caiu = dano >= 0.98;
  let de = 0; let daObra = 0; let entulho = 0;
  for (let k = 0; k < ix.count; k += 3) {
    const i = ix.getX(k);
    if (d.getY(i) === 0) { if (caiu) entulho += 1; continue; }
    if (comoEsta >= d.getY(i) && comoEsta <= d.getZ(i) && (caiu ? 8 : dano) < d.getW(i)) { if (d.getZ(i) < 1) daObra += 1; else de += 1; }
  }
  return { de, daObra, entulho };
}

describe('K-OBRA-ESTADOS-DO-PREDIO', () => {
  it('os trinta tipos passam pelos sete estados, e cada um mostra uma coisa diferente', () => {
    for (const tipo of TIPOS) {
      const vida = def(tipo).hp;
      const passos: [string, Predio][] = [
        ['planta', obra(tipo)], ['nivelando', obra(tipo, { nivelado: 0.6 })], ['obra', obra(tipo, { nivelado: 1, hp: Math.round(vida * 0.5), entregue: true })],
        ['pronto', pronta(tipo)], ['avariado', pronta(tipo, 0.62)], ['em-chamas', pronta(tipo, 0.2)],
      ];
      expect(passos.map(([, p]) => estadoNaTela(p)), tipo).toEqual(passos.map(([nome]) => nome));
      const t = abrirTela(0, lugar.gx, lugar.gy);
      const vistos = passos.map(([, p], i) => {
        t.passo(cena(p, i + 1)); t.quadro();
        const v = t.mundo.predios.naTela.get('casa')!;
        return { estado: v.estado, faces: faces(tipo, v.obra, v.dano), obra: v.obra };
      });
      expect(vistos.map((v) => v.estado), tipo).toEqual(passos.map(([nome]) => nome));
      const [planta, nivelando, meia, inteira, avariada, queimando] = vistos.map((v) => v.faces.de) as [number, number, number, number, number, number];
      // a planta tem so os marcos; o alicerce aparece com a enxada; a parede, com o martelo; e pronta ela nao guarda marco nem andaime
      expect(vistos[0]!.faces.daObra, `${tipo}: planta`).toBeGreaterThan(0);
      expect(planta, `${tipo}: planta`).toBe(0);
      expect(vistos[3]!.faces.daObra, `${tipo}: pronta`).toBe(0);
      expect(nivelando, `${tipo}: chao`).toBeGreaterThan(planta);
      expect(meia, `${tipo}: obra`).toBeGreaterThan(nivelando);
      expect(inteira, `${tipo}: pronta`).toBeGreaterThan(meia);
      // a avaria tira pedaco, e o fogo tira mais
      expect(queimando, `${tipo}: fogo`).toBeLessThan(inteira);
      expect(avariada, `${tipo}: avaria`).toBeLessThanOrEqual(inteira);
      // caiu: some da lista de casas, fica o entulho
      t.passo(cena(null, 7)); t.quadro();
      expect(t.mundo.predios.naTela.size, tipo).toBe(0);
      expect(t.mundo.predios.ruinas.map((r) => [r.tipo, r.lado]), tipo).toEqual([[tipo, 0]]);
      expect(faces(tipo, 1, 1).entulho, `${tipo}: entulho`).toBeGreaterThan(8);
    }
  // trinta mundos inteiros: a folga so impede que uma maquina ocupada pareca um travamento
  }, 60_000);

  it('da primeira enxadada a ultima martelada a obra so sobe', () => {
    const subida = [...[0, 0.01, 0.3, 0.7, 1].map((nivelado) => obra('bakery', { nivelado })), ...[0.01, 0.2, 0.5, 0.8, 0.99].map((k) => obra('bakery', { nivelado: 1, hp: Math.ceil(def('bakery').hp * k) })), pronta('bakery')].map(progressoDaObra);
    subida.slice(1).forEach((n, i) => { expect(n, String(i)).toBeGreaterThan(subida[i]!); });
    expect(subida.at(-1)).toBe(1);
    expect(Math.max(...subida.slice(0, -1))).toBeLessThan(1);
  });

  it('toda casa tem tres lugares certos de queimar: no lote dela, no alto dela e longe um do outro', () => {
    for (const [tipo, m] of acervo.predios) {
      const focos = focosDaCasa(m); const [largo, fundo] = m.lote!;
      expect(focos.length, tipo).toBe(3);
      for (const [x, y, z] of focos) { expect(Math.abs(x), tipo).toBeLessThan(largo / 2 + 0.4); expect(Math.abs(z), tipo).toBeLessThan(fundo / 2 + 0.4); expect(y, tipo).toBeGreaterThan(0.2); }
      for (let i = 0; i < 3; i += 1) for (let j = i + 1; j < 3; j += 1) expect(Math.hypot(focos[i]![0] - focos[j]![0], focos[i]![2] - focos[j]![2]), tipo).toBeGreaterThan(0.2);
    }
  });

  it('o conserto desfaz a avaria na ordem inversa, peca por peca', () => {
    for (const tipo of ['mill', 'storehouse', 'barracks']) {
      const caindo = [1, 0.8, 0.6, 0.4, 0.2, 0.05].map((k) => faces(tipo, 1, danoDoPredio(pronta(tipo, k))).de);
      caindo.slice(1).forEach((n, i) => { expect(n, tipo).toBeLessThanOrEqual(caindo[i]!); });
      expect(caindo.at(-1), tipo).toBeLessThan(caindo[0]!);
      // o mesmo hp mostra a mesma casa, venha ele do golpe ou do martelo
      const t = abrirTela(0, lugar.gx, lugar.gy);
      const ida = [1, 0.7, 0.4]; const volta = [0.4, 0.7, 1];
      const ler = (lista: readonly number[], de: number): number[] => lista.map((k, i) => { t.passo(cena(pronta(tipo, k), de + i)); return t.mundo.predios.naTela.get('casa')!.dano; });
      expect(ler(volta, 10)).toEqual(ler(ida, 1).reverse());
    }
  });

  it('a obra ferida mostra a ferida, guarda o trabalho feito e nunca pega fogo', () => {
    const vida = def('inn').hp;
    const inteira = obra('inn', { nivelado: 1, hp: Math.round(vida * 0.6), entregue: true });
    const ferida = obra('inn', { nivelado: 1, hp: 1, ferida: Math.round(vida * 0.6) - 1, entregue: true });
    expect(danoDoPredio(inteira)).toBe(0);
    expect(progressoDaObra(ferida)).toBeCloseTo(progressoDaObra(inteira), 6);
    expect(danoDoPredio(ferida)).toBeGreaterThan(0.3);
    expect(danoDoPredio(ferida)).toBeLessThan(0.5);
    const nascidas = (p: Predio): number => {
      const t = abrirTela(0, lugar.gx, lugar.gy);
      t.passo(cena(p, 1)); for (let i = 0; i < 30; i += 1) t.quadro();
      return t.mundo.efeitos.particulas.nascidas;
    };
    expect(nascidas(ferida)).toBe(0);
    expect(nascidas(pronta('inn'))).toBe(0);
    expect(nascidas(pronta('inn', 0.75))).toBe(0);
    expect(nascidas(pronta('inn', 0.3))).toBeGreaterThan(20);
    expect(hpTotal(ferida)).toBe(vida);
  });

  it('a obra diz que espera material so quando o chao esta pronto e nada mais ha a pregar', () => {
    const custo = custoDoPredio(def('inn'));
    const causa = (p: Predio): string => { const o = oficioDoPredio(cena(p, 1), p); return `${String(o.causa)}:${String(o.falta)}`; };
    expect(causa(obra('inn'))).toBe('null:null');
    expect(causa(obra('inn', { nivelado: 0.5 }))).toBe('null:null');
    expect(causa(obra('inn', { nivelado: 1 }))).toBe('sem-material:timber');
    const semPedra = obra('inn', { nivelado: 1 });
    const comTabua: PredioEmObra = { ...semPedra, hp: custo.timber * gameData.construcao.hpPorMaterialEntregue, obra: { ...semPedra.obra, faltam: { timber: 0, stone: custo.stone } } };
    expect(causa(comTabua)).toBe('sem-material:stone');
    expect(causa({ ...comTabua, hp: 1 })).toBe('null:null');
  });

  describe('a ruina', () => {
    const cair = (tick = 5): ReturnType<typeof abrirTela> => { const t = abrirTela(0, lugar.gx, lugar.gy); t.passo(cena(pronta('mill'), tick - 1)); t.quadro(); t.passo(cena(null, tick)); t.quadro(); return t; };

    it('fica pelo tempo dela e some sozinha', () => {
      const t = cair();
      const { predios } = t.mundo;
      expect(predios.prontos).toHaveLength(1);
      t.passo(cena(null, 5 + RUINA.passos - 1)); t.quadro();
      expect(predios.ruinas).toHaveLength(1);
      t.passo(cena(null, 5 + RUINA.passos)); t.quadro();
      expect(predios.ruinas).toHaveLength(0);
      expect(predios.prontos).toHaveLength(0);
    });

    it('nao muda a regra: a mesma celula aceita planta, e a planta tira o entulho', () => {
      const t = cair();
      const limpo = cena(null, 5);
      // a casa do coronel tem o mesmo lote e so pede o armazem, que esta partida ja teve
      const depois = step(limpo, [{ type: 'PlaceBlueprint', buildingId: 'schoolhouse', ...lugar }]);
      expect(depois.predios.ordem).toHaveLength(1);
      expect(t.visao.predio('casa')).toBe(false);
      t.passo(depois); t.quadro();
      expect(t.mundo.predios.ruinas).toHaveLength(0);
      const rua = cair(); const c = caixaDeTipo('mill', lugar.gx, lugar.gy, gameData)!;
      rua.passo({ ...cena(null, 6), estradas: { ...base.estradas, [chaveDeTile({ gx: c.x0, gy: c.y0 })]: true } }); rua.quadro();
      expect(rua.mundo.predios.ruinas).toHaveLength(0);
    });

    it('quem nao via o lugar na hora nao ganha ruina, fumaca nem chao mexido', () => {
      const comNevoa: GameState = { ...base, descoberto: { 0: Array.from({ length: Math.ceil((gameData.mapa.largura * gameData.mapa.altura) / 32) }, () => -1) } };
      const olho = (gx: number, gy: number): GameState => com(comNevoa, soldado('olho', 'militia', 0, gx, gy));
      const [perto, longe] = [olho(lugar.gx + 1, lugar.gy + 3), olho(lugar.gx < 64 ? 110 : 10, lugar.gy < 64 ? 110 : 10)];
      const casa = pronta('mill', 1, 1);
      const correr = (fim: GameState): ReturnType<typeof abrirTela> => {
        const t = abrirTela(0, lugar.gx, lugar.gy);
        t.passo(cena(casa, 1, perto)); t.quadro();
        expect(t.mundo.predios.naTela.has('casa')).toBe(true);
        t.passo(cena(casa, 2, fim)); t.quadro();
        const antes = t.mundo.efeitos.particulas.nascidas;
        t.passo({ ...cena(null, 3, fim), events: [{ type: 'building-demolished', predio: 'casa', tipo: 'mill', devolvido: {}, armazem: null }] }); t.quadro();
        expect(t.mundo.efeitos.particulas.nascidas - antes > 0).toBe(fim === perto);
        return t;
      };
      expect(correr(longe).mundo.predios.ruinas).toHaveLength(0);
      expect(correr(perto).mundo.predios.ruinas).toHaveLength(1);
    });

    it('carregar outra partida nao deixa rastro dela', () => {
      const t = cair();
      t.visao.reiniciar(); t.mundo.reiniciar();
      expect(t.mundo.predios.ruinas).toHaveLength(0);
      const novo = abrirTela(0, lugar.gx, lugar.gy);
      for (const x of [t, novo]) { x.passo(cena(pronta('bakery'), 40)); }
      t.quadro(); novo.quadro();
      expect(t.mundo.predios.ruinas).toHaveLength(0);
      expect(Object.keys(resumoDaTela(t)).sort()).toEqual(Object.keys(resumoDaTela(novo)).sort());
    });
  });
});
