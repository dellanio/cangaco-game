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
import { geometriaDaCanaJuvenilPintada, apoioDaCanaJuvenilPintada, arteDaCanaJuvenilPintada, texturasAdicionaisDaCanaJuvenil } from '../src/render/cana-juvenil-pintada';
import { texturasDaCanaJuvenilPintada } from '../src/render/cana-juvenil-pintada-piloto';
import { texturasDaCanaMaduraPintada } from '../src/render/cana-madura-pintada-piloto';
import { texturasParaCarregar } from '../src/render/sprites';
import type { Manifesto } from '../src/render/manifesto';
import { ESTAGIOS_DA_CULTURA, estagioDaCultura } from '../src/render/crescimento';
import { texturaDoEstagioDaCultura } from '../src/render/culturas-visual';
import { gameData } from '../src/sim/data';
import { ticksParaAmadurecer } from '../src/sim/clima';
import { salvar } from '../src/sim/save';
import { avancar, cenarioDeCanavialDaVila } from './helpers/producao-cenario';
import { recursosDeRender } from '../src/render/mapa';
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
 it('loader adicional e seletor sao exclusivos dos tres estados registrados',()=>{
  const alternativas=texturasDaCanaJuvenilPintada,lista=texturasAdicionaisDaCanaJuvenil({...alternativas,'recurso:grapes:presente':'indevida','recurso:grapes:outono':'indevida'});expect(lista.map(t=>t.chave).sort()).toEqual(['recurso:grapes:semeado','recurso:grapes:muda','recurso:grapes:verde'].sort());for(const t of lista)expect(t.url).toBe(alternativas[t.chave]);expect(texturasAdicionaisDaCanaJuvenil({})).toEqual([]);
  const m={versao:1,assets:[adulto.entradaNormal]}as unknown as Manifesto,base=texturasParaCarregar(m,{[adulto.normal.arquivo]:'normal'},new Set(),undefined,{});expect(base).toHaveLength(1);expect(base[0]!.chave).toBe('recurso:grapes:presente');expect(texturasParaCarregar(m,{[adulto.normal.arquivo]:'normal'},new Set(),undefined,{...alternativas,...texturasDaCanaMaduraPintada})).toHaveLength(1);
  for(const s of cfg.estados){const chave='recurso:grapes:'+s.estado;expect(texturasAdicionaisDaCanaJuvenil({[chave]:alternativas[chave]!})).toEqual([{chave,url:alternativas[chave]}]);const e=s.estado as 'muda';expect(arteDaCanaJuvenilPintada('grapes',4,e,alternativas,k=>k===chave)).toEqual({chave,juvenil:true});expect(arteDaCanaJuvenilPintada('grapes',4,e,{},()=>true)).toBeNull();expect(arteDaCanaJuvenilPintada('grapes',4,e,alternativas,()=>false)).toBeNull();expect(texturaDoEstagioDaCultura('grapes',e,'madura',()=>true)).toEqual({chave:'madura',juvenil:false});}
 });
 it('apoio compensado e exclusoes conservam os ramos anteriores',()=>{
  for(const tile of[32,64,128])for(const s of cfg.estados){const g=geometriaDaCanaJuvenilPintada('grapes',4,s.estado as 'muda',true,tile)!;expect([g.largura,g.altura]).toEqual([tile,tile]);expect(g.emPe).toBe(true);expect(apoioDaCanaJuvenilPintada(g.peX,g.peY,g.altura)).toEqual([tile/2,tile]);}
  for(const e of[...ESTAGIOS_DA_CULTURA,null]){expect(geometriaDaCanaJuvenilPintada('grapes',4,e,false,64)).toBeNull();for(const q of[0,-1]){expect(geometriaDaCanaJuvenilPintada('grapes',q,e,true,64)).toBeNull();expect(arteDaCanaJuvenilPintada('grapes',q,e,texturasDaCanaJuvenilPintada,()=>true)).toBeNull();}for(const tipo of['corn','tree']){expect(geometriaDaCanaJuvenilPintada(tipo,4,e,true,64)).toBeNull();expect(arteDaCanaJuvenilPintada(tipo,4,e,texturasDaCanaJuvenilPintada,()=>true)).toBeNull();}}for(const e of['pronto',null]as const){expect(geometriaDaCanaJuvenilPintada('grapes',4,e,true,64)).toBeNull();expect(arteDaCanaJuvenilPintada('grapes',4,e,texturasDaCanaJuvenilPintada,()=>true)).toBeNull();}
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
