import{readFileSync,mkdirSync,writeFileSync}from'node:fs';
import{createHash}from'node:crypto';
import{describe,it,expect}from'vitest';
import{ itFontes }from'./helpers/fontes-de-arte';
import cfg from'../data/milho-maduro-pintado-piloto.json';

import piloto from'../assets/depuracao/pintados/milho-maduro-manifesto.json';
import{decodePng}from'../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

import{ estagioDaCultura }from'../src/tela/crescimento';

import{gameData}from'../src/sim/data';
import type{GameState,RecursoNoTile}from'../src/sim/state';
import{salvar}from'../src/sim/save';
import{tileMaduro}from'../src/sim/recursos';
import{ticksParaAmadurecer}from'../src/sim/clima';
import{avancar,cenarioDeFazenda}from'./helpers/producao-cenario';
import{recursosDeRender}from'../src/tela/mapa';
const read=(p:string)=>readFileSync('assets/'+p),sha=(p:string)=>createHash('sha256').update(read(p)).digest('hex');
const ler=(p:string)=>decodePng(read(p));
function caixa(a:ReturnType<typeof ler>){let x0=a.width,y0=a.height,x1=-1,y1=-1,borda=0;for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){const alpha=a.data[(y*a.width+x)*4+3]!;if(x===0||y===0||x===a.width-1||y===a.height-1)borda=Math.max(borda,alpha);if(alpha>=cfg.limiar){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}}return{x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1,borda};}
describe('I-ARTE-MILHO-MADURO-PINTADO — planta madura e apoio',()=>{
 it('manifesto alternativo descreve exatamente um PNG real e preserva contrato do id',()=>{
  expect(cfg.tamanho).toEqual([256,384]);expect(cfg.master).toEqual([512,768]);expect(cfg.densidade).toBe(4);expect(cfg.pe).toBe(368);expect(cfg.altura).toBe(328);expect(sha(cfg.anterior2x.arquivo)).toBe('b14001e9a04f86a32bb40c16a2bbc872256171212a049a27ab4c9dd350a3b06d');const antes=ler(cfg.anterior2x.arquivo);expect([antes.width,antes.height]).toEqual(cfg.anterior2x.tamanho);expect(piloto.assets).toHaveLength(1);const e=piloto.assets[0]!;expect(Object.keys(e).sort()).toEqual(['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'].sort());expect(e.id).toBe('corn');expect(e.tipo).toBe('recurso');expect(e.footprint).toEqual([1,1]);expect(e.tamanho).toEqual(cfg.tamanho);expect(e.anchor).toEqual(cfg.anchor);expect(e.estados).toEqual({presente:cfg.arquivo});expect(e.origem.base).toBe(cfg.fonte);expect(e.origem.geracao).toBe(cfg.geracao);expect(e.licenca.length).toBeGreaterThan(0);
 });
 itFontes('fonte,runtime e master comhashes,dimensoes,pes,alturas,margens e escala uniforme registrados',()=>{
  expect(sha(cfg.fonte)).toBe(cfg.sha256Fonte);expect(sha(cfg.arquivo)).toBe(cfg.sha256);expect(sha(cfg.arquivoMaster)).toBe(cfg.sha256Master);
  for(const[p,tamanho,f]of[[cfg.arquivo,cfg.tamanho,1],[cfg.arquivoMaster,cfg.master,2]]as const){const a=ler(p),q=caixa(a);expect([a.width,a.height]).toEqual(tamanho);expect(q.h).toBe(cfg.altura*f);expect(q.w).toBeLessThanOrEqual(cfg.larguraMax*f);expect(q.y1).toBe(cfg.pe*f);expect(q.borda).toBe(0);expect(q.x0).toBeGreaterThan(0);expect(q.y0).toBeGreaterThan(0);}
  const fonte=ler(cfg.fonte),q=caixa(fonte);expect(q.x0).toBeGreaterThan(1);expect(q.y0).toBeGreaterThan(1);expect(q.x1).toBeLessThan(fonte.width-2);expect(q.y1).toBeLessThan(fonte.height-2);
  const r=JSON.parse(readFileSync('assets/base/resources/pintados/corn/maduro/alta-resolucao-4x/presente-relatorio.json','utf8'))as{origem:string;sha256Derivado:string;master:{sha256:string}};expect(r.sha256Derivado).toBe(cfg.sha256);expect(r.master.sha256).toBe(cfg.sha256Master);expect(r.origem).toContain('escala uniforme');
 });
 it('fixture real:step/cenario produz milho pronto;controle sem relogio muda só relogio de um tile',()=>{
  const crescer=recursosDeRender.ticksDeCrescer['corn']!;let s:GameState=cenarioDeFazenda(gameData);
  const prontos=(s:GameState)=>Object.entries(s.recursos).filter(([,r])=>r?.tipo==='corn'&&r.semeadoEm!==undefined&&estagioDaCultura(r,s.tick,ticksParaAmadurecer('corn',crescer,r.semeadoEm))==='pronto');
  for(let i=0;i<20_000&&prontos(s).length===0;i++)s=avancar(s,1,gameData);expect(prontos(s).length).toBeGreaterThan(0);const [chave,recurso]=prontos(s)[0]!;const r=recurso as RecursoNoTile;expect(tileMaduro(s,r,gameData)).toBe(true);
  const semRelogio={...r};delete semRelogio.semeadoEm;const artificial={...s,recursos:{...s.recursos,[chave]:semRelogio}};expect(artificial.recursos[chave]!.quantidade).toBe(s.recursos[chave]!.quantidade);expect(estagioDaCultura(semRelogio,s.tick,crescer)).toBeNull();
  const vazio={...s,recursos:{...s.recursos,[chave]:{...r,quantidade:0}as RecursoNoTile}};
  const dir=process.env['CANGACO_EVIDENCIA_DIR']??'test-output';mkdirSync(dir,{recursive:true});for(const[n,estado]of[['pronto',s],['sem-relogio',artificial],['pousio',vazio]]as const)writeFileSync(dir+'/milho-maduro-pintado-'+n+'.save.txt',salvar(estado));writeFileSync(dir+'/milho-maduro-pintado-posicoes.json',JSON.stringify({chave,tick:s.tick,quantidade:r!.quantidade},null,2));
 },30_000);
});
