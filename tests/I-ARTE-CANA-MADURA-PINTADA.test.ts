import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/cana-madura-pintada-piloto.json';
import milho from '../data/milho-maduro-pintado-piloto.json';
import juvenis from '../data/milho-juvenil-pintado-piloto.json';
import normal from '../assets/manifest.json';
import piloto from '../assets/depuracao/pintados/cana-madura-manifesto.json';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

import { estagioDaCultura } from '../src/tela/crescimento';
import { gameData } from '../src/sim/data';
import type { RecursoNoTile } from '../src/sim/state';
import { ticksParaAmadurecer } from '../src/sim/clima';
import { salvar } from '../src/sim/save';
import { avancar, cenarioDeCanavialDaVila } from './helpers/producao-cenario';
import { recursosDeRender } from '../src/tela/mapa';
const ler=(p:string)=>decodePng(readFileSync('assets/'+p));
const sha=(p:string)=>createHash('sha256').update(readFileSync('assets/'+p)).digest('hex');
function caixa(p:string){const a=ler(p);let x0=a.width,y0=a.height,x1=-1,y1=-1,borda=0;for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){const v=a.data[(y*a.width+x)*4+3]!;if(x===0||y===0||x===a.width-1||y===a.height-1)borda=Math.max(borda,v);if(v>=128){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}}return {w:x1-x0+1,h:y1-y0+1,x0,y0,x1,y1,borda,tamanho:[a.width,a.height]};}
describe('I-ARTE-CANA-MADURA-PINTADA — colmos adultos4x',()=>{
 itFontes('mede PNG,master,fonte,registro e proveniencia',()=>{
  expect(cfg.tamanho).toEqual([256,384]);expect(cfg.master).toEqual([512,768]);expect(cfg.densidade).toBe(4);expect(cfg.pe).toBe(368);expect(cfg.altura).toBe(344);expect(cfg.anchor).toEqual([.5,1]);expect(sha(cfg.fonte)).toBe(cfg.sha256Fonte);expect(sha(cfg.arquivo)).toBe(cfg.sha256);expect(sha(cfg.arquivoMaster)).toBe(cfg.sha256Master);expect(cfg.geracao).toMatch(/^exec-/);
  const f=caixa(cfg.fonte);expect(f.x0).toBeGreaterThan(1);expect(f.y0).toBeGreaterThan(1);expect(f.x1).toBeLessThan(f.tamanho[0]!-2);expect(f.y1).toBeLessThan(f.tamanho[1]!-2);
  for(const[p,tamanho,fator]of[[cfg.arquivo,cfg.tamanho,1],[cfg.arquivoMaster,cfg.master,2]]as const){const b=caixa(p);expect(b.tamanho).toEqual(tamanho);expect(b.h).toBe(344*fator);expect(b.w).toBeLessThanOrEqual(224*fator);expect(b.y1).toBe(368*fator);expect(b.borda).toBe(0);}
  const r=JSON.parse(readFileSync('assets/'+cfg.relatorio,'utf8'));expect(r.sha256Derivado).toBe(cfg.sha256);expect(r.master.sha256).toBe(cfg.sha256Master);expect(r.origem).toContain('escala uniforme');
 });
 itFontes('manifesto descreve somente presente e preserva normal e milho',()=>{
  expect(piloto.assets).toHaveLength(1);const e=piloto.assets[0]!;expect(Object.keys(e).sort()).toEqual(['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'].sort());expect(e.id).toBe('grapes');expect(e.tipo).toBe('recurso');expect(e.footprint).toEqual([1,1]);expect(e.anchor).toEqual(cfg.anchor);expect(e.tamanho).toEqual(cfg.tamanho);expect(e.estados).toEqual({presente:cfg.arquivo});expect(e.licenca.length).toBeGreaterThan(0);expect(e.origem.base).toBe(cfg.fonte);expect(e.origem.geracao).toBe(cfg.geracao);
  expect(normal.assets.find(a=>a.id==='grapes'&&a.tipo==='recurso')).toEqual(cfg.entradaNormal);expect(sha(cfg.normal.arquivo)).toBe(cfg.normal.sha256);expect(sha(milho.arquivo)).toBe(milho.sha256);expect(sha(milho.arquivoMaster)).toBe(milho.sha256Master);for(const s of juvenis.estados)expect(sha(s.arquivo)).toBe(s.sha256);
 });
 it('step produz cana pronta;fixtures sem relogio e pousio isolam o controle',()=>{
  let s=cenarioDeCanavialDaVila(gameData);const crescer=recursosDeRender.ticksDeCrescer.grapes!;
  const pronta=()=>Object.keys(s.recursos).find(k=>{const r=s.recursos[k];return r?.tipo==='grapes'&&r.quantidade>0&&r.semeadoEm!==undefined&&estagioDaCultura(r,s.tick,ticksParaAmadurecer('grapes',crescer,r.semeadoEm))==='pronto';});let chave=pronta();for(let i=0;i<20000&&!chave;i++){s=avancar(s,1,gameData);chave=pronta();}expect(chave).toBeDefined();if(!chave)throw Error('sem cana pronta');const r=s.recursos[chave]!,semRelogio={...r};delete semRelogio.semeadoEm;const artificial={...s,recursos:{...s.recursos,[chave]:semRelogio}},vazio={...s,recursos:{...s.recursos,[chave]:{...r,quantidade:0}as RecursoNoTile}};expect(artificial.recursos[chave]!.quantidade).toBe(r.quantidade);expect(estagioDaCultura(semRelogio,s.tick,crescer)).toBeNull();
  const dir=process.env['CANGACO_EVIDENCIA_DIR']??'test-output';mkdirSync(dir,{recursive:true});for(const[n,estado]of[['pronto',s],['sem-relogio',artificial],['pousio',vazio]]as const)writeFileSync(dir+'/cana-madura-pintada-'+n+'.save.txt',salvar(estado));writeFileSync(dir+'/cana-madura-pintada-posicoes.json',JSON.stringify({chave,tick:s.tick,quantidade:r.quantidade},null,2));
 },30000);
});
