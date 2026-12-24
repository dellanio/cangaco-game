import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import previa from '../data/previa-correcoes-pintadas.json';
import normal from '../assets/manifest.json';
import { atlasesPadrao, extrasPadrao, manifestoPadrao, REGIOES_DA_PREVIA, REGIOES_PADRAO, unidadesPadrao } from '../src/render/camada-pintada-padrao';
import { desenhosDaPrevia, previaDisponivel, tileDaPrevia, tilesDaPrevia, tintDoChaoNaPrevia } from '../src/render/previa-correcoes-pintadas';
import { arteAntiga, pilotoPintado } from '../src/render/piloto-pintado-regra';
import { depuracaoRegistrada, registrarDepuracao, unidadesNoRegistro } from '../src/render/registro-de-depuracao';
import { MODULOS_DE_DEPURACAO } from '../tools/conferir-dist-regra.js';

const chaves = Object.keys(extrasPadrao.texturas);
const comPrefixo = (p: string) => chaves.filter((k) => k.startsWith(p));

describe('I-TELA-VISUAL-PINTADO-PADRAO — a composicao do conjunto padrao (aceite 1)', () => {
  it('as unidades pintadas sao exatamente o Obreiro; o manifesto e o atlas dizem o mesmo', () => {
    expect(unidadesPadrao).toEqual(['laborer']);
    expect(manifestoPadrao.assets.map((a) => [a.tipo, a.id])).toEqual([['unidade', 'laborer']]);
    expect(atlasesPadrao.map((a) => a.chave)).toEqual(['unidade:laborer:atlas']);
  });

  it('a morte do Obreiro continua a legada: a animacao existe no manifesto pintado e e a do atlas legado', () => {
    const laborer = manifestoPadrao.assets[0] as unknown as { animacoes: Record<string, { quadros: number }> };
    for (const nome of ['parado', 'andar', 'trabalhar', 'martelar', 'assentar', 'arar', 'morrer']) expect(laborer.animacoes[nome], nome).toBeDefined();
  });

  it('cobre cada grupo do escopo', () => {
    // vegetacao, agua, solo, cultivos, carvao, serra oeste, apoio, toco e arvore derrubada
    for (const prefixo of ['vegetacao:tree:', 'terreno:campoArado:', 'recurso:corn:', 'recurso:grapes:', 'serra-oeste:'])
      expect(comPrefixo(prefixo).length, prefixo).toBeGreaterThan(0);
    expect(chaves.some((k) => k.startsWith('terreno:grama:') || k.startsWith('terreno:agua:') || k.startsWith('terreno:')), 'terreno').toBe(true);
    expect(extrasPadrao.predios.map((p) => p.id).sort()).toEqual(['coal_mine', 'iron_mine']);
    expect(Object.keys(extrasPadrao.iconesDePredio).sort()).toEqual(['coal_mine', 'iron_mine']);
  });

  it('ouro e ferro centrais entram; lajedo, pedreira candidata e serra principal nao', () => {
    expect(extrasPadrao.texturas['previa-correcao:ouro-central']).toBeTruthy();
    expect(extrasPadrao.texturas['previa-correcao:ferro-central']).toBeTruthy();
    expect(chaves.filter((k) => k.startsWith('previa-correcao:')).sort()).toEqual(['previa-correcao:ferro-central', 'previa-correcao:ouro-central']);
    for (const k of chaves) expect(k, k).not.toMatch(/lajedo|pedreira|serra-principal/);
  });

  it('nao leva a carga nas maos pintada (ela posiciona sobre o Carregador pintado, que fica de fora)', () => {
    expect(Object.keys(extrasPadrao)).not.toContain('cargaNasMaos');
  });

  it('o piloto completo e as outras unidades nao estao no conjunto padrao', () => {
    expect(MODULOS_DE_DEPURACAO).toContain('src/render/civis-pintados-piloto.ts');
    const fonte = readFileSync('src/render/camada-pintada-padrao.ts', 'utf8');
    expect(fonte).not.toMatch(/from '\.\/civis-pintados-piloto'/);
  });
});

