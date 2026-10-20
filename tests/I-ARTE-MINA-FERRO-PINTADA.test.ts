import { describe, expect, it } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import type { EntradaDeAsset, EntradaDeCamada, Manifesto } from '../src/render/manifesto';
import { manifestoComPrediosPintados } from '../src/render/predios-pintados-manifesto';
import { dadosDasPilhas, dadosDoTrabalho } from '../src/render/predios';
const predio: EntradaDeAsset = {
  id: 'iron_mine', tipo: 'predio', footprint: [3, 1], tamanho: [192, 176], anchor: [0.5, 1],
  estados: { completo: 'normal/completo.png', madeira: 'normal/madeira.png' }, licenca: 'fixture', origem: { base: 'normal/base.png', semente: null },
  ancoras: { bandeira: [0.5, 0.1], trabalho: { area: [0.4, 0.5, 0.6, 0.7] }, estoque: { entrada: [], saida: [[0.8, 0.8]] } },
};
const alternativo: EntradaDeAsset = { ...predio, anchor: [0.5, 171 / 176],
  estados: { completo: 'pintado/completo.png', madeira: 'pintado/madeira.png' },
  ancoras: { bandeira: [92 / 192, 32 / 176], trabalho: { area: [30 / 192, 111 / 176, 52 / 192, 131 / 176] }, estoque: { entrada: [], saida: [[153 / 192, 157 / 176]] } },
};
const recurso: EntradaDeCamada = { id: 'iron_mine', tipo: 'recurso', footprint: [1, 1], tamanho: [64, 64], anchor: [0.5, 1], estados: { presente: 'recurso.png' }, licenca: 'fixture', origem: { base: 'base.png', semente: null } };
const outro: EntradaDeAsset = { ...predio, id: 'quarry' };
const normal: Manifesto = { versao: 1, assets: [predio, recurso, outro] };
describe('I-ARTE-MINA-FERRO-PINTADA — metadados exclusivos do piloto', () => {
  it('sem alternativas devolve o mesmo manifesto normal', () => {
    expect(manifestoComPrediosPintados(normal)).toBe(normal);
    expect(manifestoComPrediosPintados(normal, [])).toBe(normal);
  });
  it('troca somente o predio exato e conserva recursos, outros predios e entrada original', () => {
    const antes = JSON.stringify(normal), resultado = manifestoComPrediosPintados(normal, [alternativo]);
    expect(resultado.assets[0]).toBe(alternativo); expect(resultado.assets[1]).toBe(recurso); expect(resultado.assets[2]).toBe(outro);
    expect(resultado.versao).toBe(normal.versao); expect(JSON.stringify(normal)).toBe(antes);
    expect(predio.estados.completo).toBe('normal/completo.png');
  });
  it('recusa ID novo, duplicata, footprint alterado e perda de estado', () => {
    expect(() => manifestoComPrediosPintados(normal, [{ ...alternativo, id: 'predio-novo' }])).toThrow('sem tipo existente');
    expect(() => manifestoComPrediosPintados(normal, [alternativo, alternativo])).toThrow('duplicado');
    expect(() => manifestoComPrediosPintados(normal, [{ ...alternativo, footprint: [4, 2] }])).toThrow('footprint');
    expect(() => manifestoComPrediosPintados(normal, [{ ...alternativo, estados: { completo: 'x.png' } }])).toThrow('perde estado');
    expect(() => manifestoComPrediosPintados(normal, [{ ...alternativo, tamanho: [0, 176] }])).toThrow('geometria invalida');
    expect(() => manifestoComPrediosPintados(normal, [{ ...alternativo, anchor: [0.5, 2] }])).toThrow('geometria invalida');
  });
  it('pilhas e trabalho recebem as mesmas ancoras efetivas da nova arquitetura', () => {
    const resultado = manifestoComPrediosPintados(normal, [alternativo]);
    expect(dadosDasPilhas(resultado).ancoras.iron_mine).toBe(alternativo.ancoras);
    expect(dadosDoTrabalho(resultado).ancoras.iron_mine).toBe(alternativo.ancoras);
    expect(dadosDasPilhas(normal).ancoras.iron_mine).toBe(predio.ancoras);
  });
});
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import cfg from '../data/mina-ferro-pintada-piloto.json';
import manifestoNormal from '../assets/manifest.json';
import { minaDeFerroPintada, urlsDaMinaPintada, iconesDaMinaPintada } from '../src/render/mina-ferro-pintada-piloto';
import { resolvedorDeIcones } from '../src/ui/icones';
const hash = (p: string) => createHash('sha256').update(readFileSync('assets/' + p)).digest('hex');
function medir(p: string) {
  const png = decodePng(readFileSync('assets/' + p));
  let x0 = png.width, y0 = png.height, x1 = -1, y1 = -1, borda = 0;
  for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) {
    const alfa = png.data[(y * png.width + x) * 4 + 3]!;
    if (!x || !y || x === png.width - 1 || y === png.height - 1) borda = Math.max(borda, alfa);
    if (alfa >= 128) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  return { png, x0, y0, x1, y1, largura: x1 - x0 + 1, altura: y1 - y0 + 1, borda };
}
describe('I-ARTE-MINA-FERRO-PINTADA — par nativo medido', () => {
  itFontes('mede fontes, masters e derivados sem tocar na arte normal', () => {
    expect(minaDeFerroPintada.footprint).toEqual([3, 1]);
    expect(minaDeFerroPintada.anchor).toEqual([0.5, 171 / 176]);
    expect(Object.keys(minaDeFerroPintada.estados).sort()).toEqual(['completo', 'madeira']);
    for (const s of cfg.estados) {
      expect(hash(s.fonte)).toBe(s.sha256Fonte); expect(hash(s.arquivo)).toBe(s.sha256); expect(hash(s.master)).toBe(s.sha256Master);
      expect(s.geracao).toMatch(/^exec-/); expect(s.tentativa).toBeLessThanOrEqual(s.limite);
      const fonte = medir(s.fonte);
      expect(fonte.x0).toBeGreaterThanOrEqual(2); expect(fonte.y0).toBeGreaterThanOrEqual(2);
      expect(fonte.x1).toBeLessThan(fonte.png.width - 2); expect(fonte.y1).toBeLessThan(fonte.png.height - 2);
      for (const [arquivo, fator] of [[s.arquivo, 1], [s.master, 2]] as const) {
        const b = medir(arquivo);
        expect([b.png.width, b.png.height]).toEqual([192 * fator, 176 * fator]);
        expect(b.largura).toBe(184 * fator); expect(b.altura).toBeGreaterThanOrEqual(128 * fator);
        expect(b.altura).toBeLessThanOrEqual(166 * fator); expect(b.y1).toBe(171 * fator); expect(b.borda).toBe(0);
      }
      const b = medir(s.arquivo);
      expect(b.png.data[(32 * b.png.width + 92) * 4 + 3]).toBeGreaterThanOrEqual(128);
      expect(minaDeFerroPintada.estados[s.estado]).toBe(s.arquivo);
      expect(urlsDaMinaPintada[s.arquivo]).toBeTruthy();
    }
    expect(manifestoNormal.assets.find(e => e.tipo === 'predio' && e.id === 'iron_mine')).toEqual(cfg.entradaNormal);
    for (const s of Object.values(cfg.normal)) expect(hash(s.arquivo)).toBe(s.sha256);
    expect(hash(cfg.iconeNormal.arquivo)).toBe(cfg.iconeNormal.sha256);
  });
  it('o icone do piloto usa a arquitetura completa e o modo normal conserva o seu', () => {
    const icones = { predios: { iron_mine: { arquivo: 'normal.png', tamanho: [32, 32] as const } } };
    expect(resolvedorDeIcones(icones, { 'normal.png': 'normal' })('iron_mine')).toBe('normal');
    expect(resolvedorDeIcones(icones, { 'normal.png': 'normal' }, iconesDaMinaPintada)('iron_mine')).toBe(urlsDaMinaPintada[minaDeFerroPintada.estados.completo!]);
    expect(resolvedorDeIcones(icones, {}, iconesDaMinaPintada)('quarry')).toBeNull();
  });
});

