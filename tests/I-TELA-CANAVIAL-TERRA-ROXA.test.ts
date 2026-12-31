import { describe,it,expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import cfg from '../data/previa-correcoes-pintadas.json';
import milho from '../data/chao-arado-pintado-piloto.json';

import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
describe('I-TELA-CANAVIAL-TERRA-ROXA — mesmos sulcos do milho',()=>{
 it('mede PNG64x64 opaco e SHA preservado; multiplicacao escurece sem alterar alfa',()=>{
  const canais=[(cfg.groundTint>>16)&255,(cfg.groundTint>>8)&255,cfg.groundTint&255];
  expect(canais.every(n=>n>0&&n<255)).toBe(true);expect(canais[0]).toBeGreaterThan(canais[1]!);
  for(const a of Object.values(milho.arquivos)){
   const b=readFileSync('assets/'+a.arquivo);expect(createHash('sha256').update(b).digest('hex')).toBe(a.sha256);
   const p=decodePng(b);expect([p.width,p.height]).toEqual([64,64]);let antes=0,depois=0;
   for(let i=0;i<p.data.length;i+=4){expect(p.data[i+3]).toBe(255);for(let c=0;c<3;c++){antes+=p.data[i+c]!;depois+=p.data[i+c]!*canais[c]!/255;}}
   expect(depois).toBeLessThan(antes);
  }
 });
});