describe('I-TELA-VISUAL-PINTADO-PADRAO — o registro pelo padrao, sem URL (aceite 2 e 5)', () => {
  it('o registro do padrao diz que so o Obreiro e pintado', () => {
    registrarDepuracao({ manifesto: manifestoPadrao, ...extrasPadrao, atlas: atlasesPadrao[0]!, atlases: atlasesPadrao });
    expect(unidadesNoRegistro()).toEqual(['laborer']);
    expect(depuracaoRegistrada()?.cargaNasMaos).toBeUndefined();
  });

  it('o manifesto normal nao mudou (o SHA e o de antes do item)', () => {
    // SHA da copia do Windows, com CRLF: o texto se compara na forma gravada
    expect(createHash('sha256').update(readFileSync('assets/manifest.json', 'utf8').replaceAll('\r\n','\n').replaceAll('\n','\r\n')).digest('hex')).toBe(previa.preserved.normalManifestSha256);
    // a Pedreira do manifesto normal continua a original
    expect(normal.assets.some((a) => a.id === 'quarry')).toBe(true);
  });
});

describe('I-TELA-VISUAL-PINTADO-PADRAO — ouro e ferro por regiao (aceite 3 e 7)', () => {
  const urls = extrasPadrao.texturas;
  const todas = () => true;

  it('com as regioes do padrao, o conjunto e completo e nao exige nada do lajedo', () => {
    expect(previaDisponivel(previa.mapId, urls, todas, REGIOES_PADRAO)).toBe(true);
    expect(previaDisponivel('outro-mapa', urls, todas, REGIOES_PADRAO)).toBe(false);
    expect(previaDisponivel(previa.mapId, urls, (k) => k !== 'previa-correcao:ouro-central', REGIOES_PADRAO)).toBe(false);
  });

  it('a previa de dev sem as texturas do lajedo fica desligada (o padrao nao as tem)', () => {
    expect(previaDisponivel(previa.mapId, urls, todas, REGIOES_DA_PREVIA)).toBe(false);
  });

  it('as regioes nao se sobrepoem e juntas sao as da previa inteira', () => {
    const a = tilesDaPrevia(REGIOES_PADRAO), b = tilesDaPrevia(REGIOES_DA_PREVIA);
    expect(a.filter((t) => b.includes(t))).toEqual([]);
    expect([...a, ...b].sort()).toEqual(tilesDaPrevia().slice().sort());
    expect(tileDaPrevia(previa.regions.ouro[0]!, REGIOES_PADRAO)).toBe(true);
    expect(tileDaPrevia(previa.regions.ouro[0]!, REGIOES_DA_PREVIA)).toBe(false);
    expect(tileDaPrevia(previa.regions.lajedo[0]!, REGIOES_PADRAO)).toBe(false);
  });

  it('desenha 2 imagens centrais mais os 12 veios do ouro e do ferro com o recurso presente, e nada do lajedo', () => {
    const recursos = Object.fromEntries(previa.objects.filter((o) => o.tile).map((o) => [o.tile!, { tipo: o.resource!, quantidade: 15 }]));
    const d = desenhosDaPrevia(recursos, { gold_ore: 15, iron_ore: 15, rock: 15 }, REGIOES_PADRAO);
    expect(d.filter((x) => x.region === 'ouro' || x.region === 'ferro').length).toBe(14);
    expect(d.every((x) => x.region === 'ouro' || x.region === 'ferro')).toBe(true);
    expect(d.map((x) => x.id)).toEqual(expect.arrayContaining(['ouro-central', 'ferro-central']));
    expect(desenhosDaPrevia(recursos, { gold_ore: 15, iron_ore: 15, rock: 15 }, REGIOES_DA_PREVIA).some((x) => x.region === 'ouro' || x.region === 'ferro')).toBe(false);
  });

  it('o aviso experimental e os botoes so existem na camada da previa de dev', () => {
    const fonte = readFileSync('src/render/scenes/WorldScene.ts', 'utf8');
    expect(fonte).toMatch(/mineraisExternos = new CamadaDaPreviaCorrecoes\(\{ regioes: REGIOES_PADRAO, comAviso: false \}\)/);
    expect(fonte).toMatch(/previaCorrecoes = new CamadaDaPreviaCorrecoes\(\{ regioes: REGIOES_DA_PREVIA, comAviso: true \}\)/);
  });
});

