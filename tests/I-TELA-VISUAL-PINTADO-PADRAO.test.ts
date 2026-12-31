import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import previa from '../data/previa-correcoes-pintadas.json';
import normal from '../assets/manifest.json';

describe('I-TELA-VISUAL-PINTADO-PADRAO — o registro pelo padrao, sem URL (aceite 2 e 5)', () => {

  it('o manifesto normal nao mudou (o SHA e o de antes do item)', () => {
    // SHA da copia do Windows, com CRLF: o texto se compara na forma gravada
    expect(createHash('sha256').update(readFileSync('assets/manifest.json', 'utf8').replaceAll('\r\n','\n').replaceAll('\n','\r\n')).digest('hex')).toBe(previa.preserved.normalManifestSha256);
    // a Pedreira do manifesto normal continua a original
    expect(normal.assets.some((a) => a.id === 'quarry')).toBe(true);
  });
});

describe('I-TELA-MERCADORIAS-PINTADAS-PADRAO — os icones de mercadoria (aceite 1 e 2)', () => {
  const idsDoManifesto = Object.keys((normal as unknown as { icones: { mercadorias: Record<string, unknown> } }).icones.mercadorias).filter((k) => k !== '_doc');
  const esperados = [...idsDoManifesto, 'grapes'].sort();

  it('os 29 PNG de sprites sao copia byte a byte dos de depuracao, e a depuracao segue com os dela', () => {
    for (const id of esperados) {
      const novo = readFileSync(`assets/sprites/mercadorias-pintadas/${id}.png`);
      const velho = readFileSync(`assets/depuracao/pintados/mercadorias/${id}.png`);
      expect(createHash('sha256').update(novo).digest('hex'), id).toBe(createHash('sha256').update(velho).digest('hex'));
    }
  });
});
