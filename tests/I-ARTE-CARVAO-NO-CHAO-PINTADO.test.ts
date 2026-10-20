import type { Manifesto } from '../src/render/manifesto';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import cfg from '../data/carvao-no-chao-pintado-piloto.json';
import piloto from '../assets/depuracao/pintados/carvao-no-chao-manifesto.json';
import normal from '../assets/manifest.json';
import { decodePng, encodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import { carvaoNoChaoAtivo, texturasAdicionaisDoCarvao, rasterDoCarvao } from '../src/render/carvao-no-chao';
import { texturasDoCarvaoNoChao } from '../src/render/carvao-no-chao-pintado-piloto';
import { texturasParaCarregar } from '../src/render/sprites';
import { gameData } from '../src/sim/data';
import { salvar } from '../src/sim/save';
import { tileAndavel } from '../src/sim/pathfinding';
import { avancar, cenarioDaCadeiaDoOuro } from './helpers/producao-cenario';
import { describe, it, expect } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import { amostraDoCarvao, componentesDoCarvao, MemoriaDoChaoDeCarvao } from '../src/render/carvao-no-chao';
import type { RecursosDoCarvao } from '../src/render/carvao-no-chao';
const jazida = (quantidade = 15): RecursosDoCarvao => ({
  '0,0': { tipo: 'coal', quantidade }, '1,0': { tipo: 'coal', quantidade: 15 },
  '3,0': { tipo: 'coal', quantidade: 15 }, '2,0': { tipo: 'tree', quantidade: 15 },
  '0,2': { tipo: 'coal', quantidade: 0 },
});
describe('I-ARTE-CARVAO-NO-CHAO-PINTADO — continuidade e retirada local', () => {
  it('componentes seguem somente carvao positivo e sao independentes da ordem do objeto', () => {
    const recursos = jazida(), antes = JSON.stringify(recursos), grupos = componentesDoCarvao(recursos, 15);
    expect(grupos.map(g => [g.id, g.gx, g.gy, g.largura, g.altura, g.tiles.size])).toEqual([
      ['0,0', 0, 0, 2, 1, 2], ['3,0', 3, 0, 1, 1, 1],
    ]);
    expect(componentesDoCarvao(Object.fromEntries(Object.entries(recursos).reverse()), 15)).toEqual(grupos);
    expect(JSON.stringify(recursos)).toBe(antes);
    expect(componentesDoCarvao({}, 15)).toEqual([]);
  });
  it('preserva limiares existentes e mistura fases sem uma borda entre tiles', () => {
    for (const [q, fase] of [[15, 'presente'], [10, 'presente'], [9, 'reduzido'], [5, 'reduzido'], [4, 'remanescente'], [1, 'remanescente']] as const) {
      expect(componentesDoCarvao(jazida(q), 15)[0]!.tiles.get('0,0')).toBe(fase);
    }
    const grupo = componentesDoCarvao(jazida(1), 15)[0]!;
    expect(amostraDoCarvao(grupo.tiles, 0.5, 0.5, 7)).toEqual({ alfa: 1, pesos: [0, 0, 1] });
    expect(amostraDoCarvao(grupo.tiles, 1.5, 0.5, 7)).toEqual({ alfa: 1, pesos: [1, 0, 0] });
    expect(amostraDoCarvao(grupo.tiles, 1, 0.5, 7)).toEqual({ alfa: 1, pesos: [0.5, 0, 0.5] });
    const esquerda = amostraDoCarvao(grupo.tiles, 1 - 0.00001, 0.5, 7), direita = amostraDoCarvao(grupo.tiles, 1 + 0.00001, 0.5, 7);
    expect(esquerda.alfa).toBe(1); expect(direita.alfa).toBe(1);
    expect(Math.abs(esquerda.pesos[0] - direita.pesos[0])).toBeLessThan(0.0001);
  });
  it('nao sobra alfa fora, em zero ou em buraco; retirada nao altera centro vizinho', () => {
    const antes = componentesDoCarvao(jazida(), 15)[0]!;
    for (const [x, y] of [[-0.1, 0.5], [2.1, 0.5], [0.5, 2.5], [0.5, -0.1], [0.5, 1.1]]) {
      expect(amostraDoCarvao(antes.tiles, x!, y!, 7)).toEqual({ alfa: 0, pesos: [0, 0, 0] });
    }
    const recursos = { ...jazida(), '0,0': { tipo: 'coal', quantidade: 0 } };
    const depois = componentesDoCarvao(recursos, 15)[0]!;
    expect(amostraDoCarvao(depois.tiles, 0.5, 0.5, 7).alfa).toBe(0);
    expect(amostraDoCarvao(depois.tiles, 1.5, 0.5, 7)).toEqual(amostraDoCarvao(antes.tiles, 1.5, 0.5, 7));
  });
  it('a borda e deterministica e varia com a semente, sem afetar os centros', () => {
    const grupo = componentesDoCarvao(jazida(), 15)[0]!;
    const a = amostraDoCarvao(grupo.tiles, 0.12, 0.5, 7), b = amostraDoCarvao(grupo.tiles, 0.12, 0.5, 88);
    expect(amostraDoCarvao(grupo.tiles, 0.12, 0.5, 7)).toEqual(a);
    expect(a.alfa).toBeGreaterThan(0); expect(a.alfa).toBeLessThan(1); expect(b.alfa).not.toBe(a.alfa);
    expect(amostraDoCarvao(grupo.tiles, 0.5, 0.5, 7)).toEqual(amostraDoCarvao(grupo.tiles, 0.5, 0.5, 88));
  });
  it('cache nao recompoe por quadro nem por quantidade no mesmo patamar; outra partida e retirada atualizam', () => {
    const cache = new MemoriaDoChaoDeCarvao(), inicial = jazida();
    expect(cache.atualizar(inicial, 0, 15, 7)).toBe(true);
    const leituras = cache.leituras, recomposicoes = cache.recomposicoes;
    expect(cache.atualizar(inicial, 0, 15, 7)).toBe(false);
    expect(cache.leituras).toBe(leituras); expect(cache.recomposicoes).toBe(recomposicoes);
    expect(cache.atualizar(jazida(14), 1, 15, 7)).toBe(false);
    expect(cache.recomposicoes).toBe(recomposicoes);
    expect(cache.atualizar(jazida(9), 2, 15, 7)).toBe(true);
    expect(cache.componentes[0]!.tiles.get('0,0')).toBe('reduzido');
    expect(cache.atualizar(jazida(1), 0, 15, 7)).toBe(true);
    expect(cache.componentes[0]!.tiles.get('0,0')).toBe('remanescente');
    expect(cache.atualizar(jazida(1), 0, 15, 88)).toBe(true);
    expect(cache.atualizar({}, 1, 15, 88)).toBe(true); expect(cache.componentes).toEqual([]);
  });
});
describe('I-ARTE-CARVAO-NO-CHAO-PINTADO — materiais reais e integracao', () => {
  const hash = (p: string): string => createHash('sha256').update(readFileSync('assets/' + p)).digest('hex');
  itFontes('mede os tres materiais nativos opacos e seus masters, preserva origem e manifesto normal', () => {
    expect(cfg.estados.map(e => e.estado)).toEqual(['presente', 'reduzido', 'remanescente']);
    for (const e of cfg.estados) {
      expect(hash(e.fonte)).toBe(e.sha256Fonte); expect(hash(e.arquivo)).toBe(e.sha256); expect(hash(e.master)).toBe(e.sha256Master);
      for (const [p, tamanho] of [[e.arquivo, cfg.tamanho], [e.master, cfg.master], [e.fonte, e.tamanhoFonte]] as const) {
        const img = decodePng(readFileSync('assets/' + p)); expect([img.width, img.height]).toEqual(tamanho);
        for (let n = 3; n < img.data.length; n += 4) if (img.data[n] !== 255) throw new Error(`${p}: alfa nao opaco em ${n}`);
      }
      const geracao = JSON.parse(readFileSync('assets/base/resources/pintados/coal/' + e.estado + '-geracao-1.json', 'utf8'));
      expect(geracao.geracao).toBe(e.geracao); expect(geracao.sha256).toBe(e.sha256Fonte); expect(geracao.aceite).toBe('2308f353');
    }
    const entrada = piloto.assets[0]!;
    expect(piloto.assets).toHaveLength(1);
    expect(Object.keys(entrada).sort()).toEqual(['id', 'tipo', 'footprint', 'tamanho', 'anchor', 'estados', 'licenca', 'origem'].sort());
    expect(entrada.licenca.length).toBeGreaterThan(0); expect(entrada.origem.base).toBe(cfg.estados[0]!.fonte);
    expect(entrada.id).toBe('coal'); expect(entrada.tipo).toBe('recurso'); expect(entrada.tamanho).toEqual([512, 512]);
    expect(entrada.footprint).toEqual([1, 1]); expect(entrada.anchor).toEqual([0.5, 1]);
    expect(entrada.estados).toEqual(Object.fromEntries(cfg.estados.map(e => [e.estado, e.arquivo])));
    expect(normal.assets.find(e => e.id === 'coal' && e.tipo === 'recurso')).toEqual(cfg.entradaNormal);
    for (const e of Object.values(cfg.normal)) expect(hash(e.arquivo)).toBe(e.sha256);
  });
  it('aliases adicionais nunca substituem o consumidor normal, e faltando um material mantem o fallback', () => {
    const chaves = ['carvao-no-chao:presente', 'carvao-no-chao:reduzido', 'carvao-no-chao:remanescente'];
    expect(Object.keys(texturasDoCarvaoNoChao)).toEqual(chaves);
    expect(texturasAdicionaisDoCarvao({})).toEqual([]);
    expect(texturasAdicionaisDoCarvao({ ...texturasDoCarvaoNoChao, estranho: 'x' }).map(t => t.chave)).toEqual(chaves);
    expect(carvaoNoChaoAtivo(texturasDoCarvaoNoChao, () => true)).toBe(true);
    for (const faltando of chaves) {
      expect(carvaoNoChaoAtivo(texturasDoCarvaoNoChao, k => k !== faltando)).toBe(false);
      expect(carvaoNoChaoAtivo(Object.fromEntries(Object.entries(texturasDoCarvaoNoChao).filter(([k]) => k !== faltando)), () => true)).toBe(false);
    }
    const urls = Object.fromEntries(Object.values(cfg.entradaNormal.estados).map(p => [p, 'normal:' + p]));
    const par = (valores: readonly number[]): [number, number] => {
      const [x, y] = valores;
      if (valores.length !== 2 || x === undefined || y === undefined) throw new Error('Manifesto: tupla invalida');
      return [x, y];
    };
    const entrada = cfg.entradaNormal;
    if (entrada.tipo !== 'recurso') throw new Error('Manifesto: coal precisa ser recurso');
    const manifesto: Manifesto = { versao: 1, assets: [{ ...entrada, tipo: entrada.tipo,
      footprint: par(entrada.footprint), tamanho: par(entrada.tamanho), anchor: par(entrada.anchor) }] };
    expect(texturasParaCarregar(manifesto, urls, new Set(), undefined, texturasDoCarvaoNoChao))
      .toEqual(texturasParaCarregar(manifesto, urls, new Set(), undefined, {}));
  });
  it('raster mantem amostragem mundial e alfa zero apos esgotar localmente', () => {
    const grupo = componentesDoCarvao(jazida(1), 15)[0]!;
    const material = (r: number) => ({ width: 1, height: 1, data: new Uint8Array([r, 0, 0, 255]) });
    const raster = rasterDoCarvao(grupo, 7, 64, [material(200), material(100), material(0)]);
    expect([raster.width, raster.height]).toEqual([256, 128]);
    const pixel = (x: number, y: number) => [...raster.data.slice((y * raster.width + x) * 4, (y * raster.width + x) * 4 + 4)];
    expect(pixel(64, 64)).toEqual([1, 0, 0, 255]); expect(pixel(192, 64)).toEqual([200, 0, 0, 255]);
    expect(pixel(127, 64)[0]).toBeLessThan(pixel(128, 64)[0]!);
    expect(pixel(0, 64)[3]).toBe(0); expect(pixel(255, 64)[3]).toBe(0);
    const repetido = rasterDoCarvao(grupo, 7, 64, [material(200), material(100), material(0)]);
    expect(repetido.data).toEqual(raster.data);
  });
  it('mina existente extrai pelo step ate fase e esgotamento; jazida continua caminhavel', () => {
    let s = cenarioDaCadeiaDoOuro(gameData), alvo: string | undefined;
    const dir = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output'; mkdirSync(dir, { recursive: true });
    writeFileSync(dir + '/carvao-pintado-presente.save.txt', salvar(s));
    const salvos = new Set(['presente']); const marcos: { estado: string; tick: number; quantidade: number }[] = [];
    for (let i = 0; i < 20000 && !salvos.has('esgotado'); i++) {
      s = avancar(s, 1, gameData);
      alvo ??= Object.keys(s.recursos).find(k => s.recursos[k]?.tipo === 'coal' && s.recursos[k]!.quantidade < 15);
      if (alvo === undefined) continue;
      const q = s.recursos[alvo]?.quantidade ?? 0, fase = q <= 0 ? 'esgotado' : q < 5 ? 'remanescente' : q < 10 ? 'reduzido' : 'presente';
      if (!salvos.has(fase)) { salvos.add(fase); writeFileSync(dir + '/carvao-pintado-' + fase + '.save.txt', salvar(s)); marcos.push({ estado: fase, tick: s.tick, quantidade: q }); }
    }
    expect(alvo).toBeDefined(); expect([...salvos]).toEqual(['presente', 'reduzido', 'remanescente', 'esgotado']);
    const [gx, gy] = alvo!.split(',').map(Number);
    expect(tileAndavel(s, { gx: gx!, gy: gy! }, 'livre', gameData)).toBe(true);
    expect(tileAndavel(cenarioDaCadeiaDoOuro(gameData), { gx: gx!, gy: gy! }, 'livre', gameData)).toBe(true);
    expect(gameData.recursos.tipos.coal!.bloqueiaPasso).toBe(false);
    writeFileSync(dir + '/carvao-pintado-posicoes.json', JSON.stringify({ alvo, gx, gy, marcos, tickFinal: s.tick }, null, 2));
  }, 60000);
});

it('I-ARTE-CARVAO-NO-CHAO-PINTADO — compoe prancha artificial mista com buraco realmente transparente', () => {
  const mapa: RecursosDoCarvao = {
    '0,0': { tipo: 'coal', quantidade: 15 }, '1,0': { tipo: 'coal', quantidade: 9 }, '2,0': { tipo: 'coal', quantidade: 4 },
    '0,1': { tipo: 'coal', quantidade: 15 }, '1,1': { tipo: 'coal', quantidade: 0 }, '2,1': { tipo: 'coal', quantidade: 4 },
    '0,2': { tipo: 'coal', quantidade: 9 }, '1,2': { tipo: 'coal', quantidade: 4 }, '2,2': { tipo: 'coal', quantidade: 15 },
  };
  const grupo = componentesDoCarvao(mapa, 15)[0]!;
  expect(grupo.tiles.size).toBe(8);
  const raster = rasterDoCarvao(grupo, 7, 64, cfg.estados.map(e => decodePng(readFileSync('assets/' + e.arquivo))));
  const centro = ((64 * cfg.densidade * 1.5) * raster.width + 64 * cfg.densidade * 1.5) * 4 + 3;
  expect(raster.data[centro]).toBe(0);
  const dir = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output'; mkdirSync(dir, { recursive: true });
  writeFileSync(dir + '/carvao-prancha-mista.png', encodePng({ width: raster.width, height: raster.height, data: new Uint8Array(raster.data) }));
  writeFileSync(dir + '/carvao-prancha-mista.json', JSON.stringify({ aviso: 'Prancha artificial de materiais e bordas; nao e cenario da simulacao', mapa, semente: 7, dimensaoLogica: [192, 192] }, null, 2));
});
