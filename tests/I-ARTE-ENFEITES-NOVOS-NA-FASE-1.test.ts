// I-ARTE-ENFEITES-NOVOS-NA-FASE-1 (aceites 1 e 2) — os quatro enfeites novos estao no manifesto; a config da fase 1 os
// soma (os naturais aos avulsos, os de gente ao sitio), e a de qualquer outro mapa e a de antes, tile a tile.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import dados from '../assets/manifest.json';
import { errosDoEnfeite } from '../src/render/manifesto-enfeites';
import { candidatosAEnfeite, configDosEnfeites, configDosEnfeitesNoMapa, sitiosDoMapa } from '../src/render/enfeites';
import { criarTerrenoDeRender, sementeDoMapa, centroDaVilaInicial } from '../src/render/mapa';

const NOVOS = ['termite_mound', 'dry_branches', 'clay_pots', 'ox_skull_post'];
const DE_SITIO = ['clay_pots', 'ox_skull_post'];

describe('I-ARTE-ENFEITES-NOVOS-NA-FASE-1', () => {
  it('aceite 1: os quatro no manifesto, enfeite 1x1 de 64x64, com a base e o registro da geracao', () => {
    for (const id of NOVOS) {
      const e = dados.assets.find((a) => a.id === id);
      expect(e, id).toBeDefined();
      expect(errosDoEnfeite(e!), id).toEqual([]);
      expect(e!.tipo).toBe('enfeite');
      expect(e!.footprint).toEqual([1, 1]);
      expect(e!.tamanho).toEqual([64, 64]);
      expect(existsSync(`assets/${e!.origem.base}`), id).toBe(true);
      expect(existsSync(`assets/base/props/${id}/geracao.json`), id).toBe(true);
      const png = readFileSync(`assets/${Object.values(e!.estados)[0]}`);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([64, 64]);
    }
  });

  it('aceite 2: na config da fase 1 os quatro aparecem (os de sitio em todo sitio); em outro mapa, nada muda', () => {
    const terreno = criarTerrenoDeRender();
    const daFase1 = configDosEnfeitesNoMapa('fase-01-pianco');
    const comNovos = candidatosAEnfeite(terreno, sementeDoMapa, centroDaVilaInicial, daFase1);
    const sitios = sitiosDoMapa(terreno, sementeDoMapa, centroDaVilaInicial, daFase1);
    expect(sitios.length).toBeGreaterThan(0);
    for (const id of NOVOS) expect(comNovos.filter((e) => e.id === id).length, id).toBeGreaterThan(0);
    for (const id of DE_SITIO) expect(comNovos.filter((e) => e.id === id).length, id).toBe(sitios.length);
    // outro mapa: a mesma config, e os enfeites de antes tile a tile
    expect(configDosEnfeitesNoMapa('sertao-128')).toBe(configDosEnfeites);
    const antes = candidatosAEnfeite(terreno, sementeDoMapa, centroDaVilaInicial);
    expect(candidatosAEnfeite(terreno, sementeDoMapa, centroDaVilaInicial, configDosEnfeitesNoMapa('sertao-128'))).toEqual(antes);
    expect(antes.some((e) => NOVOS.includes(e.id))).toBe(false);
  });
});
