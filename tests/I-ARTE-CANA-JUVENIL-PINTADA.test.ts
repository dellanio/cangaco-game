import { canPlowField, comOTileArado } from '../src/sim/campos';
import { caixaDoPredio } from '../src/sim/footprint';
import { receitaDoTipo } from '../src/sim/producao';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/cana-juvenil-pintada-piloto.json';
import adulto from '../data/cana-madura-pintada-piloto.json';
import milho from '../data/milho-maduro-pintado-piloto.json';
import milhoJuvenil from '../data/milho-juvenil-pintado-piloto.json';
import normal from '../assets/manifest.json';
import piloto from '../assets/depuracao/pintados/cana-juvenil-manifesto.json';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

import { ESTAGIOS_DA_CULTURA, estagioDaCultura } from '../src/tela/crescimento';

import { gameData } from '../src/sim/data';
import { ticksParaAmadurecer } from '../src/sim/clima';
import { salvar } from '../src/sim/save';
import { avancar, cenarioDeCanavialDaVila } from './helpers/producao-cenario';
import { recursosDeRender } from '../src/tela/mapa';
const ler=(p:string)=>decodePng(readFileSync('assets/'+p));
const sha=(p:string)=>createHash('sha256').update(readFileSync('assets/'+p)).digest('hex');
function caixa(p:string){const a=ler(p);let x0=a.width,y0=a.height,x1=-1,y1=-1,borda=0;for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){const v=a.data[(y*a.width+x)*4+3]!;if(x===0||y===0||x===a.width-1||y===a.height-1)borda=Math.max(borda,v);if(v>=128){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}}return {w:x1-x0+1,h:y1-y0+1,x0,y0,x1,y1,borda,tamanho:[a.width,a.height]};}
describe('I-ARTE-CANA-JUVENIL-PINTADA — idades proprias de cana4x',()=>{
 itFontes('mede tres fontes e pares PNG/master com origem',()=>{
  expect(cfg.tamanho).toEqual([256,256]);expect(cfg.master).toEqual([512,512]);expect(cfg.densidade).toBe(4);expect(cfg.pe).toBe(248);expect(cfg.anchor).toEqual([.5,1]);expect(cfg.estados.map(s=>s.estado)).toEqual(['semeado','muda','verde']);expect(cfg.estados.map(s=>s.altura)).toEqual([40,96,176]);expect(piloto.assets).toHaveLength(1);const e=piloto.assets[0]!;expect(Object.keys(e).sort()).toEqual(['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'].sort());expect(e.id).toBe('grapes');expect(e.tipo).toBe('recurso');expect(e.footprint).toEqual([1,1]);expect(e.anchor).toEqual(cfg.anchor);expect(e.tamanho).toEqual(cfg.tamanho);expect(Object.keys(e.estados).sort()).toEqual(['muda','semeado','verde']);expect(e.licenca.length).toBeGreaterThan(0);
  for(const s of cfg.estados){expect((e.estados as Record<string,string>)[s.estado]).toBe(s.arquivo);expect(sha(s.fonte)).toBe(s.sha256Fonte);expect(s.geracao).toMatch(/^exec-/);expect(sha(s.arquivo)).toBe(s.sha256);expect(sha(s.arquivoMaster)).toBe(s.sha256Master);const f=caixa(s.fonte);expect(f.x0).toBeGreaterThan(1);expect(f.y0).toBeGreaterThan(1);expect(f.x1).toBeLessThan(f.tamanho[0]!-2);expect(f.y1).toBeLessThan(f.tamanho[1]!-2);
   for(const[p,tamanho,fator]of[[s.arquivo,cfg.tamanho,1],[s.arquivoMaster,cfg.master,2]]as const){const b=caixa(p);expect(b.tamanho).toEqual(tamanho);expect(b.h).toBe(s.altura*fator);expect(b.w).toBeLessThanOrEqual(224*fator);expect(b.y1).toBe(248*fator);expect(b.borda).toBe(0);}const r=JSON.parse(readFileSync('assets/'+s.relatorio,'utf8'));expect(r.sha256Derivado).toBe(s.sha256);expect(r.master.sha256).toBe(s.sha256Master);expect(r.origem).toContain('escala uniforme');expect(e.origem.estados).toHaveProperty(s.estado);
  }
 });
 itFontes('conserva manifesto e PNG normais e adulta/milho4x',()=>{
  expect(normal.assets.find(a=>a.id==='grapes'&&a.tipo==='recurso')).toEqual(adulto.entradaNormal);expect(Object.keys(adulto.entradaNormal.estados)).toEqual(['presente']);expect(sha(adulto.normal.arquivo)).toBe(adulto.normal.sha256);expect(sha(adulto.arquivo)).toBe(adulto.sha256);expect(sha(adulto.arquivoMaster)).toBe(adulto.sha256Master);expect(sha(adulto.fonte)).toBe(adulto.sha256Fonte);expect(sha(milho.arquivo)).toBe(milho.sha256);for(const s of milhoJuvenil.estados)expect(sha(s.arquivo)).toBe(s.sha256);
 });
 it('step gera quatro idades simultaneas sem adulterar relogios',()=>{
  let s=cenarioDeCanavialDaVila(gameData);
  // A fixture original so alcanca quatro partidos: todos sao plantados em181ticks,
  // insuficientes para quatro idades simultaneas. O setup amplia o campo, como
  // cenarioDeCanavial: canPlowField/comOTileArado, sem relogio; so o step planta.
  const p1=s.predios.porId.c1!,caixa=caixaDoPredio(p1,gameData)!,colheita=receitaDoTipo('wineyard',gameData)!.colheita!;
  const camposAdicionados:string[]=[];
  for(let gy=caixa.y0-colheita.alcance;gy<caixa.y1+colheita.alcance;gy++)for(let gx=caixa.x0-colheita.alcance;gx<caixa.x1+colheita.alcance;gx++){
   const chave=`${gx},${gy}`,t={gx,gy};if(s.recursos[chave]||!canPlowField(s,'grapes',[t],gameData).ok)continue;
   const arado=comOTileArado({...s,camposPlanejados:{...s.camposPlanejados,[chave]:'grapes'}},t,gameData);
   if(!arado)throw Error('setup nao arou '+chave);s=arado;camposAdicionados.push(chave);
   expect(s.recursos[chave]!.quantidade).toBe(0);expect(s.recursos[chave]!.semeadoEm).toBeUndefined();
  }
  expect(camposAdicionados.length).toBeGreaterThan(0);
  const crescer=recursosDeRender.ticksDeCrescer.grapes!;const posicoes=()=>Object.fromEntries(ESTAGIOS_DA_CULTURA.map(e=>[e,Object.keys(s.recursos).find(k=>{const r=s.recursos[k];return r?.tipo==='grapes'&&r.quantidade>0&&r.semeadoEm!==undefined&&estagioDaCultura(r,s.tick,ticksParaAmadurecer('grapes',crescer,r.semeadoEm))===e;})]));let p=posicoes();for(let i=0;i<20000&&Object.values(p).some(v=>v===undefined);i++){s=avancar(s,1,gameData);p=posicoes();}for(const e of ESTAGIOS_DA_CULTURA)expect(p[e],e).toBeDefined();const dir=process.env['CANGACO_EVIDENCIA_DIR']??'test-output';mkdirSync(dir,{recursive:true});writeFileSync(dir+'/cana-juvenil-pintada.save.txt',salvar(s));writeFileSync(dir+'/cana-juvenil-pintada-posicoes.json',JSON.stringify({tick:s.tick,posicoes:p,camposAdicionados},null,2));
 },30000);
});