import { mkdirSync, writeFileSync } from 'node:fs';
import { cenarioDaCadeiaDoFerro, avancar } from './helpers/producao-cenario';
import { gameData } from '../src/sim/data';
import { salvar } from '../src/sim/save';
it('prepara uma mina ocupada real e comprova que a cadeia continua pelo step', () => {
  const inicial = cenarioDaCadeiaDoFerro(gameData);
  const p = inicial.predios.porId.fe1;
  if (!p || p.estado !== 'completo') throw Error('Fixture sem mina completa');
  const depois = avancar(inicial, 1500, gameData);
  expect(depois.tick).toBe(inicial.tick + 1500);
  const ferroRestante = (s: GameState) => Object.values(s.recursos).filter(r => r.tipo === 'iron_ore').reduce((n, r) => n + r.quantidade, 0);
  expect(ferroRestante(depois)).toBeLessThan(ferroRestante(inicial));
  expect(depois.unidades.porId[p.ocupante!]).toBeDefined();
  const dir = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output';
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + '/mina-ferro-pintada.save.txt', salvar(inicial));
  writeFileSync(dir + '/mina-ferro-pintada-posicao.json', JSON.stringify({ gx: p.gx, gy: p.gy, tick: inicial.tick }));
});


import type { GameState, PredioEmObra } from '../src/sim/state';
import { aparenciaDoPredio } from '../src/render/predios';
import { quadroDeTrabalho } from '../src/render/trabalho';
import { texturasParaCarregar } from '../src/render/sprites';
it('loader usa os dois estados novos e respeita semArte e arquivo ausente', () => {
  const m: Manifesto = { versao: 1, assets: [minaDeFerroPintada] };
  expect(texturasParaCarregar(m, urlsDaMinaPintada, new Set(), undefined, {}).map(e => e.chave).sort()).toEqual(['predio:iron_mine:completo', 'predio:iron_mine:madeira']);
  expect(texturasParaCarregar(m, urlsDaMinaPintada, new Set(['iron_mine']), undefined, {})).toEqual([]);
  expect(texturasParaCarregar(m, {}, new Set(), undefined, {})).toEqual([]);
});
it('gera controles artificiais identificados de estoque e obra e um quadro real de trabalho', () => {
  const inicial = cenarioDaCadeiaDoFerro(gameData), p = inicial.predios.porId.fe1;
  if (!p || p.estado !== 'completo') throw Error('Fixture incompleta');
  const dir = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output';
  mkdirSync(dir, { recursive: true });
  const gravar = (nome: string, s: GameState) => writeFileSync(dir + '/mina-ferro-' + nome + '.save.txt', salvar(s));
  for (const n of [0, 1, 5]) {
    const predio = { ...p, pausado: true, estoque: { ...p.estoque, saida: { ...p.estoque.saida, iron_ore: n } } };
    gravar('estoque-' + n, { ...inicial, predios: { ...inicial.predios, porId: { ...inicial.predios.porId, fe1: predio } } });
  }
  const a = aparenciaDoPredio(p.tipo);
  const obra: PredioEmObra = { id: p.id, tipo: p.tipo, lado: p.lado, gx: p.gx, gy: p.gy, estado: 'obra', hp: Math.floor(a.hpTotal * .7),
    obra: { nivelamento: a.alvoDeNivelamento, faltam: Object.fromEntries(Object.keys(a.custo).map(k => [k, 0])) } };
  const unidades = { porId: Object.fromEntries(Object.entries(inicial.unidades.porId).filter(([id]) => id !== p.ocupante)), ordem: inicial.unidades.ordem.filter(id => id !== p.ocupante) };
  gravar('obra', { ...inicial, unidades, predios: { ...inicial.predios, porId: { ...inicial.predios.porId, fe1: obra } } });
  const dados = dadosDoTrabalho({ versao: 1, assets: [minaDeFerroPintada] });
  let s = inicial, q = null;
  for (let i = 0; i < 500; i++) {
    const atual = s.predios.porId.fe1;
    if (!atual || atual.estado !== 'completo') throw Error('Mina desapareceu');
    q = quadroDeTrabalho(atual, s.unidades.porId[atual.ocupante!] ?? null, s.tick, dados);
    if (q?.n === 2) break;
    s = avancar(s, 1, gameData);
  }
  expect(q?.n).toBe(2); gravar('trabalho', s);
  writeFileSync(dir + '/mina-ferro-controles.json', JSON.stringify({ artificiais: ['estoque-0', 'estoque-1', 'estoque-5', 'obra'], trabalho: { tick: s.tick, quadro: q } }, null, 2));
});

