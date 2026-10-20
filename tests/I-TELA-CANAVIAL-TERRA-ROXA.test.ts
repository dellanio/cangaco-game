import { describe,it,expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import cfg from '../data/previa-correcoes-pintadas.json';
import milho from '../data/chao-arado-pintado-piloto.json';
import { comPrevia } from '../src/render/previa-correcoes-pintadas-piloto';
import { tintDoChaoNaPrevia } from '../src/render/previa-correcoes-pintadas';
import { texturasDoChaoAradoPintado } from '../src/render/chao-arado-pintado-piloto';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
describe('I-TELA-CANAVIAL-TERRA-ROXA — mesmos sulcos do milho',()=>{
 it('reutiliza quatro URLs exatas sem mudar a base nem registrar candidatas antigas',()=>{
  const base={texturas:{...texturasDoChaoAradoPintado}},antes=JSON.stringify(base),r=comPrevia(base);
  expect(JSON.stringify(base)).toBe(antes);
  for(const g of cfg.ground){expect(r.texturas['terreno:campoCana:'+g.state]).toBe(base.texturas['terreno:campoArado:'+g.state]);expect(r.texturas).not.toHaveProperty('previa-correcao:'+g.id);}
 });
 it('aplica tint somente a cana com previa e quatro fontes iguais; fallback integral',()=>{
  const urls=comPrevia({texturas:texturasDoChaoAradoPintado}).texturas;
  expect(tintDoChaoNaPrevia('campoCana',true,urls)).toBe(cfg.groundTint);
  for(const chao of ['campoArado','grama'])expect(tintDoChaoNaPrevia(chao,true,urls)).toBe(cfg.groundWhite);
  expect(tintDoChaoNaPrevia('campoCana',false,urls)).toBe(cfg.groundWhite);
  for(const g of cfg.ground){const parcial={...urls};delete parcial['terreno:campoArado:'+g.state];expect(tintDoChaoNaPrevia('campoCana',true,parcial)).toBe(cfg.groundWhite);}
  expect(comPrevia({texturas:{preservada:'url'}}).texturas).not.toHaveProperty('terreno:campoCana:padrao');
 });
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
