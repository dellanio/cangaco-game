import { manifestoAntesDoToco } from './helpers/manifesto-antes-do-toco';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/toco-pintado-piloto.json';
import normal from '../assets/manifest.json';
import piloto from '../assets/depuracao/pintados/toco-manifesto.json';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import { mostrarToco, MemoriaDosTocos } from '../src/render/toco-pintado';
import { violacoesDaCamadaViva } from '../src/render/manifesto-camadas';
import type { EntradaDeCamada } from '../src/render/manifesto';
import type { ContextoDasCamadas } from '../src/render/manifesto-camadas';
import { carregar, salvar } from '../src/sim/save';
import { step } from '../src/sim/tick';
import { gameData } from '../src/sim/data';
import { naVila } from './helpers/ancoras';
import { umaVez } from './helpers/uma-vez';
import { chaoLimpoParaPlantio } from '../src/sim/recursos';
import { LADO_DO_JOGADOR } from '../src/sim/state';
import { arvoreNaTela, troncosACaminho } from '../src/render/corte-da-arvore';
import { texturasDoTocoPintado } from '../src/render/toco-pintado-piloto';
import { texturasParaCarregar } from '../src/render/sprites';
import type { Manifesto } from '../src/render/manifesto';
const hash = (v: string | Buffer) => createHash('sha256').update(v).digest('hex');
const sha = (p: string) => hash(readFileSync('assets/' + p));
const entrada = normal.assets.find(e => e.id === cfg.id)! as unknown as EntradaDeCamada;
const ctx: ContextoDasCamadas = {mercadorias:[],receitas:{},materiaisDaObra:{},idDoArmazem:'storehouse',idDaBodega:'inn',comidas:[]};
/** O cenario isolado, feito uma vez. */
const cenario = umaVez(() => {
  // Cenario isolado: outras arvores removidas; chao limpo recebe cultura esgotada
  // para que o unico tile elegivel ao plantio seja o toco. Nenhuma regra normal muda.
  const alvo=naVila(8,-7),key=`${alvo.gx},${alvo.gy}`,{largura,altura}=gameData.mapa;
  const salvo=JSON.parse(readFileSync('saves/teste-operador-vila-pronta.txt','utf8'));
  for(const k of Object.keys(salvo.estado.recursos))if(salvo.estado.recursos[k].tipo==='tree'&&k!==key)delete salvo.estado.recursos[k];
  const lido=carregar(JSON.stringify(salvo)),chao=gameData.recursos.tipos.tree!.reposicao!.chaoLimpo!;
  for(let gy=0;gy<altura;gy++)for(let gx=0;gx<largura;gx++){const k=gx+','+gy;if(chaoLimpoParaPlantio(lido,k,chao,LADO_DO_JOGADOR,gameData))salvo.estado.recursos[k]={tipo:'corn',quantidade:0};}
  return {key,inicial:step(carregar(JSON.stringify(salvo)),[{type:'SetBuildingMode',predio:'woodcutters-1',modo:'cortar'},{type:'SetBuildingPaused',predio:'woodcutters-2',pausado:true}])};
});
/** O corte ate o toco: o caso dele o afirma, e o do replantio segue dali. */
const ateOToco = umaVez(() => {
  const {key,inicial}=cenario();let s=inicial;const rendimento=gameData.recursos.tipos.tree!.rendimentoPorTile!;let ultima=false;
  for(let i=0;i<6000;i++){s=step(s,[]);const r=s.recursos[key]!;if(r.quantidade===1&&arvoreNaTela(r.quantidade,rendimento,troncosACaminho(s,key)).tipo==='toco')ultima=true;if(r.quantidade===0)break;}
  return {key,inicial,ultima,esgotado:s};
});
describe('I-ARTE-TOCO-PINTADO — toco e retorno da muda', () => {
  itFontes('preserva todas as entradas anteriores e acrescenta apenas o asset neutro', () => {
    expect(normal.assets.filter(e => e.id === cfg.id)).toHaveLength(1);
    expect(hash(JSON.stringify(normal.assets.filter(e => e.id !== cfg.id)))).toBe(cfg.sha256EntradasAnteriores);
    expect(Object.keys(entrada).sort()).toEqual(['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'].sort());
    expect(entrada.tipo).toBe('trabalho'); expect(entrada.footprint).toEqual([1,1]); expect(entrada.tamanho).toEqual(cfg.tamanhoLogico);
    expect(entrada.anchor).toEqual(cfg.anchor); expect(entrada.estados).toEqual({toco_1:cfg.arquivo1x});
    expect(piloto.assets[0]!.tamanho).toEqual(cfg.tamanhoTextura); expect(piloto.assets[0]!.estados).toEqual({toco_1:cfg.arquivo2x});
    expect(sha(cfg.base)).toBe(cfg.sha256Fonte); expect(readFileSync('assets/'+cfg.prompt,'utf8').length).toBeGreaterThan(0); expect(cfg.geracao).toMatch(/^exec-/);
  });
  it('guarda historica conserva o SHA anterior e acusa quatro sondas negativas', () => {
    // o SHA guardado e da copia do Windows, com CRLF; o git entrega LF em outro sistema. O texto se compara na forma gravada
    const texto=readFileSync('assets/manifest.json','utf8').replaceAll('\r\n','\n').replaceAll('\n','\r\n');
    const preservacao=JSON.parse(readFileSync('assets/base/units/pintados-piloto/antes-da-carga-sem-bolsa/preservacao.json','utf8'));
    const esperado=preservacao['assets/manifest.json'];
    const antes=manifestoAntesDoToco(Buffer.from(texto));expect(hash(Buffer.from(antes))).toBe(esperado);
    expect(hash(Buffer.from(manifestoAntesDoToco(antes)))).toBe(esperado);
    // Escolhe um caminho existente do primeiro asset, sem depender da especie.
    const antigo=Object.values(normal.assets[0]!.estados)[0]!;
    const trocado=texto.replace(antigo,antigo+'.errado');expect(trocado).not.toBe(texto);
    expect(hash(Buffer.from(manifestoAntesDoToco(Buffer.from(trocado))))).not.toBe(esperado);
    const eol=texto.includes('\r\n')?'\r\n':'\n',serial=JSON.stringify(cfg.entradaNormal,null,2).split('\n').map(l=>'    '+l).join(eol);
    expect(()=>manifestoAntesDoToco(Buffer.from(texto.replace(serial,serial+','+eol+serial)))).toThrow();
    for(const alterado of [{...cfg.entradaNormal,anchor:[0,0]},{...cfg.entradaNormal,estados:{...cfg.entradaNormal.estados,toco_2:'extra.png'}}]){
      const novo=JSON.stringify(alterado,null,2).split('\n').map(l=>'    '+l).join(eol);
      expect(()=>manifestoAntesDoToco(Buffer.from(texto.replace(serial,novo)))).toThrow();
    }
  });
  it('mede 1x/2x diretamente nos PNGs: porte, margem, largura e contato no centro', () => {
    for (const [p,h,pe,max,densidade,esperado] of [[cfg.arquivo1x,cfg.altura,cfg.pe,cfg.larguraMax,1,cfg.sha2561x],[cfg.arquivo2x,cfg.alturaTextura,cfg.peTextura,cfg.larguraMaxTextura,cfg.densidade,cfg.sha2562x]] as const) {
      expect(sha(p)).toBe(esperado);const a=decodePng(readFileSync('assets/'+p));let x0=a.width,y0=a.height,x1=-1,y1=-1;
      for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++)if(a.data[(y*a.width+x)*4+3]!>=cfg.limiar){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
      expect([a.width,a.height]).toEqual(cfg.tamanhoLogico.map(v=>v*densidade));expect(y1-y0+1).toBe(h);expect(y1).toBe(pe);expect(x1-x0+1).toBeLessThanOrEqual(max);
      expect(x0).toBeGreaterThan(0);expect(y0).toBeGreaterThan(0);expect(x1).toBeLessThan(a.width-1);expect(y1).toBeLessThan(a.height-1);
      expect(y1/densidade+cfg.compensacaoVertical).toBe(cfg.tamanhoLogico[1]);
    }
  });
  it('excecao nomeada acusa id desconhecido, faltante, quadro extra e anchor ausente', () => {
    expect(violacoesDaCamadaViva(entrada,ctx)).toEqual([]);
    for(const s of [{...entrada,id:'toco_inventado'},{...entrada,estados:{}},{...entrada,estados:{...entrada.estados,toco_2:'invalido.png'}},{...entrada,anchor:undefined}]) expect(violacoesDaCamadaViva(s as unknown as EntradaDeCamada,ctx).length).toBeGreaterThan(0);
  });
  it('tabela pura distingue toco, ultima tora a caminho, muda e outros recursos', () => {
    for(const[r,c,esperado]of [[undefined,undefined,false],[{tipo:'tree',quantidade:0},undefined,true],[{tipo:'tree',quantidade:1},'toco',true],[{tipo:'tree',quantidade:1},'caida-1',false],[{tipo:'tree',quantidade:5},undefined,false],[{tipo:'rock',quantidade:0},'toco',false],[{tipo:'corn',quantidade:0},undefined,false]] as const)expect(mostrarToco(r,c)).toBe(esperado);
  });
  it('cache preserva imagens por quadro, remove no replantio e refaz partida no mesmo tick', () => {
    const m=new MemoriaDosTocos(),a={tick:10,recursos:{'1,2':{tipo:'tree',quantidade:0}}};
    expect(m.atualizar(a,{},true)).toEqual({adicionar:['1,2'],remover:[]});
    expect(m.atualizar(a,{},true)).toEqual({adicionar:[],remover:[]});expect(m.recalculos).toBe(1);
    expect(m.atualizar({...a}, {},true)).toEqual({adicionar:['1,2'],remover:['1,2']});
    expect(m.atualizar({tick:11,recursos:{'1,2':{tipo:'tree',quantidade:5}}},{},true)).toEqual({adicionar:[],remover:['1,2']});
    expect(m.atualizar(a,{},false)).toEqual({adicionar:[],remover:[]});
    expect(m.atualizar(a,{},true).adicionar).toEqual(['1,2']);
    expect(m.atualizar(a,{},false).remover).toEqual(['1,2']);
  });
  it('loader usa 1x normal, 2x no piloto, sem inventar estados', () => {
    const m={versao:1,assets:[entrada]} as Manifesto,urls={[cfg.arquivo1x]:'normal:'+cfg.arquivo1x};
    expect(texturasParaCarregar(m,urls,new Set(),undefined,{})[0]!.url).toBe('normal:'+cfg.arquivo1x);
    const fila=texturasParaCarregar(m,urls,new Set(),undefined,{...texturasDoTocoPintado,'trabalho:tree_stump:toco_2':'invalido'});
    expect(fila).toHaveLength(1);expect(fila[0]!.url).toContain(cfg.arquivo2x);
  });
  it('o cenario isola a arvore: ela e a unica do mapa, e inteira', () => {
    const {key,inicial}=cenario();
    expect(Object.keys(inicial.recursos).filter(k=>inicial.recursos[k]!.tipo==='tree')).toEqual([key]);
    expect(inicial.recursos[key]!.quantidade).toBeGreaterThan(1);
  },30000);
  it('step real esgota a arvore: a ultima tora sai e fica o toco', () => {
    const {key,ultima,esgotado}=ateOToco();
    expect(ultima).toBe(true);expect(esgotado.recursos[key]!.quantidade).toBe(0);
  },30000);
  it('step real esgota e replanta o mesmo exemplar mediante comando de modo', () => {
    const {key,inicial,ultima,esgotado}=ateOToco();let s=esgotado;
    expect(ultima).toBe(true);expect(s.recursos[key]!.quantidade).toBe(0);
    s=step(s,[{type:'SetBuildingMode',predio:'woodcutters-1',modo:'cortar_e_plantar'}]);const plantio=s;
    for(let i=0;i<4000;i++){s=step(s,[]);if(s.recursos[key]!.quantidade>0&&s.recursos[key]!.semeadoEm!==undefined)break;}
    expect(s.recursos[key]!.quantidade).toBeGreaterThan(0);expect(s.recursos[key]!.semeadoEm).toBeGreaterThan(esgotado.tick);expect(mostrarToco(s.recursos[key],undefined)).toBe(false);
    const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';mkdirSync(dir,{recursive:true});
    for(const[n,v]of Object.entries({inicio:inicial,toco:esgotado,plantio,muda:s}))writeFileSync(dir+'/toco-pintado-'+n+'.save.json',salvar(v));
    writeFileSync(dir+'/toco-pintado-ciclo.json',JSON.stringify({key,toco:esgotado.tick,muda:s.tick,semeadoEm:s.recursos[key]!.semeadoEm,ultimaToraACaminho:ultima},null,2));
  },30000);
});
