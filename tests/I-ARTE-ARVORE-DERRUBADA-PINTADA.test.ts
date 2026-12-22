import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import {itFontes} from './helpers/fontes-de-arte';
import cfg from '../data/arvore-derrubada-pintada-piloto.json';
import piloto from '../assets/depuracao/pintados/arvore-caida-manifesto.json';
import normal from '../assets/manifest.json';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import {texturasDaArvoreDerrubadaPintada} from '../src/render/arvore-derrubada-pintada-piloto';
import {texturasParaCarregar} from '../src/render/sprites';
import {escalaPelaResolucaoDaVegetacao} from '../src/render/resolucao-da-vegetacao';
import type {Manifesto} from '../src/render/manifesto';
import {arvoreNaTela,arvoreQueCorta,troncosACaminho} from '../src/render/corte-da-arvore';
import {carregar,salvar} from '../src/sim/save';
import {step} from '../src/sim/tick';
import {gameData} from '../src/sim/data';
import {especieColhivel} from '../src/sim/caatinga';
import {naVila} from './helpers/ancoras';
// a arvore da fixture, contada do armazem
const alvo=naVila(8,-7),ALVO=`${alvo.gx},${alvo.gy}`;
const sha=(p:string)=>createHash('sha256').update(readFileSync('assets/'+p)).digest('hex');
function medir(p:string){const a=decodePng(readFileSync('assets/'+p));let n=0,x0=a.width,y0=a.height,x1=-1,y1=-1,alcance=0,centro=0;const[xc,yc]=cfg.corteTextura;
 for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++)if(a.data[(y*a.width+x)*4+3]!>=cfg.limiar){n++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);alcance=Math.max(alcance,Math.hypot(x-xc!,y-yc!));if(Math.abs(x-xc!)<cfg.regiaoDoCorte/2&&Math.abs(y-yc!)<cfg.regiaoDoCorte/2)centro++;}
 return{a,n,x0,y0,x1,y1,alcance,centro};}
