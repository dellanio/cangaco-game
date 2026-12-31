
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import cfg from '../data/carvao-no-chao-pintado-piloto.json';
import piloto from '../assets/depuracao/pintados/carvao-no-chao-manifesto.json';
import normal from '../assets/manifest.json';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

import { gameData } from '../src/sim/data';
import { salvar } from '../src/sim/save';
import { tileAndavel } from '../src/sim/pathfinding';
import { avancar, cenarioDaCadeiaDoOuro } from './helpers/producao-cenario';
import { describe, it, expect } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';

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
