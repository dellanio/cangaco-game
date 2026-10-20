import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/milho-juvenil-pintado-piloto.json';
import adulto from '../data/milho-maduro-pintado-piloto.json';
import normal from '../assets/manifest.json';
import piloto from '../assets/depuracao/pintados/milho-juvenil-manifesto.json';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import { geometriaDoMilhoJuvenilPintado, apoioDoMilhoJuvenilPintado } from '../src/render/milho-juvenil-pintado';
import { texturasDoMilhoJuvenilPintado } from '../src/render/milho-juvenil-pintado-piloto';
import { texturasDoMilhoMaduroPintado } from '../src/render/milho-maduro-pintado-piloto';
import { texturasParaCarregar } from '../src/render/sprites';
import type { Manifesto } from '../src/render/manifesto';
import { ESTAGIOS_DA_CULTURA, estagioDaCultura } from '../src/render/crescimento';
import { gameData } from '../src/sim/data';
import { ticksParaAmadurecer } from '../src/sim/clima';
import { salvar } from '../src/sim/save';
import { avancar, cenarioDeFazenda } from './helpers/producao-cenario';
import { recursosDeRender } from '../src/render/mapa';
const ler=(p:string)=>decodePng(readFileSync('assets/'+p));
const sha=(p:string)=>createHash('sha256').update(readFileSync('assets/'+p)).digest('hex');
function caixa(p:string){const a=ler(p);let x0=a.width,y0=a.height,x1=-1,y1=-1,borda=0;for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){const v=a.data[(y*a.width+x)*4+3]!;if(x===0||y===0||x===a.width-1||y===a.height-1)borda=Math.max(borda,v);if(v>=128){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}}return {w:x1-x0+1,h:y1-y0+1,x0,y0,x1,y1,borda,tamanho:[a.width,a.height]};}
describe('I-ARTE-MILHO-JUVENIL-PINTADO — tres idades com apoio e densidade4',()=>{
 itFontes('mede os tres pares PNG/master e fontes com origem rastreavel',()=>{
  expect(cfg.tamanho).toEqual([256,256]);expect(cfg.master).toEqual([512,512]);expect(cfg.densidade).toBe(4);expect(cfg.pe).toBe(248);expect(cfg.anchor).toEqual([.5,1]);expect(cfg.estados.map(s=>s.estado)).toEqual(['semeado','muda','verde']);expect(cfg.estados.map(s=>s.altura)).toEqual([40,96,176]);expect(piloto.assets).toHaveLength(1);
  const e=piloto.assets[0]!;expect(Object.keys(e).sort()).toEqual(['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'].sort());expect(e.id).toBe('corn');expect(e.tipo).toBe('recurso');expect(e.footprint).toEqual([1,1]);expect(e.anchor).toEqual(cfg.anchor);expect(e.tamanho).toEqual(cfg.tamanho);expect(Object.keys(e.estados).sort()).toEqual(['muda','semeado','verde']);expect(e.licenca.length).toBeGreaterThan(0);
  for(const s of cfg.estados){expect((e.estados as Record<string,string>)[s.estado]).toBe(s.arquivo);expect(sha(s.fonte)).toBe(s.sha256Fonte);expect(s.geracao).toMatch(/^exec-/);expect(sha(s.arquivo)).toBe(s.sha256);expect(sha(s.arquivoMaster)).toBe(s.sha256Master);const f=caixa(s.fonte);expect(f.x0).toBeGreaterThan(1);expect(f.y0).toBeGreaterThan(1);expect(f.x1).toBeLessThan(f.tamanho[0]!-2);expect(f.y1).toBeLessThan(f.tamanho[1]!-2);
   for(const [p,tamanho,fator]of [[s.arquivo,cfg.tamanho,1],[s.arquivoMaster,cfg.master,2]]as const){const b=caixa(p);expect(b.tamanho).toEqual(tamanho);expect(b.h).toBe(s.altura*fator);expect(b.w).toBeLessThanOrEqual(224*fator);expect(b.y1).toBe(248*fator);expect(b.borda).toBe(0);}
   const r=JSON.parse(readFileSync('assets/'+s.relatorio,'utf8'));expect(r.sha256Derivado).toBe(s.sha256);expect(r.master.sha256).toBe(s.sha256Master);expect(r.origem).toContain('escala uniforme');expect(e.origem.estados).toHaveProperty(s.estado);
  }
 });
 itFontes('mantem quatro estados normais e toda arte adulta4x intactos',()=>{
  expect(normal.assets.find(a=>a.id==='corn'&&a.tipo==='recurso')).toEqual(adulto.entradaNormal);for(const v of Object.values(adulto.normais))expect(sha(v.arquivo)).toBe(v.sha256);
  expect(sha(adulto.arquivo)).toBe('281b0468e0730a09c55b67797a17ad9e92a4200c313014e438b65f9e2beba563');expect(sha(adulto.arquivoMaster)).toBe('6f7b3df1663d8674af97509542fdd754b6e81faff948f314812b9583df23b4d9');expect(sha(adulto.fonte)).toBe(adulto.sha256Fonte);
 });
 it('compensa margem inferior sem mudar apoio e seleciona somente juvenis positivos',()=>{
  for(const tile of[32,64,128])for(const s of cfg.estados){const g=geometriaDoMilhoJuvenilPintado('corn',4,s.estado as 'muda',true,tile)!;expect(g.emPe).toBe(true);expect([g.largura,g.altura]).toEqual([tile,tile]);expect(g.peX).toBe(tile/2);expect(apoioDoMilhoJuvenilPintado(g.peX,g.peY,g.altura)).toEqual([tile/2,tile]);}
  for(const e of [...ESTAGIOS_DA_CULTURA,null]){expect(geometriaDoMilhoJuvenilPintado('corn',4,e,false,64)).toBeNull();for(const q of[0,-1])expect(geometriaDoMilhoJuvenilPintado('corn',q,e,true,64)).toBeNull();for(const tipo of['grapes','tree'])expect(geometriaDoMilhoJuvenilPintado(tipo,4,e,true,64)).toBeNull();}for(const e of['pronto',null]as const)expect(geometriaDoMilhoJuvenilPintado('corn',4,e,true,64)).toBeNull();
 });
 it('loader de tres alternativas combina com adulta sem estados novos',()=>{
  expect(Object.keys(texturasDoMilhoJuvenilPintado).sort()).toEqual(['recurso:corn:muda','recurso:corn:semeado','recurso:corn:verde']);expect(Object.keys(texturasDoMilhoMaduroPintado)).toEqual(['recurso:corn:presente']);const e=adulto.entradaNormal,m={versao:1,assets:[e]}as unknown as Manifesto,urls=Object.fromEntries(Object.values(e.estados).map(p=>[p,'normal:'+p]));const alternativas={...texturasDoMilhoJuvenilPintado,...texturasDoMilhoMaduroPintado};const lista=texturasParaCarregar(m,urls,new Set(),undefined,alternativas);expect(lista).toHaveLength(4);for(const t of lista)expect(t.url).toBe(alternativas[t.chave]);expect(texturasParaCarregar(m,urls,new Set(['corn']),undefined,alternativas)).toEqual(lista);
 });
 it('fixture pelo step contem as quatro idades simultaneas, sem adulterar relogios',()=>{
  let s=cenarioDeFazenda(gameData);const crescer=recursosDeRender.ticksDeCrescer.corn!;
  const posicoes=()=>Object.fromEntries(ESTAGIOS_DA_CULTURA.map(e=>[e,Object.keys(s.recursos).find(k=>{const r=s.recursos[k];return r?.tipo==='corn'&&r.quantidade>0&&r.semeadoEm!==undefined&&estagioDaCultura(r,s.tick,ticksParaAmadurecer('corn',crescer,r.semeadoEm))===e;})]));
  let p=posicoes();for(let i=0;i<20000&&Object.values(p).some(v=>v===undefined);i++){s=avancar(s,1,gameData);p=posicoes();}for(const e of ESTAGIOS_DA_CULTURA)expect(p[e],e).toBeDefined();
  const dir=process.env['CANGACO_EVIDENCIA_DIR']??'test-output';mkdirSync(dir,{recursive:true});writeFileSync(dir+'/milho-juvenil-pintado.save.txt',salvar(s));writeFileSync(dir+'/milho-juvenil-pintado-posicoes.json',JSON.stringify({tick:s.tick,posicoes:p},null,2));
 },30000);
});