import { ehSombraDoAsset, elipseDoAsset } from '../src/render/sombra-do-asset';
import { elipseDaSombra, fatorDaSombra } from '../src/render/visual-premium-regra';
it('sombra propria toca apoio nas tres escalas sem mudar a regra generica', () => {
  const s = cfg.sombraDeContato;
  if (!ehSombraDoAsset(s)) throw Error('Configuracao de sombra invalida');
  expect(s.altura).toBeLessThanOrEqual(8); expect(s.ponto[1]).toBeLessThanOrEqual(cfg.pe);
  expect(cfg.pe - s.ponto[1]).toBeLessThanOrEqual(4);
  const forma = fatorDaSombra('predio:iron_mine:completo')!;
  const anterior = elipseDaSombra({ x: 96, y: 133 }, 192, forma);
  for (const escala of [.5, 1, 2]) {
    const m = { a: escala, b: 0, c: 0, d: escala, tx: 400, ty: 500 };
    const e = elipseDoAsset(s, minaDeFerroPintada.anchor, [192, 176], m);
    expect(e.x).toBe(400); expect(e.y).toBe(500 - 2 * escala);
    expect(e.w).toBe(s.largura * escala); expect(e.h).toBe(8 * escala); expect(e.opacidade).toBe(s.opacidade);
  }
  expect(elipseDaSombra({ x: 96, y: 133 }, 192, forma)).toEqual(anterior);
  expect(fatorDaSombra('predio:iron_mine:madeira')).toBeNull();
  for (const invalido of [null, {}, { ...s, ponto: [1] }, { ...s, altura: 0 }, { ...s, opacidade: 2 }, { ...s, largura: Infinity }]) expect(ehSombraDoAsset(invalido)).toBe(false);
});

