import arvoreSeca from '../data/arvore-seca-pintada-piloto.json';
import macambira from '../data/macambira-pintada-piloto.json';
import xiqueXique from '../data/xique-xique-pintado-piloto.json';
import facheiro from '../data/facheiro-pintado-piloto.json';
import mandacaru from '../data/mandacaru-pintado-piloto.json';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/vegetacao-juvenil-pintada-piloto.json';
import adulto from '../data/vegetacao-pintada-piloto.json';
import piloto from '../assets/depuracao/pintados/vegetacao-manifesto.json';
import normal from '../assets/manifest.json';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import {createInitialState} from '../src/sim/state';
import type {GameState,Unidade} from '../src/sim/state';
import {gameData} from '../src/sim/data';
import {step} from '../src/sim/tick';
import {salvar,carregar} from '../src/sim/save';
import {especieNoTile} from '../src/sim/caatinga';
import {condicaoCheiaDoTipo} from '../src/sim/condicao';
import {estadoDeCrescimento,temArteJuvenilDaEspecie} from '../src/render/crescimento';
const sha=(p:string):string=>createHash('sha256').update(readFileSync('assets/'+p)).digest('hex');
function caixa(a:ReturnType<typeof decodePng>){let x0=a.width,y0=a.height,x1=-1,y1=-1;for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++)if(a.data[(y*a.width+x)*4+3]!>=cfg.limiar){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}return{x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1};}
describe('I-ARTE-JUAZEIRO-JUVENIL-PINTADO — tres desenhos proprios no relogio real',()=>{
 itFontes('troca exatamente tres caminhos;preserva adultos,15estados e15PNGs normais',()=>{
  expect(Object.keys(cfg.estados).sort()).toEqual(['crescendo_1','crescendo_2','muda']);
  const e=piloto.assets[0]!;for(const k of ['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'])expect(e).toHaveProperty(k);
  expect(e.anchor).toEqual(cfg.anchor);expect(e.tamanho).toEqual(cfg.tamanho);expect(e.footprint).toEqual([1,1]);
  const old=normal.assets.find(a=>a.tipo==='vegetacao'&&a.id==='tree')!;expect(Object.keys(e.estados).sort()).toEqual(Object.keys(old.estados).sort());expect(Object.keys(e.estados)).toHaveLength(15);
  const novos:Record<string,{arquivo:string}>={...adulto.estados,...cfg.estados,...mandacaru.estados,...facheiro.estados,...xiqueXique.estados,...macambira.estados,...arvoreSeca.estados};
  for(const [s,v]of Object.entries(adulto.normais)){expect((old.estados as Record<string,string>)[s]).toBe(v.arquivo);expect(sha(v.arquivo)).toBe(v.sha256);expect((e.estados as Record<string,string>)[s]).toBe(novos[s]?.arquivo??v.arquivo);}
  for(const v of Object.values(adulto.estados)){expect(sha(v.arquivo)).toBe(v.sha256Derivado);expect(sha(v.base)).toBe(v.sha256);}
 });
 for(const [s,v]of Object.entries(cfg.estados))itFontes(`${s}: PNG real,fotos fonte e master;medidas e pe`,()=>{
  expect(sha(v.base)).toBe(v.sha256);expect(sha(v.arquivo)).toBe(v.sha256Derivado);expect(v.geracao).toMatch(/^exec-/);
  const a=decodePng(readFileSync('assets/'+v.arquivo)),b=caixa(a),m=decodePng(readFileSync('assets/'+v.master));
  expect([a.width,a.height]).toEqual(cfg.tamanho);expect([m.width,m.height]).toEqual(cfg.tamanho.map(n=>n*2));expect(caixa(m).y1).toBe(cfg.pe*2);
  expect(b.h).toBe(v.altura);expect(b.w).toBeLessThanOrEqual(v.larguraMax);expect(b.y1).toBe(cfg.pe);expect(b.x0).toBeGreaterThan(0);expect(b.x1).toBeLessThan(a.width-1);expect(b.y0).toBeGreaterThan(0);expect(b.y1).toBeLessThan(a.height-1);
 });
 it('mesmo tile percorre os4estados por step;quantidade e semeadura preservadas',()=>{
  const inicial=createInitialState(1),gx=37+(gameData.mapa.origemProcedural?.gx??0),gy=23+(gameData.mapa.origemProcedural?.gy??0),key=`${gx},${gy}`,original=inicial.recursos[key]!;
  expect(original.tipo).toBe('tree');expect(especieNoTile(gx,gy,original)).toBe('presente');expect(temArteJuvenilDaEspecie('tree','presente')).toBe(true);
  // Fixture isola vizinhos;nenhuma alteracao no mapa de jogo.
  const recursos=Object.fromEntries(Object.entries(inicial.recursos).filter(([k])=>{if(k===key)return true;const[x,y]=k.split(',').map(Number) as[number,number];return Math.abs(x-gx)>3||Math.abs(y-gy)>3;}));recursos[key]={...original,semeadoEm:0};
  const porId:Record<string,Unidade>={},ordem:string[]=[];['serf','woodcutter'].forEach((tipo,i)=>{const id='juvenil-'+tipo;porId[id]={id,tipo,lado:0,gx:gx+(i===0?-2:2),gy,fsm:'ocioso',fsmData:{},condicao:condicaoCheiaDoTipo(tipo)};ordem.push(id);});
  let s:GameState={...inicial,tick:0,recursos,unidades:{porId,ordem}};
  const crescer=gameData.recursos.tipos.tree!.reposicao!.ticksDeCrescer,fronteiras=[{estado:'muda',tick:0},{estado:'crescendo_1',tick:Math.ceil(crescer/3)},{estado:'crescendo_2',tick:Math.ceil(2*crescer/3)},{estado:'presente',tick:crescer}];
  const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';mkdirSync(dir,{recursive:true});const save=salvar(s);expect(carregar(save)).toEqual(s);writeFileSync(dir+'/juazeiro-juvenil.save.json',save);
  for(const f of fronteiras){while(s.tick<f.tick)s=step(s,[]);expect(estadoDeCrescimento(s.recursos[key],s.tick,crescer)??'presente').toBe(f.estado);expect(s.recursos[key]).toEqual({...original,semeadoEm:0});}
  writeFileSync(dir+'/juazeiro-juvenil-posicoes.json',JSON.stringify({key,gx,gy,ids:ordem,quantidade:original.quantidade,fronteiras,crescer},null,2));
 });
});
