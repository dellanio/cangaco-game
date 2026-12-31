import { manifestoAntesDoToco } from './helpers/manifesto-antes-do-toco';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/toco-pintado-piloto.json';
import normal from '../assets/manifest.json';
import piloto from '../assets/depuracao/pintados/toco-manifesto.json';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

import { violacoesDaCamadaViva } from '../src/tela/manifesto-camadas';
import type { EntradaDeCamada } from '../src/tela/manifesto';
import type { ContextoDasCamadas } from '../src/tela/manifesto-camadas';
import { carregar } from '../src/sim/save';
import { step } from '../src/sim/tick';
import { gameData } from '../src/sim/data';
import { naVila } from './helpers/ancoras';
import { umaVez } from './helpers/uma-vez';
import { chaoLimpoParaPlantio } from '../src/sim/recursos';
import { LADO_DO_JOGADOR } from '../src/sim/state';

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
  it('o cenario isola a arvore: ela e a unica do mapa, e inteira', () => {
    const {key,inicial}=cenario();
    expect(Object.keys(inicial.recursos).filter(k=>inicial.recursos[k]!.tipo==='tree')).toEqual([key]);
    expect(inicial.recursos[key]!.quantidade).toBeGreaterThan(1);
  },30000);
});