import { quadroOcioso } from '../src/render/trabalho';
it('preserva fallback ocioso e observa fases diferentes da atividade em ticks consecutivos', () => {
  let s = cenarioDaCadeiaDoFerro(gameData);
  const p = s.predios.porId.fe1;
  if (!p || p.estado !== 'completo') throw Error('Fixture incompleta');
  const u = s.unidades.porId[p.ocupante!];
  if (!u) throw Error('Fixture sem mineiro');
  const dados = dadosDoTrabalho({ versao: 1, assets: [minaDeFerroPintada] });
  const parado = { ...p, pausado: true };
  expect(quadroOcioso(parado, u, s.tick, dados)).toBe(1);
  expect(quadroDeTrabalho(parado, u, s.tick, dados)).toBeNull();
  expect(manifestoNormal.assets.some(e => e.tipo === 'trabalho' && e.id === 'ocioso')).toBe(false);
  const quadros = new Set<number>();
  for (let i = 0; i < 5; i++) {
    const atual = s.predios.porId.fe1;
    if (!atual || atual.estado !== 'completo') throw Error('Mina desapareceu');
    const q = quadroDeTrabalho(atual, s.unidades.porId[atual.ocupante!] ?? null, s.tick, dados);
    if (q) quadros.add(q.n);
    s = avancar(s, 1, gameData);
  }
  expect(quadros.size).toBeGreaterThan(1);
});

import { jazidaDeCarvaoPintada } from '../src/render/jazida-carvao-pintada-piloto';
import { manifestoDoJogo } from '../src/render/sprites';
it('integra ferro e carvao juntos preservando os demais assets por identidade', () => {
  const combinado = manifestoComPrediosPintados(manifestoDoJogo, [jazidaDeCarvaoPintada, minaDeFerroPintada]);
  expect(combinado.assets.find(e => e.tipo === 'predio' && e.id === 'coal_mine')).toBe(jazidaDeCarvaoPintada);
  expect(combinado.assets.find(e => e.tipo === 'predio' && e.id === 'iron_mine')).toBe(minaDeFerroPintada);
  for (let i = 0; i < manifestoDoJogo.assets.length; i++) {
    const original = manifestoDoJogo.assets[i]!;
    if (original.tipo === 'predio' && ['coal_mine', 'iron_mine'].includes(original.id)) continue;
    expect(combinado.assets[i]).toBe(original);
  }
});