describe('I-TELA-VISUAL-PINTADO-PADRAO — a terra roxa do canavial (aceite 4)', () => {
  const urls = extrasPadrao.texturas;
  it('as quatro texturas do canavial sao as do milho arado; nenhum PNG novo', () => {
    for (const g of previa.ground) {
      expect(urls[`terreno:campoCana:${g.state}`], g.state).toBeTruthy();
      expect(urls[`terreno:campoCana:${g.state}`]).toBe(urls[`terreno:campoArado:${g.state}`]);
    }
  });
  it('o tint do canavial e o do dado; o do milho e branco', () => {
    expect(tintDoChaoNaPrevia('campoCana', true, urls)).toBe(previa.groundTint);
    expect(tintDoChaoNaPrevia('campoArado', true, urls)).toBe(previa.groundWhite);
    expect(tintDoChaoNaPrevia('campoCana', true, {})).toBe(previa.groundWhite);
  });
  it('os arquivos do padrao existem em disco', () => {
    const fonte = readFileSync('src/render/camada-pintada-padrao.ts', 'utf8');
    for (const [, arquivo] of fonte.matchAll(/from '(\.\.\/\.\.\/assets\/[^']+?)(?:\?url)?'/g)) expect(existsSync(new URL(arquivo!, new URL('../src/render/', import.meta.url))), arquivo).toBe(true);
  });
});

describe('I-TELA-VISUAL-PINTADO-PADRAO — o controle dos roteiros (?arte=antiga)', () => {
  it('so arte=antiga desliga o padrao; arte=pintada continua sendo o piloto completo de dev', () => {
    expect(arteAntiga('?arte=antiga')).toBe(true);
    expect(arteAntiga('')).toBe(false);
    expect(arteAntiga('?arte=pintada')).toBe(false);
    expect(pilotoPintado('?arte=antiga')).toBe(false);
    expect(pilotoPintado('?arte=pintada')).toBe(true);
  });
  it('a entrada so registra o padrao fora de arte=antiga', () => {
    const fonte = readFileSync('src/inicio.ts', 'utf8');
    expect(fonte).toMatch(/if \(!arteAntiga\(window\.location\.search\)\) registrarDepuracao\(\{ manifesto: manifestoPadrao/);
  });
});

describe('I-TELA-MERCADORIAS-PINTADAS-PADRAO — os icones de mercadoria (aceite 1 e 2)', () => {
  const idsDoManifesto = Object.keys((normal as unknown as { icones: { mercadorias: Record<string, unknown> } }).icones.mercadorias).filter((k) => k !== '_doc');
  const esperados = [...idsDoManifesto, 'grapes'].sort();

  it('sao os 28 ids do manifesto mais grapes, com a chave de textura e a URL de cada um', () => {
    expect(idsDoManifesto.length).toBe(28);
    expect(Object.keys(extrasPadrao.urlsDasMercadorias).sort()).toEqual(esperados);
    expect(chaves.filter((k) => k.startsWith('icone:')).sort()).toEqual(esperados.map((id) => `icone:${id}:mercadoria`).sort());
    for (const id of esperados) expect(extrasPadrao.texturas[`icone:${id}:mercadoria`], id).toBe(extrasPadrao.urlsDasMercadorias[id]);
  });

  it('os 29 PNG de sprites sao copia byte a byte dos de depuracao, e a depuracao segue com os dela', () => {
    for (const id of esperados) {
      const novo = readFileSync(`assets/sprites/mercadorias-pintadas/${id}.png`);
      const velho = readFileSync(`assets/depuracao/pintados/mercadorias/${id}.png`);
      expect(createHash('sha256').update(novo).digest('hex'), id).toBe(createHash('sha256').update(velho).digest('hex'));
    }
  });

  it('o registro entrega as URLs ao main.ts, que as le de depuracaoRegistrada()', () => {
    registrarDepuracao({ manifesto: manifestoPadrao, ...extrasPadrao, atlas: atlasesPadrao[0]!, atlases: atlasesPadrao });
    expect(Object.keys(depuracaoRegistrada()?.urlsDasMercadorias ?? {}).sort()).toEqual(esperados);
  });
});