describe('I-ARTE-ARVORE-DERRUBADA-PINTADA — quatro estagios registrados',()=>{
 it('manifesto separado tem8campos,estados exatos e preserva entrada/PNGs normais',()=>{
  expect(piloto.assets).toHaveLength(1);const e=piloto.assets[0]!;
  for(const k of ['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'])expect(e).toHaveProperty(k);
  expect(e.id).toBe('arvore-caida');expect(e.tipo).toBe('trabalho');expect(e.footprint).toEqual([1,1]);expect(e.tamanho).toEqual(cfg.tamanhoTextura);expect(e.anchor).toEqual(cfg.anchor);
  expect(Object.keys(e.estados).sort()).toEqual(['caida_1','caida_2','caida_3','caida_4']);expect(Object.keys(cfg.estados).sort()).toEqual(Object.keys(e.estados).sort());
  const old=normal.assets.find(a=>a.id==='arvore-caida'&&a.tipo==='trabalho')!;expect(old).toEqual(cfg.entradaNormal);
  for(const[s,v]of Object.entries(cfg.normais)){expect((old.estados as Record<string,string>)[s]).toBe(v.arquivo);expect(sha(v.arquivo)).toBe(v.sha256);}
 });
 for(const[s,v]of Object.entries(cfg.estados))itFontes(s+': fonte/PNG/proveniencia,margens e madeira no corte basal',()=>{
  expect(v.geracao).toMatch(/^exec-/);expect(sha(v.base)).toBe(v.sha256Fonte);expect(sha(v.arquivo)).toBe(v.sha256Derivado);expect(readFileSync('assets/'+v.prompt,'utf8').length).toBeGreaterThan(0);
  const q=medir(v.arquivo);expect([q.a.width,q.a.height]).toEqual(cfg.tamanhoTextura);expect(q.x0).toBeGreaterThan(0);expect(q.y0).toBeGreaterThan(0);expect(q.x1).toBeLessThan(q.a.width-1);expect(q.y1).toBeLessThan(q.a.height-1);expect(q.x1-q.x0+1).toBeLessThanOrEqual(cfg.larguraMax);expect(q.y1-q.y0+1).toBeLessThanOrEqual(cfg.alturaMax);expect(q.centro).toBeGreaterThan(cfg.regiaoDoCorte);expect(q.n).toBe(v.caixa.n);expect(q.alcance).toBe(v.caixa.alcance);
 });
 it('area e alcance diminuem estritamente,sem reduzir diâmetro basal por escala',()=>{
  const rows=[4,3,2,1].map(n=>medir((cfg.estados as Record<string,{arquivo:string}>)['caida_'+n]!.arquivo));
  for(let i=1;i<rows.length;i++){expect(rows[i]!.n).toBeLessThan(rows[i-1]!.n);expect(rows[i]!.alcance).toBeLessThan(rows[i-1]!.alcance);}
  const escala=escalaPelaResolucaoDaVegetacao([cfg.tamanhoLogico[0]!,cfg.tamanhoLogico[1]!],{width:cfg.tamanhoTextura[0]!,height:cfg.tamanhoTextura[1]!},1);expect(escala).toBe(.5);expect(cfg.tamanhoTextura.map(n=>n*escala)).toEqual(cfg.tamanhoLogico);expect(cfg.corteTextura.map(n=>n*escala)).toEqual([96,64]);
 });
 it('loader so muda os4URLs declarados; sem piloto usa normais',()=>{
  const old=normal.assets.find(a=>a.id==='arvore-caida'&&a.tipo==='trabalho')!,m={versao:1,assets:[old]} as unknown as Manifesto,urls=Object.fromEntries(Object.values(old.estados).map(p=>[p,'normal:'+p]));
  const a=texturasParaCarregar(m,urls,new Set(),undefined,{}),b=texturasParaCarregar(m,urls,new Set(),undefined,{...texturasDaArvoreDerrubadaPintada,'trabalho:arvore-caida:caida_5':'proibido'});expect(a).toHaveLength(4);expect(b).toHaveLength(4);
  for(const[s,v]of Object.entries(cfg.estados)){const key='trabalho:arvore-caida:'+s;expect(b.find(t=>t.chave===key)!.url).toContain(v.arquivo);expect(a.find(t=>t.chave===key)!.url).toBe('normal:'+(old.estados as Record<string,string>)[s]);}
 });
 it('step real produz queda,3/2/1 e esgotamento;grava a partida inicial para o roteiro',()=>{
  // Fixture isola uma arvore madura para percorrer todos os estagios, sem mudar o mapa normal.
  // Comandos reais: cortar sem plantar; segunda cabana pausada evita duas coletas simultaneas.
  const salvo=JSON.parse(readFileSync('saves/teste-operador-vila-pronta.txt','utf8'));
  for(const key of Object.keys(salvo.estado.recursos)){if(salvo.estado.recursos[key].tipo==='tree'&&key!==ALVO)delete salvo.estado.recursos[key];}
  const inicial=step(carregar(JSON.stringify(salvo)),[{type:'SetBuildingMode',predio:'woodcutters-1',modo:'cortar'},{type:'SetBuildingPaused',predio:'woodcutters-2',pausado:true}]);let s=inicial,key:string|null=null;const vistos=new Set<string>(),marcos:unknown[]=[];
  expect(especieColhivel(alvo.gx,alvo.gy,inicial.recursos[ALVO]!,inicial.tick)).toBe(true);
  const rendimento=gameData.recursos.tipos.tree!.rendimentoPorTile!;
  for(let i=0;i<6000;i++){s=step(s,[]);const u=s.unidades.porId['woodcutter-1'];if(key===null&&u){const a=arvoreQueCorta(s,u);if(a)key=`${a.gx},${a.gy}`;}if(key===null)continue;const r=s.recursos[key],q=r?.tipo==='tree'?r.quantidade:0,naTela=arvoreNaTela(q,rendimento,troncosACaminho(s,key));const estado=naTela.tipo==='caida'?'caida_'+naTela.troncos:naTela.tipo;if(!vistos.has(estado)){vistos.add(estado);marcos.push({tick:s.tick,key,q,estado});}if(q===0)break;}
  expect(key).not.toBeNull();expect(vistos.has('caida_3')).toBe(true);expect(vistos.has('caida_2')).toBe(true);expect(vistos.has('caida_1')).toBe(true);expect(vistos.has('toco')).toBe(true);expect(s.recursos[key!]?.quantidade??0).toBe(0);
  const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';mkdirSync(dir,{recursive:true});writeFileSync(dir+'/arvore-derrubada-pintada-inicio.save.json',salvar(inicial));writeFileSync(dir+'/arvore-derrubada-pintada-marcos.json',JSON.stringify({key,marcos,tickFinal:s.tick},null,2));
 },30000);
});
